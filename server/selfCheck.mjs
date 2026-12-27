import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createVaultService } from './vaultCore.mjs'
import { request } from 'node:http'
import { createSiteServer } from './siteServer.mjs'
import { once } from 'node:events'
import { clientIpResolver, requestLimit } from './requestLimits.mts'
import { defaultSiteContent } from '../src/data/siteDefaultData.ts'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'delta-vault-test-'))
const env = { ...process.env }

try {
  const initialPassphrase = randomUUID()
  delete process.env.DELTA_ADMIN_KEY
  delete process.env.DELTA_TRUSTED_PROXIES
  for (const mode of ['development', 'production']) {
    process.env.NODE_ENV = mode
    assert.throws(() => createVaultService({ dataDir: tmpDir }), /DELTA_ADMIN_KEY/)
  }
  for (const invalid of [' '.repeat(10), '🙂'.repeat(9), '字'.repeat(86)]) {
    process.env.DELTA_ADMIN_KEY = invalid
    assert.throws(() => createVaultService({ dataDir: tmpDir }), /DELTA_ADMIN_KEY/)
  }
  assert.equal(fs.existsSync(path.join(tmpDir, 'admin-auth.json')), false)
  process.env.DELTA_ADMIN_KEY = initialPassphrase
  const first = createVaultService({ dataDir: tmpDir })
  assert.equal(first.verifyPassphrase(initialPassphrase), true)
  await first.close()
  delete process.env.DELTA_ADMIN_KEY
  const vault = createVaultService({ dataDir: tmpDir })

  // 1. Verify PBKDF2-SHA512 passphrase check
  assert.equal(vault.verifyPassphrase('wrong-key'), false)
  assert.equal(vault.verifyPassphrase(initialPassphrase), true)

  // 2. Verify AES-256-GCM authenticated encryption + tamper detection
  const cipher = vault.encryptPayload({ hello: 'klein' })
  assert.deepEqual(vault.decryptPayload(cipher), { hello: 'klein' })
  const tampered = cipher.slice(0, -2) + (cipher.endsWith('a') ? 'b' : 'a')
  assert.throws(() => vault.decryptPayload(tampered))

  // 3. Verify XSS / dangerous protocol sanitization & confidential note stripping
  const draft = structuredClone(defaultSiteContent)
  draft.meta.brandZh = '德尔塔<script>alert(1)</script>'
  draft.personnel[0].privateAdminNote = 'TOP_SECRET_INTERNAL_MEMO'
  draft.socialChannels[0].href = 'javascript:alert(1)'
  const saved = vault.writeStoredContent(draft)
  assert.equal(saved.meta.brandZh, '德尔塔alert(1)')
  assert.equal(saved.socialChannels[0].href.startsWith('https://'), true)
  for (const href of ['//example.invalid', '/\\example.invalid', ' /\\example.invalid ', '/\t/example.invalid']) {
    assert.equal(vault.sanitizeDeep({ href }).href, 'https://example.invalid')
  }
  assert.equal(vault.sanitizeDeep({ href: '/contact' }).href, '/contact')

  const publicSafe = vault.stripConfidentialFields(saved)
  assert.equal(publicSafe.personnel[0].privateAdminNote, undefined)
  assert.equal(vault.readRawStoredContent().personnel[0].privateAdminNote, 'TOP_SECRET_INTERNAL_MEMO')

  // 4. An invalid project link must never overwrite the last valid save.
  for (const id of ['', '..', 'a/b', 'a?b', 'DLT-PRJ-001']) {
    const projects = [...saved.projects, { ...saved.projects[0], id }]
    assert.throws(() => vault.writeStoredContent({ ...saved, projects }), /项目编号/)
  }
  assert.deepEqual(vault.readRawStoredContent(), saved)
  const original = fs.readFileSync(path.join(tmpDir, 'site-content.enc'))
  for (const change of [
    { institutes: undefined }, { personnel: [] }, { contact: 'bad' }, { meta: {} },
    { showcasePlaceholders: {} }, { figures: [{ ...draft.figures[0], decimals: 999 }] },
    { institutes: [{ ...draft.institutes[0], slug: '' }] },
    { personnel: [{ ...draft.personnel[0], researchFocus: null }] },
    { projects: [{ ...draft.projects[0], nameEn: 3 }] },
    { showcasePlaceholders: [{ ...draft.showcasePlaceholders[0], steps: [] }] },
    { showcasePlaceholders: [{ ...draft.showcasePlaceholders[0], steps: Array(4).fill(null) }] },
    { socialChannels: [{ ...draft.socialChannels[0], handle: {} }] },
  ]) {
    assert.throws(() => vault.writeStoredContent({ ...saved, ...change }), /校验失败/)
    assert.deepEqual(fs.readFileSync(path.join(tmpDir, 'site-content.enc')), original)
  }

  // 5. Verify passphrase rotation
  const next = randomUUID()
  const tooLong = '字'.repeat(86)
  assert.equal(vault.verifyPassphrase(tooLong), false)
  assert.equal(vault.rotatePassphrase(initialPassphrase, tooLong, null, '127.0.0.1').ok, false)
  const beforeRotation = fs.readFileSync(path.join(tmpDir, 'admin-auth.json'))
  const rename = fs.renameSync
  try {
    fs.renameSync = () => { throw new Error('simulated write failure') }
    assert.throws(() => vault.rotatePassphrase(initialPassphrase, next, null, '127.0.0.1'), /simulated write failure/)
  } finally {
    fs.renameSync = rename
  }
  assert.deepEqual(fs.readFileSync(path.join(tmpDir, 'admin-auth.json')), beforeRotation)
  assert.ok(!fs.readdirSync(tmpDir).some(file => file.endsWith('.tmp')))
  const rot = vault.rotatePassphrase(initialPassphrase, next, null, '127.0.0.1')
  assert.equal(rot.ok, true)
  assert.equal(vault.verifyPassphrase(initialPassphrase), false)
  assert.equal(vault.verifyPassphrase(next), true)
  assert.ok(!fs.readdirSync(tmpDir).some(file => file.endsWith('.tmp')))

  const resolve = clientIpResolver('127.0.0.1, ::1')
  const forwarded = { socket: { remoteAddress: '::ffff:127.0.0.1' }, headers: { 'x-forwarded-for': '192.0.2.1, 192.0.2.2, ::1' } }
  assert.equal(clientIpResolver()(forwarded), '127.0.0.1')
  assert.equal(resolve(forwarded), '192.0.2.2')
  const limit = requestLimit(1, 60_000, true, 50)
  for (let i = 0; i < 500; i++) limit.record(String(i))
  assert.equal(limit.size, 50)
  assert.equal(limit.retryAfter('0'), 0)
  assert.ok(limit.retryAfter('499') > 0)

  const dist = path.join(tmpDir, 'dist')
  fs.mkdirSync(dist)
  fs.writeFileSync(path.join(dist, 'index.html'), 'SPA')
  fs.writeFileSync(path.join(dist, 'test.css'), 'body{}')
  const sibling = path.join(tmpDir, 'dist-other')
  fs.mkdirSync(sibling)
  fs.writeFileSync(path.join(sibling, 'file'), 'outside the public directory')
  fs.symlinkSync(sibling, path.join(dist, 'linked'), process.platform === 'win32' ? 'junction' : 'dir')
  const server = createSiteServer(dist, vault)
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  try {
    const response = target => new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port: server.address().port, path: target }, res => {
        res.resume()
        res.once('end', () => resolve(res.statusCode))
      })
      req.once('error', reject)
      req.end()
    })
    for (const invalid of ['/../dist-other/file', '/%2E%2E/test', '/%00', '/%5c..%5c', '/admin', '/admin/test']) {
      assert.ok([400, 403, 404].includes(await response(invalid)))
    }
    assert.equal(await response('/linked/file'), 403)
    for (const valid of ['/', '/test.css', '/projects', '/delta-vault']) {
      assert.equal(await response(valid), 200)
    }
    const open = fs.createReadStream
    try {
      fs.createReadStream = () => open(path.join(dist, 'missing.css'))
      assert.equal(await response('/test.css'), 404)
      assert.equal(await response('/projects'), 404)
    } finally {
      fs.createReadStream = open
    }
    assert.equal(await response('/test.css'), 200)
    const api = `http://127.0.0.1:${server.address().port}/api/vault`
    const login = (passphrase, ip) => fetch(api + '/login', {
      method: 'POST', headers: { 'X-Forwarded-For': ip }, body: JSON.stringify({ passphrase }),
    })
    const auth = await login(next, '192.0.2.1')
    const headers = { cookie: auth.headers.get('set-cookie').split(';')[0], 'X-Delta-CSRF': (await auth.json()).csrfToken }
    const save = content => fetch(api + '/content', { method: 'PUT', headers, body: JSON.stringify({ content }) })
    assert.equal((await save({ meta: {}, projects: [] })).status, 400)
    assert.deepEqual(vault.readRawStoredContent(), saved)
    assert.equal((await save(defaultSiteContent)).status, 200)
    for (let i = 1; i <= 5; i++) assert.equal((await login(randomUUID(), `192.0.2.${i}`)).status, 401)
    const locked = await login(next, '192.0.2.6')
    assert.equal(locked.status, 429)
    assert.ok(Number(locked.headers.get('retry-after')) > 0)
  } finally {
    await new Promise(resolve => server.close(resolve))
    await vault.close()
  }

  console.log('SELF-CHECK PASSED: initialization, storage, validation, redaction, rotation, static files, trusted IP and lockout.')
} finally {
  for (const key of ['NODE_ENV', 'DELTA_ADMIN_KEY', 'DELTA_TRUSTED_PROXIES']) {
    if (env[key] === undefined) delete process.env[key]
    else process.env[key] = env[key]
  }
  fs.rmSync(tmpDir, { recursive: true, force: true })
}

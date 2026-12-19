import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createVaultService } from './vaultCore.mjs'

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'delta-vault-test-'))

try {
  const initialPassphrase = randomUUID()
  const vault = createVaultService({ dataDir: tmpDir, initialPassphrase })

  // 1. Verify PBKDF2-SHA512 passphrase check
  assert.equal(vault.verifyPassphrase('wrong-key'), false)
  assert.equal(vault.verifyPassphrase(initialPassphrase), true)

  // 2. Verify AES-256-GCM authenticated encryption + tamper detection
  const cipher = vault.encryptPayload({ hello: 'klein' })
  assert.deepEqual(vault.decryptPayload(cipher), { hello: 'klein' })
  const tampered = cipher.slice(0, -2) + (cipher.endsWith('a') ? 'b' : 'a')
  assert.throws(() => vault.decryptPayload(tampered))

  // 3. Verify XSS / dangerous protocol sanitization & confidential note stripping
  const saved = vault.writeStoredContent({
    meta: { brandZh: '德尔塔<script>alert(1)</script>' },
    projects: [{ id: 'DLT-PRJ-001' }],
    personnel: [{ id: 'p1', name: '澜因', privateAdminNote: 'TOP_SECRET_INTERNAL_MEMO' }],
    socialChannels: [{ id: 's1', href: 'javascript:alert(1)' }],
  })
  assert.equal(saved.meta.brandZh, '德尔塔alert(1)')
  assert.equal(saved.socialChannels[0].href.startsWith('https://'), true)

  const publicSafe = vault.stripConfidentialFields(saved)
  assert.equal(publicSafe.personnel[0].privateAdminNote, undefined)
  assert.equal(vault.readRawStoredContent().personnel[0].privateAdminNote, 'TOP_SECRET_INTERNAL_MEMO')

  // 4. An invalid project link must never overwrite the last valid save.
  for (const id of ['', '..', 'a/b', 'a?b', 'DLT-PRJ-001']) {
    const projects = [...saved.projects, { id }]
    assert.throws(() => vault.writeStoredContent({ ...saved, projects }), /项目编号/)
  }
  assert.deepEqual(vault.readRawStoredContent(), saved)

  // 5. Verify passphrase rotation
  const rot = vault.rotatePassphrase(initialPassphrase, 'NEW-OMEGA-KEY-2027!', null, '127.0.0.1')
  assert.equal(rot.ok, true)
  assert.equal(vault.verifyPassphrase(initialPassphrase), false)
  assert.equal(vault.verifyPassphrase('NEW-OMEGA-KEY-2027!'), true)

  console.log('SELF-CHECK PASSED: PBKDF2-SHA512 + AES-256-GCM + XSS Sanitizer + Redaction verified.')
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true })
}

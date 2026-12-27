import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { createVaultService } from './vaultCore.mjs'
import { nextDigestDelay, runDigest, scheduleDigest, smtpConfig } from './messages/digest.mts'
import { openMessageStore } from './messages/store.mts'
import { qqConfig } from './messages/qq.mts'

const origin = 'https://delta.example'
const qq = {
  QQ_APP_ID: '10000',
  QQ_APP_KEY: randomUUID(),
  QQ_CALLBACK_URL: origin + '/api/qq/callback',
}
const smtp = smtpConfig({
  SMTP_HOST: 'smtp.example', SMTP_PORT: '465',
  SMTP_USER: 'site@example.test', SMTP_PASS: randomUUID(), SITE_OWNER_EMAIL: 'owner@example.test',
})

async function setup(t, messageEnv = qq) {
  const dataDir = mkdtempSync(join(tmpdir(), 'delta-messages-'))
  const initialPassphrase = randomUUID()
  const vault = createVaultService({ dataDir, initialPassphrase, messageEnv })
  const server = createServer(async (req, res) => {
    if (!await vault.handleApiRequest(req, res)) res.writeHead(404).end()
  })
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
  t.after(async () => {
    await new Promise(resolve => server.close(resolve))
    await vault.close()
    rmSync(dataDir, { recursive: true, force: true })
  })
  const realFetch = globalThis.fetch
  const base = `http://127.0.0.1:${server.address().port}`
  const request = (path, { method = 'GET', cookie = '', csrf = '', data, forwarded = '' } = {}) =>
    realFetch(base + path, {
      method, redirect: 'manual',
      headers: { cookie, 'X-Delta-CSRF': csrf, 'Content-Type': 'application/json', 'X-Forwarded-For': forwarded },
      body: JSON.stringify(data),
    })

  // Only the three outbound QQ requests are replaced. Exercise the actual HTTP router and cookies.
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.origin, 'https://graph.qq.com')
    assert.equal(options.redirect, 'error')
    const query = url.searchParams
    calls.push(url.pathname)
    if (url.pathname === '/oauth2.0/token') {
      assert.equal(query.get('client_id'), qq.QQ_APP_ID)
      assert.equal(query.get('client_secret'), qq.QQ_APP_KEY)
      assert.equal(query.get('redirect_uri'), qq.QQ_CALLBACK_URL)
      assert.equal(query.get('grant_type'), 'authorization_code')
      assert.equal(query.get('fmt'), 'json')
      return Response.json({ access_token: query.get('code') })
    }
    const token = query.get('access_token')
    if (url.pathname === '/oauth2.0/me') {
      return Response.json({ client_id: token === 'wrongApp' ? '999' : qq.QQ_APP_ID, openid: token })
    }
    assert.equal(url.pathname, '/user/get_user_info')
    assert.equal(query.get('oauth_consumer_key'), qq.QQ_APP_ID)
    assert.equal(query.get('openid'), token)
    if (token === 'badProfile') return Response.json({ ret: 1 })
    return Response.json({
      ret: 0, nickname: token === 'first' ? '甲访客' : '乙访客',
      figureurl_qq_2: 'javascript:invalid', figureurl_qq_1: 'http://q.qlogo.cn/qqapp/1/40',
    })
  })

  async function authorize() {
    const res = await request('/api/qq/login')
    assert.equal(res.status, 303)
    const url = new URL(res.headers.get('location'))
    assert.equal(url.origin + url.pathname, 'https://graph.qq.com/oauth2.0/authorize')
    assert.equal(url.searchParams.get('scope'), 'get_user_info')
    assert.equal(url.searchParams.get('redirect_uri'), qq.QQ_CALLBACK_URL)
    assert.ok(!url.href.includes(qq.QQ_APP_KEY))
    const state = url.searchParams.get('state')
    assert.ok(state)
    const cookie = res.headers.get('set-cookie').split(';')[0]
    return { cookie, path: `/api/qq/callback?state=${state}&code=` }
  }

  async function signIn(identity) {
    const flow = await authorize()
    const res = await request(flow.path + identity, flow)
    assert.equal(res.headers.get('location'), '/cooperation#messages')
    const header = res.headers.getSetCookie().find(value => value.startsWith('dlt_qq_sid='))
    assert.match(header, /HttpOnly; Secure; SameSite=Lax/)
    const cookie = header.split(';')[0]
    const session = await (await request('/api/qq/session', { cookie })).json()
    assert.equal(session.authenticated, true)
    assert.equal(session.user.avatar, 'https://q.qlogo.cn/qqapp/1/40')
    assert.ok(!('openid' in session.user))
    return { cookie, csrf: session.csrfToken }
  }

  async function admin() {
    const res = await request('/api/vault/login', { method: 'POST', data: { passphrase: initialPassphrase } })
    assert.equal(res.status, 200)
    return { cookie: res.headers.get('set-cookie').split(';')[0], csrf: (await res.json()).csrfToken }
  }
  return { dataDir, vault, request, authorize, signIn, admin, calls }
}

test('no configuration leaves the existing site accessible and private writes closed', async t => {
  const { request } = await setup(t, {})
  assert.equal((await request('/api/content')).status, 200)
  assert.equal((await request('/api/qq/login')).status, 503)
  assert.deepEqual(await (await request('/api/qq/session')).json(), { authenticated: false, loginAvailable: false })
  assert.equal((await request('/api/messages', { method: 'POST' })).status, 401)
  assert.equal((await request('/api/messages/123')).status, 404)
  assert.equal((await request('/api/qq/unknown')).status, 404)
  assert.equal(qqConfig({ ...qq, QQ_CALLBACK_URL: 'http://delta.example/api/qq/callback' }), null)
  assert.equal(smtpConfig({ SMTP_HOST: 'smtp.example' }), null)
})

test('QQ callback binds state to the browser, consumes it once, checks the app and expires', async t => {
  const { authorize, request, calls } = await setup(t)
  const flow = await authorize()
  const callback = flow.path + 'first'
  const invalid = async (path, auth) =>
    assert.equal((await request(path, auth)).headers.get('location'), '/cooperation?qq=invalid#messages')
  await invalid(callback, {})
  await invalid(callback.replace('state=', 'state=bad'), flow)
  await invalid(callback, flow)
  const expired = await authorize()
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  t.mock.timers.tick(601_000)
  await invalid(expired.path + 'first', expired)
  assert.equal(calls.length, 0)
  for (const code of ['wrongApp', 'badProfile']) {
    const auth = await authorize()
    const res = await request(auth.path + code, auth)
    assert.equal(res.headers.get('location'), '/cooperation?qq=failed#messages')
    assert.ok(!res.headers.get('set-cookie').includes('dlt_qq_sid'))
  }
  const success = await authorize()
  assert.equal((await request(success.path + 'first', success)).headers.get('location'), '/cooperation#messages')
  await invalid(success.path + 'first', success)
})

test('message service recovers after initialization failure and never sends headers twice', async t => {
  let failures = 2
  const { vault, dataDir, request } = await setup(t, {
    ...qq,
    get QQ_APP_ID() {
      if (failures-- > 0) throw new Error('provider error with sensitive detail')
      return qq.QQ_APP_ID
    },
  })
  const requestStub = { url: '/api/qq/session', method: 'GET', headers: {} }
  let ends = 0
  const pending = vault.handleApiRequest(requestStub, {
    headersSent: true, writableEnded: false,
    writeHead() { assert.fail('headers already sent') },
    end() { ends++ },
  })
  await Promise.all([pending, vault.close()])
  assert.equal(ends, 1)
  assert.equal((await request('/api/qq/session')).status, 503)
  assert.equal((await request('/api/qq/session')).status, 200)
  const audit = readFileSync(join(dataDir, 'audit.jsonl'), 'utf8')
  assert.match(audit, /MESSAGE_SERVICE_ERROR/)
  assert.doesNotMatch(audit, /sensitive detail/)
})

test('failed SQLite setup closes the handle, keeps the error private and retries on the next request', async t => {
  const { request, admin, dataDir, vault } = await setup(t)
  const owner = await admin()
  const closed = t.mock.method(DatabaseSync.prototype, 'close')
  t.mock.method(DatabaseSync.prototype, 'exec', () => {
    throw new Error('private database detail')
  }, { times: 1 })
  const failed = await request('/api/vault/messages', owner)
  assert.equal(failed.status, 503)
  assert.doesNotMatch(await failed.text(), /private database detail/)
  assert.equal(closed.mock.callCount(), 1)
  const audit = readFileSync(join(dataDir, 'audit.jsonl'), 'utf8')
  assert.match(audit, /MESSAGE_SERVICE_ERROR/)
  assert.doesNotMatch(audit, /private database detail/)
  assert.equal((await request('/api/vault/messages', owner)).status, 200)
  await Promise.all([vault.close(), vault.close()])
  assert.equal(closed.mock.callCount(), 2)
})

test('private messages, registration, permissions, reply and content reset are independent', async t => {
  const { request, signIn, admin, dataDir } = await setup(t)
  const author = await signIn('first')
  const owner = await admin()
  const post = (auth, content) => request('/api/messages', { ...auth, method: 'POST', data: { content, userId: 999 } })
  const list = async auth => (await (await request('/api/messages', auth)).json()).messages
  assert.equal((await post(owner, 'admin')).status, 401)
  assert.equal((await post({ ...author, csrf: owner.csrf }, 'test')).status, 403)
  assert.equal((await request('/api/vault/content', author)).status, 401)
  assert.equal((await request('/api/vault/messages', author)).status, 401)
  for (const value of ['', '   \n ', 1, {}, '字'.repeat(1001), 'x\u0000y']) {
    assert.equal((await post(author, value)).status, 400)
  }
  const content = '🙂'.repeat(1000)
  const res = await post(author, content)
  assert.equal(res.status, 201)
  const { message } = await res.json()
  assert.equal(message.content, content)
  assert.equal(message.reply, null)
  assert.equal((await request('/api/qq/logout', { ...author, method: 'POST' })).status, 200)
  assert.equal((await post(author, 'invalid')).status, 401)
  const again = await signIn('first')
  const db = new DatabaseSync(join(dataDir, 'messages.sqlite'), { readOnly: true })
  assert.equal(db.prepare('SELECT count(*) n FROM qq_users').get().n, 1)
  assert.equal(db.prepare('SELECT openid FROM qq_users').get().openid, 'first')
  db.close()
  const other = await signIn('second')
  assert.equal((await request('/api/messages', { ...other, csrf: again.csrf })).status, 403)
  assert.deepEqual(await list(other), [])
  assert.deepEqual(await list(again), [message])
  const inbox = await (await request('/api/vault/messages', owner)).json()
  assert.equal(inbox.messages[0].notifiedAt, null)
  assert.equal(inbox.messages[0].user.nickname, '甲访客')
  const reply = (auth, text) => request(`/api/vault/messages/${message.id}/reply`, {
    ...auth, method: 'PUT', data: { reply: text },
  })
  assert.equal((await reply(again, 'test')).status, 401)
  assert.equal((await reply({ ...owner, csrf: again.csrf }, 'test')).status, 403)
  assert.equal((await reply(owner, ' ')).status, 400)
  assert.equal((await reply(owner, '站长回复内容')).status, 200)
  assert.equal((await reply(owner, '覆盖')).status, 409)
  const audit = readFileSync(join(dataDir, 'audit.jsonl'), 'utf8')
  assert.match(audit, /MESSAGE_REPLIED/)
  assert.ok(!audit.includes('站长回复内容') && !audit.includes(owner.csrf) && !audit.includes(content))
  assert.equal((await request('/api/vault/reset', { ...owner, method: 'POST' })).status, 200)
  assert.equal((await list(again))[0].reply, '站长回复内容')
  assert.deepEqual(await list(other), [])
  assert.ok(!(await (await request('/api/content')).text()).includes('站长回复内容'))
  const file = readFileSync(join(dataDir, 'messages.sqlite'))
  for (const text of ['甲访客', '站长回复内容', content]) assert.ok(!file.includes(Buffer.from(text)))
})

test('pagination stays private across interleaved writes, restarts and session expiry', async t => {
  const { dataDir, request, signIn, admin } = await setup(t)
  const first = await signIn('first')
  const second = await signIn('second')
  const owner = await admin()
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  for (let i = 0; i < 43; i++) {
    t.mock.timers.tick(10_000)
    const auth = i % 2 ? first : second
    const res = await request('/api/messages', {
      ...auth, method: 'POST', data: { content: `留言 ${i}` },
    })
    assert.equal(res.status, 201)
  }
  for (const [auth, expected] of [[first, 21], [second, 22], [owner, 43]]) {
    const path = auth === owner ? '/api/vault/messages' : '/api/messages'
    const items = []
    let before = ''
    do {
      const page = await (await request(path + before, auth)).json()
      assert.ok(page.messages.length <= 20)
      items.push(...page.messages)
      before = page.nextBefore ? '?before=' + page.nextBefore : ''
    } while (before && items.length <= expected)
    assert.equal(items.length, expected)
    assert.equal(new Set(items.map(m => m.id)).size, expected)
    if (auth !== owner) {
      assert.ok(items.every(m => m.id % 2 === (auth === first ? 0 : 1)))
      assert.ok(items.every(m => !('user' in m) && !('notifiedAt' in m)))
    }
  }
  assert.equal((await request('/api/messages?before=-1', first)).status, 400)
  t.mock.timers.tick(86_400_001)
  assert.equal((await request('/api/messages', first)).status, 401)
  const restarted = createVaultService({ dataDir, messageEnv: {} })
  const db = openMessageStore({ dataDir, ...restarted })
  try {
    assert.equal(db.pending().length, 43)
    assert.equal(db.pending()[0].content, '留言 0')
  } finally {
    db.close()
    await restarted.close()
  }
})

test('QQ login starts are limited by peer and message quotas survive another login', async t => {
  const { request, signIn } = await setup(t)
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  for (let i = 1; i <= 13; i++) {
    const res = await request('/api/qq/login', { forwarded: `192.0.2.${i}` })
    assert.equal(res.status, i === 13 ? 429 : 303)
    if (i === 13) assert.equal(res.headers.get('retry-after'), '60')
  }
  t.mock.timers.tick(60_000)
  const a = await signIn('first')
  const b = await signIn('second')
  const post = auth => request('/api/messages', { ...auth, method: 'POST', data: { content: '合法留言' } })
  for (let minute = 0; minute < 6; minute++) {
    for (let i = 0; i < 5; i++) assert.equal((await post(a)).status, 201)
    assert.equal((await post(a)).status, 429)
    t.mock.timers.tick(60_000)
  }
  assert.equal((await post(await signIn('first'))).status, 429)
  assert.equal((await post(b)).status, 201)
  t.mock.timers.tick(60 * 60_000)
  assert.equal((await post(a)).status, 201)
})

test('SMTP failure retries, concurrent runs do not overlap and only mailed rows are marked', async t => {
  const { dataDir, vault } = await setup(t)
  const store = openMessageStore({ dataDir, ...vault })
  const other = openMessageStore({ dataDir, ...vault })
  try {
    const id = store.signIn('first', { nickname: '收件验证', avatar: '' })
    const deliver = async () => assert.fail('unexpected SMTP request')
    assert.equal(await runDigest(store, smtp, deliver), 0)
    store.submit(id, '留言一')
    store.submit(id, '留言二')
    await assert.rejects(runDigest(store, smtp, async () => { throw new Error('offline') }), /offline/)
    assert.equal(store.pending().length, 2)
    const count = await runDigest(store, smtp, async (_, mail) => {
      assert.match(mail.text, /收件验证.*\d\d:\d\d:\d\d（北京时间）/)
      assert.match(mail.text, /留言一[\s\S]+留言二/)
      await assert.rejects(runDigest(other, smtp, deliver), /in progress/)
      other.submit(id, '稍后到达')
    })
    assert.equal(count, 2)
    assert.deepEqual(other.pending().map(row => row.content), ['稍后到达'])
    assert.equal(await runDigest(store, smtp, async (_, mail) => {
      assert.doesNotMatch(mail.text, /留言一|留言二/)
    }), 1)
    assert.equal(await runDigest(other, smtp, deliver), 0)
    assert.ok(other.inbox(100).messages.every(row => row.notifiedAt))
  } finally {
    store.close()
    other.close()
  }
})

test('digest checkpoints each batch and leaves new arrivals for a later run', async t => {
  const { dataDir, vault } = await setup(t)
  const store = openMessageStore({ dataDir, ...vault })
  try {
    assert.equal(await vault.sendMessageDigest(), 0)
    const user = store.signIn('batch', { nickname: '汇总验证', avatar: '' })
    for (let i = 1; i <= 107; i++) store.submit(user, `批次留言 ${i}`)
    assert.equal(store.pending().length, 50)
    await assert.rejects(vault.sendMessageDigest(), /Missing SMTP/)
    const calls = []
    const send = async (_, { text }) => {
      calls.push([...text.matchAll(/^#(\d+) /gm)].map(m => Number(m[1])))
      if (calls.length === 2) throw new Error('delivery rejected')
    }
    await assert.rejects(runDigest(store, smtp, send), /delivery rejected/)
    assert.equal(store.pending()[0].id, 51)
    assert.ok(store.inbox(51).messages.every(m => m.notifiedAt))
    assert.equal(await runDigest(store, smtp, async (...args) => {
      if (calls.length === 2) store.submit(user, '下一次汇总')
      await send(...args)
    }), 57)
    assert.deepEqual(calls.map(ids => ids.length), [50, 50, 50, 7])
    assert.deepEqual(calls[1], calls[2])
    assert.deepEqual(store.pending().map(m => m.id), [108])
    assert.equal(await runDigest(store, smtp, send), 1)
    assert.equal(store.pendingThrough(), 0)
    assert.equal(await vault.sendMessageDigest(), 0)
  } finally {
    store.close()
  }
})

test('SMTP supports a single named sender and refuses header injection', () => {
  const env = {
    SMTP_HOST: 'smtp.example', SMTP_PORT: '465', SMTP_USER: 'test', SMTP_PASS: randomUUID(),
    SITE_OWNER_EMAIL: 'owner@example.test', SMTP_FROM: '德尔塔研究中心 <site@example.test>',
  }
  assert.deepEqual(smtpConfig(env).from, { name: '德尔塔研究中心', address: 'site@example.test' })
  assert.equal(smtpConfig({ ...env, SMTP_FROM: 'name\r\nBcc:other@example.test <site@example.test>' }), null)
})

test('scheduler uses 09:00 Beijing time regardless of the process timezone', async t => {
  const now = Date.parse('2026-12-31T00:59:59Z')
  assert.equal(nextDigestDelay('09:00', now), 1000)
  assert.equal(nextDigestDelay('  09:00  ', now), 1000)
  assert.equal(nextDigestDelay('   ', now), 1000)
  assert.equal(nextDigestDelay('09:00', now + 1000), 86_400_000)
  assert.equal(nextDigestDelay('09:00', now + 2000), 86_399_000)
  assert.throws(() => nextDigestDelay('24:01', now))
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now })
  let runs = 0
  const stop = scheduleDigest('09:00', async () => ++runs)
  t.mock.timers.tick(999)
  assert.equal(runs, 0)
  t.mock.timers.tick(1)
  await Promise.resolve()
  assert.equal(runs, 1)
  t.mock.timers.tick(86_400_000)
  await Promise.resolve()
  assert.equal(runs, 2)
  stop()
  t.mock.timers.tick(86_400_000)
  assert.equal(runs, 2)
})

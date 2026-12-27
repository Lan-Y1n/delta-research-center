import { randomBytes } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { MESSAGE_LIMIT, messageText, type Visitor } from '../../shared/messages.ts'
import { openMessageStore, type MessageStorage, type MessageStore } from './store.mts'
import { authorizeUrl, CALLBACK, getQQVisitor, qqConfig } from './qq.mts'
import { runDigest, scheduleDigest, smtpConfig } from './digest.mts'
import { requestLimit } from '../requestLimits.mts'

interface Context extends MessageStorage {
  appendAudit(event: string, ip: string, detail?: string): void
  parseCookies(header?: string): Record<string, string>
  readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>>
  sendJson(res: ServerResponse, status: number, data: unknown, headers?: Record<string, string>): void
}

const FLOW_TTL = 10 * 60
const SESSION_TTL = 24 * 60 * 60
const RETURN_TO = '/cooperation'
const randomToken = () => randomBytes(32).toString('hex')

function expiringMap<T>(ttlSeconds: number) {
  const entries = new Map<string, { expires: number; value: T }>()
  return {
    add(value: T) {
      const now = Date.now()
      for (const [id, entry] of entries) {
        if (entry.expires > now && entries.size < 10_000) break
        entries.delete(id)
      }
      const id = randomToken()
      entries.set(id, { expires: now + ttlSeconds * 1000, value })
      return id
    },
    get(id: string) {
      const entry = entries.get(id)
      if (entry && entry.expires > Date.now()) return entry.value
      entries.delete(id)
    },
    delete(id: string) {
      entries.delete(id)
    },
  }
}

function redirect(res: ServerResponse, location: string, cookies: string[]) {
  res.writeHead(303, {
    Location: location, 'Set-Cookie': cookies,
    'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer',
    'X-Robots-Tag': 'noindex, nofollow',
  })
  res.end()
}

function pageCursor(url: URL) {
  const id = Number(url.searchParams.get('before') ?? Number.MAX_SAFE_INTEGER)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

export function createMessageService(context: Context, env: NodeJS.ProcessEnv = process.env) {
  const { parseCookies, sendJson, readJsonBody, appendAudit } = context
  const qq = qqConfig(env)
  const smtp = smtpConfig(env)
  const flows = expiringMap<string>(FLOW_TTL)
  const loginStarts = requestLimit<string>(12, 60_000)
  const minutePosts = requestLimit<number>(5, 60_000)
  const hourlyPosts = requestLimit<number>(30, 60 * 60_000)
  const sessions = expiringMap<{ userId: number; user: Visitor; csrfToken: string }>(SESSION_TTL)
  let db: MessageStore | undefined
  let stopScheduler: (() => void) | undefined
  let sending: Promise<number> | undefined
  const store = () => db ??= openMessageStore(context)

  function cookie(name: string, value: string, seconds: number) {
    return `${name}=${value}; Path=/api; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`
  }

  function throttled(res: ServerResponse, action: string, seconds: number) {
    sendJson(res, 429, { error: `${action}过于频繁，请在 ${seconds} 秒后重试。` }, { 'Retry-After': String(seconds) })
  }

  async function handleVisitor(req: IncomingMessage, res: ServerResponse, url: URL, ip: string) {
    const { pathname, searchParams } = url
    const cookies = parseCookies(req.headers.cookie)
    const sid = cookies.dlt_qq_sid
    const session = sessions.get(sid)
    if (pathname === '/api/qq/login' && req.method === 'GET') {
      if (!qq) return sendJson(res, 503, { error: 'QQ 登录暂未开放' })
      const retry = loginStarts.retryAfter(ip)
      if (retry) return throttled(res, 'QQ 登录', retry)
      loginStarts.record(ip)
      flows.delete(cookies.dlt_qq_flow)
      const state = randomToken()
      return redirect(res, authorizeUrl(qq, state), [cookie('dlt_qq_flow', flows.add(state), FLOW_TTL)])
    }

    if (pathname === CALLBACK && req.method === 'GET') {
      const flow = cookies.dlt_qq_flow
      const state = flows.get(flow)
      flows.delete(flow)
      const clear = cookie('dlt_qq_flow', '', 0)
      const code = searchParams.get('code')
      if (!qq || !state || searchParams.get('state') !== state || !code || searchParams.has('error')) {
        return redirect(res, RETURN_TO + '?qq=invalid#messages', [clear])
      }
      try {
        const { openid, user } = await getQQVisitor(qq, code)
        const userId = store().signIn(openid, user)
        sessions.delete(sid)
        const id = sessions.add({ userId, user, csrfToken: randomToken() })
        return redirect(res, RETURN_TO + '#messages', [clear, cookie('dlt_qq_sid', id, SESSION_TTL)])
      } catch {
        appendAudit('QQ_SIGNIN_ERROR', ip)
        return redirect(res, RETURN_TO + '?qq=failed#messages', [clear])
      }
    }

    if (pathname === '/api/qq/session' && req.method === 'GET') {
      return sendJson(res, 200, session
        ? { authenticated: true, user: session.user, csrfToken: session.csrfToken }
        : { authenticated: false, loginAvailable: Boolean(qq) })
    }

    if (pathname !== '/api/messages' && pathname !== '/api/qq/logout') {
      return sendJson(res, 404, { error: 'ENDPOINT_NOT_FOUND' })
    }
    if (!session) return sendJson(res, 401, { error: '请先使用 QQ 登录' })
    const csrf = req.headers['x-delta-csrf']
    // A tab opened by a previous user must not refresh into the next user's inbox.
    if ((req.method !== 'GET' || csrf !== undefined) && csrf !== session.csrfToken) {
      return sendJson(res, 403, { error: '登录状态已变更，请刷新页面' })
    }
    if (pathname === '/api/qq/logout' && req.method === 'POST') {
      sessions.delete(sid)
      return sendJson(res, 200, { ok: true }, { 'Set-Cookie': cookie('dlt_qq_sid', '', 0) })
    }
    if (pathname === '/api/messages' && req.method === 'GET') {
      const before = pageCursor(url)
      if (!before) return sendJson(res, 400, { error: '分页参数无效' })
      return sendJson(res, 200, store().byAuthor(session.userId, before))
    }
    if (pathname === '/api/messages' && req.method === 'POST') {
      const body = await readJsonBody(req).catch(() => null)
      const content = messageText(body?.content)
      if (!content) return sendJson(res, 400, { error: `请填写 1 至 ${MESSAGE_LIMIT} 字的留言` })
      const { userId } = session
      const retry = Math.max(minutePosts.retryAfter(userId), hourlyPosts.retryAfter(userId))
      if (retry) return throttled(res, '提交留言', retry)
      const message = store().submit(userId, content)
      minutePosts.record(userId)
      hourlyPosts.record(userId)
      return sendJson(res, 201, { message })
    }
    sendJson(res, 404, { error: 'ENDPOINT_NOT_FOUND' })
  }

  // Called only after the existing vault has verified its own session and CSRF header.
  async function handleOwner(req: IncomingMessage, res: ServerResponse, url: URL, ip: string) {
    if (url.pathname === '/api/vault/messages' && req.method === 'GET') {
      const before = pageCursor(url)
      if (!before) return sendJson(res, 400, { error: '分页参数无效' })
      return sendJson(res, 200, store().inbox(before))
    }
    const match = /^\/api\/vault\/messages\/([1-9]\d*)\/reply$/.exec(url.pathname)
    if (match && req.method === 'PUT' && Number.isSafeInteger(Number(match[1]))) {
      const body = await readJsonBody(req).catch(() => null)
      const reply = messageText(body?.reply)
      if (!reply) return sendJson(res, 400, { error: `请填写 1 至 ${MESSAGE_LIMIT} 字的回复` })
      const result = store().reply(Number(match[1]), reply)
      if (!result) return sendJson(res, 409, { error: '留言已回复或不存在，请刷新列表' })
      appendAudit('MESSAGE_REPLIED', ip, `#${match[1]}`)
      return sendJson(res, 200, result)
    }
    sendJson(res, 404, { error: 'ENDPOINT_NOT_FOUND' })
  }

  async function deliver() {
    try {
      return await runDigest(store(), smtp)
    } catch (error) {
      appendAudit('MESSAGE_DIGEST_ERROR', 'local')
      throw error
    }
  }

  function sendDigest() {
    sending ??= deliver().finally(() => { sending = undefined })
    return sending
  }

  return {
    handleVisitor, handleOwner, sendDigest,
    startScheduler() {
      if (!smtp) throw new Error('Missing SMTP configuration')
      stopScheduler ??= scheduleDigest(env.MESSAGE_DIGEST_TIME, sendDigest)
    },
    async close() {
      stopScheduler?.()
      stopScheduler = undefined
      await sending?.catch(() => undefined)
      db?.close()
      db = undefined
    },
  }
}

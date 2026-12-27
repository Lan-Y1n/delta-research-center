import type { Visitor } from '../../shared/messages.ts'

const QQ_ORIGIN = 'https://graph.qq.com'
export const CALLBACK = '/api/qq/callback'

export function qqConfig(env: NodeJS.ProcessEnv) {
  const appId = env.QQ_APP_ID?.trim()
  const appKey = env.QQ_APP_KEY?.trim()
  const callback = env.QQ_CALLBACK_URL?.trim()
  if (!appId || !appKey || !callback || !/^\d+$/.test(appId) || !URL.canParse(callback)) return null
  const url = new URL(callback)
  if (url.protocol !== 'https:' || url.port || callback !== url.origin + CALLBACK) return null
  return { appId, appKey, callback }
}

type Config = NonNullable<ReturnType<typeof qqConfig>>

export function authorizeUrl(config: Config, state: string) {
  const params = new URLSearchParams({
    response_type: 'code',
    client_id: config.appId,
    redirect_uri: config.callback,
    scope: 'get_user_info',
    state,
  })
  return `${QQ_ORIGIN}/oauth2.0/authorize?${params}`
}

async function request(path: string, params: Record<string, string>) {
  const url = new URL(path, QQ_ORIGIN)
  url.search = new URLSearchParams(params).toString()
  const response = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: 'error' })
  if (!response.ok) throw new Error('QQ request failed')
  const data = await response.json() as Record<string, unknown>
  if (!data || data.error !== undefined) throw new Error('QQ authorization failed')
  return data
}

function avatarUrl(value: unknown) {
  if (typeof value !== 'string' || !URL.canParse(value) || value.length > 2048) return ''
  const url = new URL(value)
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port ||
      !/(^|\.)(qlogo\.cn|qpic\.cn|qq\.com)$/i.test(url.hostname)) return ''
  url.protocol = 'https:'
  return url.href
}

// Keep the access token in this call only. Never forward provider URLs/errors to the client or logs.
export async function getQQVisitor(config: Config, code: string) {
  const { access_token } = await request('/oauth2.0/token', {
    grant_type: 'authorization_code',
    client_id: config.appId,
    client_secret: config.appKey,
    redirect_uri: config.callback,
    code,
    fmt: 'json',
  })
  if (typeof access_token !== 'string' || !access_token) throw new Error('Missing access token')
  const { openid, client_id } = await request('/oauth2.0/me', { access_token, fmt: 'json' })
  if (String(client_id) !== config.appId || typeof openid !== 'string' || !/^[\w-]{1,128}$/.test(openid)) {
    throw new Error('Invalid QQ identity')
  }
  const profile = await request('/user/get_user_info', {
    access_token, oauth_consumer_key: config.appId, openid, format: 'json',
  })
  if (profile.ret !== 0 || typeof profile.nickname !== 'string' || !profile.nickname.trim()) {
    throw new Error('Invalid QQ profile')
  }
  const user: Visitor = {
    nickname: profile.nickname.trim().replace(/[\r\n\t]+/g, ' '),
    avatar: avatarUrl(profile.figureurl_qq_2) || avatarUrl(profile.figureurl_qq_1) || avatarUrl(profile.figureurl_2),
  }
  return { openid, user }
}

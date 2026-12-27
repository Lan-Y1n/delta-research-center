import { randomUUID } from 'node:crypto'
import type { MessageStore } from './store.mts'

const BEIJING_OFFSET = 8 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

export function smtpConfig(env: NodeJS.ProcessEnv) {
  const host = env.SMTP_HOST?.trim()
  const port = Number(env.SMTP_PORT)
  const user = env.SMTP_USER?.trim()
  const pass = env.SMTP_PASS
  const sender = env.SMTP_FROM?.trim() || user
  const to = env.SITE_OWNER_EMAIL?.trim()
  const address = /^[^\s,;<>@:]+@[^\s,;<>@:]+$/
  const named = sender?.match(/^([^<>\r\n]+)\s*<([^<>]+)>$/)
  const from = named ? { name: named[1].trim().replace(/^"(.*)"$/, '$1'), address: named[2] } : sender
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !pass || !user ||
      !from || !address.test(typeof from === 'string' ? from : from.address) || !to || !address.test(to)) return null
  return { host, port, user, pass, from, to }
}

type SmtpConfig = NonNullable<ReturnType<typeof smtpConfig>>
type Batch = ReturnType<MessageStore['pending']>

export function renderDigest(messages: Batch) {
  return {
    subject: `网站新留言汇总（${messages.length} 条）`,
    text: [
      '请登录网站管理后台，在「访客留言」中回复。此邮件仅用于通知。',
      ...messages.map(({ id, nickname, createdAt, content }) => {
        const localTime = new Date(Date.parse(createdAt) + BEIJING_OFFSET).toISOString().slice(0, 19).replace('T', ' ')
        return `#${id}  ${nickname}  ·  ${localTime}（北京时间）\n> ${content.replaceAll('\n', '\n> ')}`
      }),
    ].join('\n\n'),
  }
}

async function sendMail(config: SmtpConfig, mail: ReturnType<typeof renderDigest>) {
  const { default: nodemailer } = await import('nodemailer')
  const { host, port, user, pass, from, to } = config
  const transport = nodemailer.createTransport({
    host, port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 60_000,
    disableFileAccess: true, disableUrlAccess: true,
  })
  try {
    const info = await transport.sendMail({ from, to, ...mail })
    if (info.accepted.length !== 1 || info.rejected.length) throw new Error('SMTP did not accept recipient')
  } finally {
    transport.close()
  }
}

export async function runDigest(store: MessageStore, config: SmtpConfig | null, send = sendMail) {
  const owner = randomUUID()
  if (!store.claimDigest(owner)) throw new Error('Digest already in progress')
  try {
    // Snapshot the upper ID once so arrivals during SMTP wait for the next run.
    const throughId = store.pendingThrough()
    if (!throughId) return 0
    if (!config) throw new Error('Missing SMTP configuration')
    let sent = 0
    while (true) {
      const batch = store.pending(throughId)
      if (!batch.length) return sent
      store.renewDigest(owner)
      await send(config, renderDigest(batch))
      const lastId = batch[batch.length - 1].id
      const count = store.markNotified(owner, lastId)
      if (count !== batch.length) throw new Error('Digest acknowledgement failed')
      sent += batch.length
      if (lastId === throughId) return sent
    }
  } finally {
    store.releaseDigest(owner)
  }
}

// Recompute against the wall clock each day, independent of the host's timezone.
export function nextDigestDelay(configuredTime?: string, now = Date.now()) {
  const time = configuredTime?.trim() || '09:00'
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Invalid MESSAGE_DIGEST_TIME')
  const [hour, minute] = time.split(':').map(Number)
  const target = (hour * 60 + minute) * 60_000
  const remaining = target - ((now + BEIJING_OFFSET) % DAY)
  return remaining > 0 ? remaining : remaining + DAY
}

export function scheduleDigest(time: string | undefined, run: () => Promise<number>) {
  let timer: NodeJS.Timeout | undefined
  function schedule() {
    timer = setTimeout(async () => {
      try {
        await run()
      } catch {
        console.error('[留言] 邮件汇总失败，请检查 SMTP 和数据库。未确认的留言将在下次重试。')
      } finally {
        if (timer) schedule()
      }
    }, nextDigestDelay(time))
    timer.unref()
  }
  schedule()
  return () => {
    clearTimeout(timer)
    timer = undefined
  }
}

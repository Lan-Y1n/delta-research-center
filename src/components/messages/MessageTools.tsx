import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react'
import {
  MESSAGE_LIMIT, hasUnsupportedControl, messageLength, messageText,
  type MessagePage, type PrivateMessage, type Visitor,
} from '../../../shared/messages'

export class SessionExpired extends Error {}

export async function messageRequest<T>(
  url: string,
  csrfToken?: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      ...(csrfToken ? { 'X-Delta-CSRF': csrfToken } : {}),
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
  if (res.status === 401 || res.status === 403) throw new SessionExpired('登录状态已变更，请刷新页面后重新登录。')
  if (!res.headers.get('content-type')?.includes('application/json')) throw new Error('留言服务暂不可用。')
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || '请求失败，请稍后重试。')
  return data
}

function errorText(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError) ? error.message : '网络连接失败，请稍后重试。'
}

const formatDate = new Intl.DateTimeFormat('zh-CN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Shanghai',
})

export function VisitorName({ user }: { user: Visitor }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="flex min-w-0 items-center gap-3">
      {user.avatar && !failed ? (
        <img src={user.avatar} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)}
          className="h-10 w-10 shrink-0 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-klein text-white">
          {Array.from(user.nickname)[0]}
        </span>
      )}
      <bdi className="text-sm font-medium text-white [overflow-wrap:anywhere]">{user.nickname}</bdi>
    </div>
  )
}

export function MessageBody({ message }: { message: PrivateMessage }) {
  return (
    <>
      <time dateTime={message.createdAt} className="text-xs text-ice-dim">
        {formatDate.format(new Date(message.createdAt))}
      </time>
      <p className="mt-2 whitespace-pre-wrap text-base leading-relaxed text-white/90 [overflow-wrap:anywhere]">
        {message.content}
      </p>
      {message.reply && message.repliedAt && (
        <div className="mt-4 border-l-2 border-klein-vivid pl-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="text-klein-ice">站长回复</span>
            <time dateTime={message.repliedAt} className="text-ice-dim">
              {formatDate.format(new Date(message.repliedAt))}
            </time>
          </div>
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-white/85 [overflow-wrap:anywhere]">
            {message.reply}
          </p>
        </div>
      )}
    </>
  )
}

export function MessageEditor({ reply = false, send, onCancel }: {
  reply?: boolean
  send: (text: string) => Promise<void>
  onCancel?: () => void
}) {
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const counter = useId()
  const count = messageLength(draft)
  const tooLong = count > MESSAGE_LIMIT
  const invalidCharacter = hasUnsupportedControl(draft)
  const feedback = tooLong ? `内容超出 ${count - MESSAGE_LIMIT} 字，请精简后再发送。`
    : invalidCharacter ? '内容包含不支持的控制字符，请删除后再试。' : error

  async function submit(event: FormEvent) {
    event.preventDefault()
    const text = messageText(draft)
    if (busy || tooLong || !text) return
    setBusy(true)
    setError('')
    try {
      await send(text)
      setDraft('')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-5">
      <textarea
        aria-label={reply ? '回复内容' : '留言内容'}
        aria-describedby={feedback ? `${counter} ${counter}-feedback` : counter}
        aria-invalid={tooLong || invalidCharacter}
        required
        rows={reply ? 3 : 4}
        value={draft}
        disabled={busy}
        placeholder={reply ? '写给这位访客的回复…' : '想对站长说些什么？'}
        onChange={(event) => { setDraft(event.target.value); setError('') }}
        className="block w-full resize-y rounded-2xl border border-white/15 bg-ink px-4 py-3.5 text-base leading-relaxed text-white placeholder:text-ice-dim/80 focus:border-klein-glow focus:outline-none"
      />
      {feedback && <p id={`${counter}-feedback`} role="alert" className="mt-3 text-sm text-red-300">{feedback}</p>}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span id={counter} className={`font-mono text-xs ${tooLong ? 'text-red-300' : 'text-ice-dim'}`}>
          {count} / {MESSAGE_LIMIT}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {onCancel && (
            <button type="button" onClick={onCancel} disabled={busy} className="tl-btn tl-btn--sm tl-btn--ghost">
              取消
            </button>
          )}
          <button type="submit" disabled={busy || tooLong || !messageText(draft)}
            className="tl-btn tl-btn--sm tl-btn--primary disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? '正在发送…' : reply ? '发送回复' : '提交留言'}
          </button>
        </div>
      </div>
    </form>
  )
}

export function MessageList<T extends PrivateMessage>({
  url, csrfToken, title, children,
}: {
  url: string
  csrfToken: string
  title: string
  children: (message: T) => ReactNode
}) {
  const [items, setItems] = useState<T[]>([])
  const [page, setPage] = useState<{ before?: number }>({})
  const [next, setNext] = useState<number | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    setBusy(true)
    setError('')
    const path = page.before ? `${url}?before=${page.before}` : url
    messageRequest<MessagePage<T>>(path, csrfToken, { signal: controller.signal })
      .then(({ messages, nextBefore }) => {
        if (controller.signal.aborted) return
        setItems(old => page.before ? [...old, ...messages] : messages)
        setNext(nextBefore)
      })
      .catch(err => {
        if (controller.signal.aborted) return
        if (err instanceof SessionExpired) {
          setItems([])
          setNext(null)
        }
        setError(errorText(err))
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false)
      })
    return () => controller.abort()
  }, [url, csrfToken, page])

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-medium text-white">{title}</h3>
        <button type="button" onClick={() => setPage({})} disabled={busy} className="text-sm text-klein-glow hover:text-white">
          刷新列表
        </button>
      </div>
      {items.map(message => (
        <article key={message.id} className="mt-5 border-t border-white/10 pt-5">{children(message)}</article>
      ))}
      {error && <p className="mt-4 text-sm text-red-300" role="alert">{error}</p>}
      {busy && <p role="status" className="mt-4 text-sm text-ice-dim">正在读取留言…</p>}
      {!error && !busy && !items.length && <p className="mt-3 text-sm text-ice-dim">还没有留言。</p>}
      {next && !busy && (
        <button className="tl-btn tl-btn--sm tl-btn--ghost mt-5" type="button" onClick={() => setPage({ before: next })}>
          查看更早的留言
        </button>
      )}
    </div>
  )
}

import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { PrivateMessage, VisitorSession } from '../../../shared/messages'
import { LockIcon } from '../Icons'
import { MessageBody, MessageEditor, MessageList, SessionExpired, VisitorName, messageRequest } from './MessageTools'

type SignedIn = Extract<VisitorSession, { authenticated: true }>

function validSession(result: VisitorSession) {
  if (result?.authenticated === false) return true
  return result?.authenticated === true &&
    typeof result.csrfToken === 'string' && result.csrfToken.length > 0 &&
    typeof result.user?.nickname === 'string' && typeof result.user.avatar === 'string'
}

function Correspondence({ session, onLogout, onSent }: {
  session: SignedIn
  onLogout: () => void
  onSent: () => void
}) {
  const [sent, setSent] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState('')
  const { csrfToken, user } = session

  async function logout() {
    setLeaving(true)
    try {
      await messageRequest('/api/qq/logout', csrfToken, { method: 'POST' })
      onLogout()
    } catch {
      setError('未能确认退出，请刷新页面后重试。')
      setLeaving(false)
    }
  }

  async function submit(content: string) {
    await messageRequest('/api/messages', csrfToken, {
      method: 'POST', body: JSON.stringify({ content }),
    })
    onSent()
    setSent(value => value + 1)
  }

  return (
    <>
      <div className="mt-6 flex items-center justify-between gap-4">
        <VisitorName user={user} />
        <button type="button" disabled={leaving} onClick={logout} className="shrink-0 text-sm text-ice-dim hover:text-white">
          退出登录
        </button>
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      <MessageEditor send={submit} />
      {sent > 0 && <p role="status" className="mt-3 text-sm text-emerald-300">留言已提交，可在下方查看回复。</p>}
      <MessageList<PrivateMessage> key={sent} url="/api/messages" csrfToken={csrfToken} title="我的留言">
        {message => <MessageBody message={message} />}
      </MessageList>
    </>
  )
}

export function VisitorMessages() {
  const location = useLocation()
  const navigate = useNavigate()
  const [failure, setFailure] = useState<string | null>(null)
  const [session, setSession] = useState<VisitorSession | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const [retry, setRetry] = useState(0)
  const channel = useRef<BroadcastChannel | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const error = params.get('qq')
    if (error !== 'invalid' && error !== 'failed') return
    setFailure(error)
    params.delete('qq')
    navigate({ pathname: location.pathname, search: params.toString(), hash: location.hash },
      { replace: true, state: location.state })
  }, [location, navigate])

  function signedOut() {
    setSession(null)
    setRetry(value => value + 1)
    channel.current?.postMessage('signed-out')
  }

  useEffect(() => {
    let current: AbortController | undefined
    async function check() {
      current?.abort()
      const controller = new AbortController()
      current = controller
      const timeout = window.setTimeout(() => controller.abort(), 10_000)
      try {
        const result = await messageRequest<VisitorSession>('/api/qq/session', undefined, {
          signal: controller.signal,
        })
        if (current !== controller) return
        if (!validSession(result)) throw new Error('登录状态响应不完整')
        setSession(result)
        setUnavailable(false)
        if (result.authenticated) setFailure(null)
      } catch (error) {
        // Superseded or unmounted checks can be ignored. A timeout still needs a retry prompt.
        if (current !== controller) return
        if (error instanceof SessionExpired) {
          setSession({ authenticated: false, loginAvailable: true })
          setUnavailable(false)
        } else {
          // A transient failure is not a sign-out. Keep the keyed editor and its draft mounted.
          setSession(previous => previous?.authenticated ? previous : null)
          setUnavailable(true)
        }
      } finally {
        window.clearTimeout(timeout)
      }
    }
    const onVisible = () => { if (!document.hidden) void check() }
    // Signal sign-out without copying private data or tokens between tabs.
    if (typeof BroadcastChannel !== 'undefined') {
      channel.current = new BroadcastChannel('delta-qq-session')
      channel.current.onmessage = event => {
        if (event.data !== 'signed-out') return
        setSession(null)
        void check()
      }
    }
    void check()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('online', onVisible)
    return () => {
      current?.abort()
      current = undefined
      channel.current?.close()
      channel.current = null
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
      window.removeEventListener('online', onVisible)
    }
  }, [retry])

  return (
    <section id="messages" aria-labelledby="message-title" className="rounded-3xl bg-[#0D111C] p-6 ring-1 ring-white/[0.08] sm:p-8">
      <div className="flex items-center gap-2 font-mono text-[11px] tracking-[0.16em] text-klein-glow">
        <LockIcon className="h-3.5 w-3.5" />
        PRIVATE MESSAGE
      </div>
      <h2 id="message-title" className="mt-3 font-serif text-2xl font-bold text-white sm:text-3xl">给站长留言</h2>
      <p className="mt-2 text-sm leading-relaxed text-ice-dim">
        留言和回复仅你与站长可见。{!session?.authenticated && '首次使用 QQ 登录会自动注册。'}
      </p>
      {unavailable && (
        <p role="alert" className="mt-5 text-sm text-ice-dim">
          {session?.authenticated
            ? '暂时无法确认登录状态，草稿仍保留在当前页面。请恢复网络后重试。'
            : '留言服务暂不可用，仍可通过邮箱联系站长。'}
          <button type="button" className="ml-2 text-klein-glow" onClick={() => setRetry(value => value + 1)}>重试</button>
        </p>
      )}
      {!session ? (
        !unavailable && <p role="status" className="mt-5 text-sm text-ice-dim">正在确认登录状态…</p>
      ) : session.authenticated ? (
        <Correspondence key={session.csrfToken} session={session} onLogout={signedOut} onSent={() => setUnavailable(false)} />
      ) : (
        <>
          {failure && (
            <p role="alert" className="mt-3 text-sm text-red-300">
              {failure === 'invalid' ? 'QQ 授权已取消或过期，请重新登录。' : 'QQ 登录失败，请稍后再试。'}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            {session.loginAvailable ? (
              <a className="tl-btn tl-btn--primary" href="/api/qq/login">
                <img src="/images/qq-connect.png" width="16" height="16" alt="" />QQ 登录
              </a>
            ) : (
              <button type="button" disabled className="tl-btn tl-btn--ghost disabled:cursor-not-allowed">
                <img src="/images/qq-connect.png" width="16" height="16" alt="" />QQ 登录
              </button>
            )}
            <span className="text-sm text-ice-dim">
              {session.loginAvailable ? '登录后可留言、查看回复。' : '暂未开放，请通过邮箱联系站长。'}
            </span>
          </div>
        </>
      )}
    </section>
  )
}

import { useState } from 'react'
import type { InboxMessage } from '../../../shared/messages'
import { MessageBody, MessageEditor, MessageList, VisitorName, messageRequest } from './MessageTools'

type Reply = Pick<InboxMessage, 'reply' | 'repliedAt'>

function InboxItem({ message, csrfToken }: { message: InboxMessage; csrfToken: string }) {
  const [editing, setEditing] = useState(false)
  const [sent, setSent] = useState<Reply | null>(null)

  async function reply(text: string) {
    const result = await messageRequest<Reply>(`/api/vault/messages/${message.id}/reply`, csrfToken, {
      method: 'PUT', body: JSON.stringify({ reply: text }),
    })
    setSent(result)
    setEditing(false)
  }

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <VisitorName user={message.user} />
        <span className="text-xs text-ice-dim">
          #{message.id} · 邮件
          <span className={message.notifiedAt ? 'text-emerald-300' : 'text-amber-200'}>
            {message.notifiedAt ? '已通知' : '未通知'}
          </span>
        </span>
      </div>
      <MessageBody message={sent ? { ...message, ...sent } : message} />
      {sent && <p role="status" className="mt-4 text-sm text-emerald-300">回复已发送。</p>}
      {!message.reply && !sent && (
        editing ? <MessageEditor reply send={reply} onCancel={() => setEditing(false)} /> : (
          <button type="button" className="tl-btn tl-btn--sm tl-btn--ghost mt-4" onClick={() => setEditing(true)}>
            回复留言
          </button>
        )
      )}
    </>
  )
}

export function MessageInbox({ csrfToken }: { csrfToken: string }) {
  return (
    <section className="mt-6 rounded-2xl border border-klein-vivid/25 bg-[#0D111C] p-5 sm:p-8">
      <h2 className="font-display text-xl font-medium text-white">访客留言</h2>
      <p className="mt-2 text-sm leading-relaxed text-ice-dim">
        回复发送后，仅留言本人登录可见。邮件状态指站长汇总邮件的发送结果，时间均为北京时间。
      </p>
      <MessageList<InboxMessage> url="/api/vault/messages" csrfToken={csrfToken} title="全部留言">
        {message => <InboxItem message={message} csrfToken={csrfToken} />}
      </MessageList>
    </section>
  )
}

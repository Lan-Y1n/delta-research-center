export const MESSAGE_LIMIT = 1000

export interface Visitor {
  nickname: string
  avatar: string
}

export type VisitorSession =
  | { authenticated: false; loginAvailable: boolean }
  | { authenticated: true; user: Visitor; csrfToken: string }

export interface PrivateMessage {
  id: number
  content: string
  createdAt: string
  reply: string | null
  repliedAt: string | null
}

export interface InboxMessage extends PrivateMessage {
  user: Visitor
  notifiedAt: string | null
}

export interface MessagePage<T> {
  messages: T[]
  nextBefore: number | null
}

// Count Unicode code points on both sides, including supplementary characters once.
export function messageLength(text: string) {
  return Array.from(text).length
}

export function hasUnsupportedControl(text: string) {
  return /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(text)
}

export function messageText(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const text = value.replace(/\r\n?/g, '\n').trim()
  if (!text || messageLength(text) > MESSAGE_LIMIT || hasUnsupportedControl(value)) return null
  return text
}

import { closeSync, openSync } from 'node:fs'
import { join } from 'node:path'
import type { SQLOutputValue } from 'node:sqlite'
import type { InboxMessage, MessagePage, PrivateMessage, Visitor } from '../../shared/messages.ts'

export interface MessageStorage {
  dataDir: string
  encryptPayload(value: string | Visitor): string
  decryptPayload(value: string): unknown
}

const PAGE_SIZE = 20
const MAIL_BATCH_SIZE = 50

export function openMessageStore({ dataDir, encryptPayload, decryptPayload }: MessageStorage) {
  // Vite also loads the server configuration during a frontend-only build.
  const { DatabaseSync } = process.getBuiltinModule('node:sqlite')
  const filename = join(dataDir, 'messages.sqlite')
  closeSync(openSync(filename, 'a', 0o600))
  const schema = `
    PRAGMA busy_timeout = 3000;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS qq_users (
      id INTEGER PRIMARY KEY,
      openid TEXT NOT NULL UNIQUE,
      profile TEXT NOT NULL,
      created_at TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES qq_users(id),
      content TEXT NOT NULL,
      created_at TEXT NOT NULL,
      notified_at TEXT,
      reply TEXT,
      replied_at TEXT
    ) STRICT;
    CREATE INDEX IF NOT EXISTS by_author ON messages(user_id, id);
    CREATE INDEX IF NOT EXISTS pending_mail ON messages(id) WHERE notified_at IS NULL;
    CREATE TABLE IF NOT EXISTS digest_lock (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      owner TEXT NOT NULL,
      expires_at INTEGER NOT NULL
    ) STRICT;
  `
  const db = new DatabaseSync(filename)
  try {
    db.exec(schema)
  } catch (error) {
    // The service cannot own or close this handle until initialization succeeds.
    db.close()
    throw error
  }

  function signIn(openid: string, user: Visitor): number {
    const result = db.prepare(`
      INSERT INTO qq_users (openid, profile, created_at) VALUES (?, ?, ?)
      ON CONFLICT(openid) DO UPDATE SET profile = excluded.profile
      RETURNING id
    `).get(openid, encryptPayload(user), new Date().toISOString())
    return Number(result!.id)
  }

  function submit(userId: number, content: string): PrivateMessage {
    const createdAt = new Date().toISOString()
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO messages (user_id, content, created_at) VALUES (?, ?, ?)'
    ).run(userId, encryptPayload(content), createdAt)
    return { id: Number(lastInsertRowid), content, createdAt, reply: null, repliedAt: null }
  }

  function reply(id: number, text: string) {
    const repliedAt = new Date().toISOString()
    const { changes } = db.prepare(
      'UPDATE messages SET reply = ?, replied_at = ? WHERE id = ? AND reply IS NULL'
    ).run(encryptPayload(text), repliedAt, id)
    return changes === 1 ? { reply: text, repliedAt } : null
  }

  type Row = Record<string, SQLOutputValue>

  function readMessage(row: Row): PrivateMessage {
    return {
      id: Number(row.id),
      content: decryptPayload(String(row.content)) as string,
      createdAt: String(row.created_at),
      reply: row.reply === null ? null : decryptPayload(String(row.reply)) as string,
      repliedAt: row.replied_at as string | null,
    }
  }

  function page<T extends PrivateMessage>(rows: Row[], read: (row: Row) => T): MessagePage<T> {
    const messages = rows.slice(0, PAGE_SIZE).map(read)
    return { messages, nextBefore: rows.length > PAGE_SIZE ? messages[PAGE_SIZE - 1].id : null }
  }

  function byAuthor(userId: number, before: number) {
    const rows = db.prepare(`
      SELECT id, content, created_at, reply, replied_at FROM messages
      WHERE user_id = ? AND id < ? ORDER BY id DESC LIMIT ?
    `).all(userId, before, PAGE_SIZE + 1)
    return page(rows, readMessage)
  }

  function inbox(before: number): MessagePage<InboxMessage> {
    const rows = db.prepare(`
      SELECT m.id, m.content, m.created_at, m.reply, m.replied_at, u.profile, m.notified_at
      FROM messages m JOIN qq_users u ON u.id = m.user_id
      WHERE m.id < ? ORDER BY m.id DESC LIMIT ?
    `).all(before, PAGE_SIZE + 1)
    return page(rows, row => ({
      ...readMessage(row),
      user: decryptPayload(String(row.profile)) as Visitor,
      notifiedAt: row.notified_at as string | null,
    }))
  }

  // A short lease also covers a manual run in a separate Node process.
  // Keep the database writable during SMTP, and acknowledge only the snapshot.
  function claimDigest(owner: string) {
    const now = Date.now()
    return db.prepare(`
      INSERT INTO digest_lock VALUES (1, ?, ?)
      ON CONFLICT(id) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at
      WHERE digest_lock.expires_at <= ?
    `).run(owner, now + 10 * 60_000, now).changes === 1
  }

  function renewDigest(owner: string) {
    const result = db.prepare('UPDATE digest_lock SET expires_at = ? WHERE owner = ?')
      .run(Date.now() + 10 * 60_000, owner)
    if (!result.changes) throw new Error('Digest lease lost')
  }

  function pendingThrough() {
    return Number(db.prepare('SELECT MAX(id) AS last FROM messages WHERE notified_at IS NULL').get()?.last ?? 0)
  }

  function pending(throughId = Number.MAX_SAFE_INTEGER) {
    return db.prepare(`
      SELECT m.id, m.content, m.created_at, u.profile
      FROM messages m JOIN qq_users u ON u.id = m.user_id
      WHERE m.notified_at IS NULL AND m.id <= ? ORDER BY m.id LIMIT ?
    `).all(throughId, MAIL_BATCH_SIZE).map((row) => ({
      id: Number(row.id),
      content: decryptPayload(String(row.content)) as string,
      createdAt: String(row.created_at),
      nickname: (decryptPayload(String(row.profile)) as Visitor).nickname,
    }))
  }

  function markNotified(owner: string, throughId: number) {
    return db.prepare(`
      UPDATE messages SET notified_at = ? WHERE notified_at IS NULL AND id <= ?
        AND EXISTS (SELECT 1 FROM digest_lock WHERE owner = ?)
    `).run(new Date().toISOString(), throughId, owner).changes
  }

  function releaseDigest(owner: string) {
    db.prepare('DELETE FROM digest_lock WHERE owner = ?').run(owner)
  }

  return {
    signIn, submit, reply, byAuthor, inbox,
    claimDigest, renewDigest, pendingThrough, pending, markNotified, releaseDigest,
    close: () => db.close(),
  }
}

export type MessageStore = ReturnType<typeof openMessageStore>

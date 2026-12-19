import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DEFAULT_DATA_DIR = path.join(__dirname, 'data')

const PBKDF2_ITERATIONS = 600_000
const PBKDF2_KEYLEN = 64
const SESSION_TTL_MS = 2 * 60 * 60 * 1000 // 2 hours
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_MS = 10 * 60 * 1000 // 10 minutes
const MAX_BODY_BYTES = 512 * 1024 // 512 KB

export function createVaultService(options = {}) {
  const dataDir = options.dataDir || DEFAULT_DATA_DIR
  fs.mkdirSync(dataDir, { recursive: true })

  const keyPath = path.join(dataDir, '.vault.key')
  const authPath = path.join(dataDir, 'admin-auth.json')
  const contentEncPath = path.join(dataDir, 'site-content.enc')
  const auditLogPath = path.join(dataDir, 'audit.jsonl')

  const sessions = new Map()
  const loginAttempts = new Map()

  function getMasterKey() {
    if (process.env.DELTA_VAULT_SECRET) {
      return crypto.scryptSync(process.env.DELTA_VAULT_SECRET, 'delta-vault-static-kdf', 32)
    }
    if (fs.existsSync(keyPath)) {
      return Buffer.from(fs.readFileSync(keyPath, 'utf8').trim(), 'hex')
    }
    const freshKey = crypto.randomBytes(32)
    fs.writeFileSync(keyPath, freshKey.toString('hex'), { encoding: 'utf8', mode: 0o600 })
    return freshKey
  }

  const masterKey = getMasterKey()

  function derivePasswordHash(passphrase, saltHex, iterations = PBKDF2_ITERATIONS) {
    return crypto.pbkdf2Sync(
      passphrase,
      Buffer.from(saltHex, 'hex'),
      iterations,
      PBKDF2_KEYLEN,
      'sha512'
    )
  }

  function ensureAuthRecord() {
    if (fs.existsSync(authPath)) {
      return JSON.parse(fs.readFileSync(authPath, 'utf8'))
    }
    const saltHex = crypto.randomBytes(32).toString('hex')
    const initialPassphrase = options.initialPassphrase || process.env.DELTA_ADMIN_KEY || 'DELTA-KLEIN-2026!'
    const hashHex = derivePasswordHash(initialPassphrase, saltHex).toString('hex')
    const record = {
      algorithm: 'PBKDF2-HMAC-SHA512',
      iterations: PBKDF2_ITERATIONS,
      saltHex,
      hashHex,
      updatedAt: new Date().toISOString(),
    }
    fs.writeFileSync(authPath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 })
    return record
  }

  ensureAuthRecord()

  function appendAudit(event, ip, detail = '') {
    const entry = {
      ts: new Date().toISOString(),
      event,
      ip: ip || 'local',
      detail: String(detail).slice(0, 240),
    }
    try {
      fs.appendFileSync(auditLogPath, JSON.stringify(entry) + '\n', 'utf8')
    } catch {
      // ignore non-fatal logging failure
    }
  }

  function readAuditRecent(limit = 30) {
    if (!fs.existsSync(auditLogPath)) return []
    const lines = fs
      .readFileSync(auditLogPath, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
    return lines
      .slice(-limit)
      .reverse()
      .map((line) => {
        try {
          return JSON.parse(line)
        } catch {
          return null
        }
      })
      .filter(Boolean)
  }

  function encryptPayload(obj) {
    const iv = crypto.randomBytes(12)
    const cipher = crypto.createCipheriv('aes-256-gcm', masterKey, iv)
    const plaintext = Buffer.from(JSON.stringify(obj), 'utf8')
    const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
    const tag = cipher.getAuthTag()
    return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`
  }

  function decryptPayload(blob) {
    const parts = String(blob).trim().split(':')
    if (parts.length !== 3) throw new Error('Invalid vault ciphertext format')
    const [ivHex, tagHex, dataHex] = parts
    const decipher = crypto.createDecipheriv('aes-256-gcm', masterKey, Buffer.from(ivHex, 'hex'))
    decipher.setAuthTag(Buffer.from(tagHex, 'hex'))
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataHex, 'hex')),
      decipher.final(),
    ])
    return JSON.parse(decrypted.toString('utf8'))
  }

  function sanitizeString(val) {
    return val
      .replace(/<\s*\/?\s*script\b[^>]*>/gi, '')
      .replace(/javascript\s*:/gi, '')
      .replace(/vbscript\s*:/gi, '')
      .replace(/data\s*:\s*text\/html/gi, '')
  }

  function sanitizeDeep(value, keyName = '') {
    if (typeof value === 'string') {
      const cleaned = sanitizeString(value)
      if (keyName === 'href') {
        const trimmed = cleaned.trim()
        if (
          trimmed &&
          !/^https?:\/\//i.test(trimmed) &&
          !/^mailto:/i.test(trimmed) &&
          !trimmed.startsWith('/')
        ) {
          return 'https://' + trimmed.replace(/^\/+/, '')
        }
      }
      return cleaned
    }
    if (Array.isArray(value)) {
      return value.slice(0, 100).map((item) => sanitizeDeep(item))
    }
    if (value && typeof value === 'object') {
      const out = {}
      for (const [k, v] of Object.entries(value)) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
        out[k] = sanitizeDeep(v, k)
      }
      return out
    }
    return value
  }

  function stripConfidentialFields(content) {
    if (!content) return null
    const cloned = JSON.parse(JSON.stringify(content))
    if (Array.isArray(cloned.personnel)) {
      cloned.personnel = cloned.personnel.map((person) => {
        const copy = { ...person }
        delete copy.privateAdminNote
        return copy
      })
    }
    return cloned
  }

  function readRawStoredContent() {
    if (!fs.existsSync(contentEncPath)) return null
    const raw = fs.readFileSync(contentEncPath, 'utf8')
    return decryptPayload(raw)
  }

  function writeStoredContent(contentObj) {
    if (contentObj.projects?.length > 100) {
      throw new Error('项目数量超过 100 条，未保存。请减少项目数量后重试。')
    }
    const sanitized = sanitizeDeep(contentObj)
    const projectIds = new Set()
    for (const project of sanitized.projects ?? []) {
      const id = project?.id
      if (typeof id !== 'string' || !id || id !== id.trim() || /[\\/?#%]|^\.\.?$/.test(id)) {
        throw new Error('请填写有效的项目编号，避免首尾空格或网址分隔符')
      }
      if (projectIds.has(id)) throw new Error('项目编号重复，请修改后再保存：' + id)
      projectIds.add(id)
    }
    sanitized.updatedAt = new Date().toISOString()
    const encrypted = encryptPayload(sanitized)
    const tmpPath = `${contentEncPath}.tmp`
    fs.writeFileSync(tmpPath, encrypted, { encoding: 'utf8', mode: 0o600 })
    fs.renameSync(tmpPath, contentEncPath)
    return sanitized
  }

  function clearStoredContent() {
    if (fs.existsSync(contentEncPath)) {
      fs.unlinkSync(contentEncPath)
    }
  }

  function verifyPassphrase(passphrase) {
    if (typeof passphrase !== 'string' || !passphrase) return false
    const record = ensureAuthRecord()
    const actual = derivePasswordHash(passphrase, record.saltHex, record.iterations)
    const expected = Buffer.from(record.hashHex, 'hex')
    if (actual.length !== expected.length) return false
    return crypto.timingSafeEqual(actual, expected)
  }

  function checkRateLimit(ip) {
    const now = Date.now()
    const state = loginAttempts.get(ip)
    if (!state) return { blocked: false, remainingMs: 0 }
    if (state.lockedUntil && state.lockedUntil > now) {
      return { blocked: true, remainingMs: state.lockedUntil - now }
    }
    if (state.lockedUntil && state.lockedUntil <= now) {
      loginAttempts.delete(ip)
    }
    return { blocked: false, remainingMs: 0 }
  }

  function recordFailedAttempt(ip) {
    const now = Date.now()
    const prev = loginAttempts.get(ip) || { count: 0, lockedUntil: 0 }
    const count = prev.count + 1
    const lockedUntil = count >= MAX_FAILED_ATTEMPTS ? now + LOCKOUT_MS : 0
    loginAttempts.set(ip, { count, lockedUntil })
    return { count, lockedUntil }
  }

  function clearFailedAttempts(ip) {
    loginAttempts.delete(ip)
  }

  function createSession(ip) {
    const sid = crypto.randomBytes(32).toString('hex')
    const csrfToken = crypto.randomBytes(24).toString('hex')
    const expiresAt = Date.now() + SESSION_TTL_MS
    sessions.set(sid, { csrfToken, expiresAt, ip, createdAt: Date.now() })
    return { sid, csrfToken, expiresAt }
  }

  function parseCookies(cookieHeader = '') {
    const out = {}
    for (const part of cookieHeader.split(';')) {
      const idx = part.indexOf('=')
      if (idx > 0) {
        const k = part.slice(0, idx).trim()
        const v = part.slice(idx + 1).trim()
        out[k] = v
      }
    }
    return out
  }

  function getValidSession(req) {
    const cookies = parseCookies(req.headers.cookie || '')
    const sid = cookies.dlt_vault_sid
    if (!sid) return null
    const session = sessions.get(sid)
    if (!session) return null
    if (session.expiresAt <= Date.now()) {
      sessions.delete(sid)
      return null
    }
    return { sid, ...session }
  }

  function rotatePassphrase(currentPassphrase, newPassphrase, keepSid, ip) {
    if (!verifyPassphrase(currentPassphrase)) {
      return { ok: false, error: '当前管理员主口令校验失败' }
    }
    if (typeof newPassphrase !== 'string' || newPassphrase.trim().length < 10) {
      return { ok: false, error: '新主口令长度至少需要 10 位字符' }
    }
    const saltHex = crypto.randomBytes(32).toString('hex')
    const hashHex = derivePasswordHash(newPassphrase, saltHex).toString('hex')
    const record = {
      algorithm: 'PBKDF2-HMAC-SHA512',
      iterations: PBKDF2_ITERATIONS,
      saltHex,
      hashHex,
      updatedAt: new Date().toISOString(),
    }
    fs.writeFileSync(authPath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 })
    for (const sid of sessions.keys()) {
      if (sid !== keepSid) sessions.delete(sid)
    }
    appendAudit('PASSPHRASE_ROTATED', ip, 'Master PBKDF2-SHA512 key rotated')
    return { ok: true }
  }

  function sendJson(res, status, data, extraHeaders = {}) {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      ...extraHeaders,
    })
    res.end(JSON.stringify(data))
  }

  function readJsonBody(req) {
    return new Promise((resolve, reject) => {
      let size = 0
      const chunks = []
      req.on('data', (chunk) => {
        size += chunk.length
        if (size > MAX_BODY_BYTES) {
          reject(new Error('Payload exceeds 512KB security limit'))
          req.destroy()
          return
        }
        chunks.push(chunk)
      })
      req.on('end', () => {
        try {
          const raw = Buffer.concat(chunks).toString('utf8')
          resolve(raw ? JSON.parse(raw) : {})
        } catch {
          reject(new Error('Invalid JSON payload'))
        }
      })
      req.on('error', reject)
    })
  }

  function getClientIp(req) {
    const xff = req.headers['x-forwarded-for']
    if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim()
    return req.socket?.remoteAddress || '127.0.0.1'
  }

  async function handleApiRequest(req, res) {
    const urlObj = new URL(req.url || '/', 'http://localhost')
    const pathname = urlObj.pathname
    if (!pathname.startsWith('/api/')) return false

    const ip = getClientIp(req)

    // Decoy honeypot on /api/admin*
    if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
      appendAudit('HONEYPOT_PROBE', ip, `Blocked probe to ${pathname}`)
      sendJson(res, 404, { error: 'SECTOR_UNMAPPED' })
      return true
    }

    // Public read-only sanitized site content
    if (pathname === '/api/content' && req.method === 'GET') {
      try {
        const stored = readRawStoredContent()
        sendJson(res, 200, {
          customized: Boolean(stored),
          content: stripConfidentialFields(stored),
        })
      } catch (err) {
        appendAudit('VAULT_INTEGRITY_ERROR', ip, err.message)
        sendJson(res, 500, { error: 'VAULT_DECRYPT_ERROR' })
      }
      return true
    }

    // Check current vault session
    if (pathname === '/api/vault/session' && req.method === 'GET') {
      const session = getValidSession(req)
      if (!session) {
        sendJson(res, 200, { authenticated: false })
        return true
      }
      sendJson(res, 200, {
        authenticated: true,
        csrfToken: session.csrfToken,
        expiresAt: session.expiresAt,
      })
      return true
    }

    // Login endpoint
    if (pathname === '/api/vault/login' && req.method === 'POST') {
      const limit = checkRateLimit(ip)
      if (limit.blocked) {
        appendAudit('LOGIN_LOCKED_REJECT', ip, `Locked for ${Math.ceil(limit.remainingMs / 1000)}s`)
        sendJson(res, 429, {
          error: `连续验证失败已触发安全锁定，请 ${Math.ceil(limit.remainingMs / 60000)} 分钟后再试`,
        })
        return true
      }

      try {
        const body = await readJsonBody(req)
        const ok = verifyPassphrase(body.passphrase || '')
        if (!ok) {
          const fail = recordFailedAttempt(ip)
          appendAudit('LOGIN_FAILED', ip, `Attempt ${fail.count}/${MAX_FAILED_ATTEMPTS}`)
          const left = Math.max(0, MAX_FAILED_ATTEMPTS - fail.count)
          sendJson(res, 401, {
            error:
              left > 0
                ? `主口令校验未通过（剩余尝试次数：${left}）`
                : '验证失败达上限，当前终端已被锁定 10 分钟',
          })
          return true
        }

        clearFailedAttempts(ip)
        const session = createSession(ip)
        appendAudit('LOGIN_SUCCESS', ip, 'Admin session established')
        const secureFlag = process.env.NODE_ENV === 'production' ? '; Secure' : ''
        sendJson(
          res,
          200,
          {
            authenticated: true,
            csrfToken: session.csrfToken,
            expiresAt: session.expiresAt,
          },
          {
            'Set-Cookie': `dlt_vault_sid=${session.sid}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}${secureFlag}`,
          }
        )
      } catch (err) {
        sendJson(res, 400, { error: err.message })
      }
      return true
    }

    // Authenticated endpoints below require session
    const session = getValidSession(req)
    if (!session) {
      sendJson(res, 401, { error: 'UNAUTHORIZED_SESSION' })
      return true
    }

    // Require CSRF header on all mutating methods
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      const csrfHeader = req.headers['x-delta-csrf']
      if (!csrfHeader || csrfHeader !== session.csrfToken) {
        appendAudit('CSRF_MISMATCH', ip, pathname)
        sendJson(res, 403, { error: 'CSRF_TOKEN_INVALID' })
        return true
      }
    }

    if (pathname === '/api/vault/logout' && req.method === 'POST') {
      sessions.delete(session.sid)
      appendAudit('LOGOUT', ip, 'Admin session terminated')
      sendJson(
        res,
        200,
        { ok: true },
        {
          'Set-Cookie': 'dlt_vault_sid=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0',
        }
      )
      return true
    }

    if (pathname === '/api/vault/content' && req.method === 'GET') {
      try {
        const stored = readRawStoredContent()
        sendJson(res, 200, {
          customized: Boolean(stored),
          content: stored,
          auditLogs: readAuditRecent(25),
        })
      } catch {
        sendJson(res, 500, { error: 'VAULT_READ_ERROR' })
      }
      return true
    }

    if (pathname === '/api/vault/content' && req.method === 'PUT') {
      try {
        const body = await readJsonBody(req)
        if (!body?.content?.meta || !Array.isArray(body.content.projects)) {
          sendJson(res, 400, { error: '数据结构校验未通过' })
          return true
        }
        const saved = writeStoredContent(body.content)
        appendAudit('CONTENT_UPDATED', ip, body.summary || 'Updated site content in AES-256-GCM vault')
        sendJson(res, 200, {
          ok: true,
          content: saved,
          publicContent: stripConfidentialFields(saved),
          auditLogs: readAuditRecent(25),
        })
      } catch (err) {
        sendJson(res, 400, { error: err.message })
      }
      return true
    }

    if (pathname === '/api/vault/reset' && req.method === 'POST') {
      clearStoredContent()
      appendAudit('CONTENT_RESET', ip, 'Restored factory seed dataset')
      sendJson(res, 200, {
        ok: true,
        auditLogs: readAuditRecent(25),
      })
      return true
    }

    if (pathname === '/api/vault/rotate-key' && req.method === 'POST') {
      try {
        const body = await readJsonBody(req)
        const result = rotatePassphrase(
          body.currentPassphrase || '',
          body.newPassphrase || '',
          session.sid,
          ip
        )
        if (!result.ok) {
          sendJson(res, 400, { error: result.error })
          return true
        }
        sendJson(res, 200, { ok: true, auditLogs: readAuditRecent(25) })
      } catch (err) {
        sendJson(res, 400, { error: err.message })
      }
      return true
    }

    sendJson(res, 404, { error: 'ENDPOINT_NOT_FOUND' })
    return true
  }

  return {
    handleApiRequest,
    verifyPassphrase,
    encryptPayload,
    decryptPayload,
    stripConfidentialFields,
    sanitizeDeep,
    writeStoredContent,
    readRawStoredContent,
    rotatePassphrase,
  }
}

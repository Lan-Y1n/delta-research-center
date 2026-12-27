import { isIP, SocketAddress } from 'node:net'
import type { IncomingMessage } from 'node:http'

function normalizeIp(value: string) {
  const address = value.trim()
  if (isIP(address) === 4) return address
  if (isIP(address) !== 6 || address.includes('%')) return null
  const canonical = new SocketAddress({ address, family: 'ipv6' }).address
  return canonical.replace(/^::ffff:(?=\d+\.)/, '')
}

// Only walk past explicitly trusted hops, starting with the actual TCP peer.
export function clientIpResolver(proxyList = '') {
  const proxies = new Set(proxyList.split(',').map(normalizeIp).filter(Boolean))
  return (req: IncomingMessage) => {
    const peer = normalizeIp(req.socket?.remoteAddress ?? '') || '127.0.0.1'
    const forwarded = req.headers['x-forwarded-for']
    if (!proxies.has(peer) || typeof forwarded !== 'string') return peer
    let client = peer
    for (const part of forwarded.split(',').reverse()) {
      if (!proxies.has(client)) break
      const address = normalizeIp(part)
      if (!address) return peer
      client = address
    }
    return client
  }
}

// Entries are ordered by expiry. Failed logins extend their window from the last failure,
// while visitor quotas use a fixed window starting at the first accepted request.
export function requestLimit<K>(max: number, windowMs: number, extend = false, capacity = 10_000) {
  const entries = new Map<K, { count: number; expires: number }>()
  function prune(now: number) {
    for (const [key, state] of entries) {
      if (state.expires > now) break
      entries.delete(key)
    }
  }
  return {
    get size() {
      prune(Date.now())
      return entries.size
    },
    retryAfter(key: K) {
      const now = Date.now()
      prune(now)
      const state = entries.get(key)
      return state && state.count >= max ? Math.ceil((state.expires - now) / 1000) : 0
    },
    record(key: K) {
      const now = Date.now()
      prune(now)
      const state = entries.get(key)
      if (state && !extend) return ++state.count
      entries.delete(key)
      if (entries.size >= capacity) entries.delete(entries.keys().next().value!)
      const count = (state?.count ?? 0) + 1
      entries.set(key, { count, expires: now + windowMs })
      return count
    },
    reset(key: K) { entries.delete(key) },
  }
}

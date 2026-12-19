import config from '@payload-config'
import { getPayload, type Payload } from 'payload'

/**
 * Returns a initialized Payload v3 Local API client.
 * In non-production local environments where PostgreSQL is not yet running,
 * returns `null` so pages can preview cleanly using the static seed snapshots.
 */
export async function getSafePayload(): Promise<Payload | null> {
  if (!process.env.DATABASE_URI && process.env.NODE_ENV !== 'production') {
    return null
  }

  try {
    return await getPayload({ config })
  } catch (err) {
    if (process.env.NODE_ENV === 'production') {
      throw err
    }
    console.warn('[DRC-DEV] PostgreSQL unavailable locally; rendering seed snapshot fallback.', err)
    return null
  }
}

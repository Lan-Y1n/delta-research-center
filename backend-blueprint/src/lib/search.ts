import { sql } from '@payloadcms/db-postgres'
import { getSafePayload } from './payload'
import { institutesSeed } from '@/seed/institutes'
import { projectsSeed } from '@/seed/projects'

export interface ArchiveProjectItem {
  id: string
  projectCode: string
  name: string
  nameEn: string
  instituteSlug: string
  instituteName: string
  progress: number
  status: '绝密' | '研发中' | '封存' | '已归档'
  featured: boolean
  abstract: string
  thumbnailUrl: string | null
}

/** Escapes SQL LIKE/ILIKE wildcard metacharacters (`%`, `_`, `\`) in user input. */
function escapeIlikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

/**
 * Chinese-optimized fuzzy search for `/archive`.
 * Strategy:
 *   1. Attempt PGroonga (`&@~`) full-text CJK index scan on PostgreSQL.
 *   2. Fall back to parameterized PostgreSQL `ILIKE` across projects + joined institutes
 *      (never uses `pg_trgm`, which breaks on 1-2 character Chinese queries).
 *   3. Fall back to seed snapshot filter when running local UI preview without PostgreSQL.
 */
export async function searchProjectsArchive(rawQuery = ''): Promise<ArchiveProjectItem[]> {
  const query = rawQuery.trim().slice(0, 100)
  const payload = await getSafePayload()

  // Local dev preview fallback when DATABASE_URI is not running
  if (!payload) {
    const instMap = new Map(institutesSeed.map((i) => [i.slug, i.name]))
    const q = query.toLowerCase()
    return projectsSeed
      .filter((p) => {
        if (!q) return true
        const instName = instMap.get(p.instituteSlug) ?? ''
        return (
          p.name.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.projectCode.toLowerCase().includes(q) ||
          p.status.toLowerCase().includes(q) ||
          p.abstract.toLowerCase().includes(q) ||
          instName.toLowerCase().includes(q)
        )
      })
      .map((p) => ({
        id: p.projectCode.toLowerCase(),
        projectCode: p.projectCode,
        name: p.name,
        nameEn: p.nameEn,
        instituteSlug: p.instituteSlug,
        instituteName: instMap.get(p.instituteSlug) ?? p.instituteSlug,
        progress: p.progress,
        status: p.status,
        featured: p.featured,
        abstract: p.abstract,
        thumbnailUrl: null,
      }))
  }

  let matchedIds: (number | string)[] | null = null

  if (query.length > 0) {
    const db = payload.db as unknown as {
      drizzle?: { execute: (q: ReturnType<typeof sql>) => Promise<{ rows?: { id: number | string }[] }> }
    }

    if (db?.drizzle?.execute) {
      // Tier 1: PGroonga CJK index operator `&@~`
      try {
        const pgroongaRes = await db.drizzle.execute(sql`
          SELECT p.id
          FROM projects p
          LEFT JOIN institutes i ON p.institute_id = i.id
          WHERE p.name &@~ ${query}
             OR p.project_code &@~ ${query}
             OR p.name_en &@~ ${query}
             OR p.status::text &@~ ${query}
             OR p.abstract &@~ ${query}
             OR i.name &@~ ${query}
          ORDER BY p.project_code ASC
          LIMIT 100;
        `)
        if (pgroongaRes?.rows) {
          matchedIds = pgroongaRes.rows.map((r) => r.id)
        }
      } catch {
        // Tier 2: Parameterized PostgreSQL ILIKE fallback (safe for 1-char & 2-char Chinese terms)
        const pattern = `%${escapeIlikePattern(query)}%`
        const ilikeRes = await db.drizzle.execute(sql`
          SELECT p.id
          FROM projects p
          LEFT JOIN institutes i ON p.institute_id = i.id
          WHERE p.name ILIKE ${pattern} ESCAPE '\'
             OR p.project_code ILIKE ${pattern} ESCAPE '\'
             OR p.name_en ILIKE ${pattern} ESCAPE '\'
             OR p.status::text ILIKE ${pattern} ESCAPE '\'
             OR p.abstract ILIKE ${pattern} ESCAPE '\'
             OR i.name ILIKE ${pattern} ESCAPE '\'
          ORDER BY p.project_code ASC
          LIMIT 100;
        `)
        if (ilikeRes?.rows) {
          matchedIds = ilikeRes.rows.map((r) => r.id)
        }
      }
    }
  }

  if (matchedIds && matchedIds.length === 0) {
    return []
  }

  const result = await payload.find({
    collection: 'projects',
    depth: 1,
    limit: 100,
    sort: 'projectCode',
    ...(matchedIds ? { where: { id: { in: matchedIds } } } : {}),
  })

  return result.docs.map((doc) => {
    const inst = typeof doc.institute === 'object' && doc.institute !== null ? doc.institute : null
    const thumb = typeof doc.thumbnail === 'object' && doc.thumbnail !== null ? doc.thumbnail : null
    return {
      id: String(doc.id),
      projectCode: String(doc.projectCode),
      name: String(doc.name),
      nameEn: String(doc.nameEn),
      instituteSlug: inst && 'slug' in inst ? String(inst.slug) : '',
      instituteName: inst && 'name' in inst ? String(inst.name) : '',
      progress: Number(doc.progress ?? 0),
      status: doc.status as ArchiveProjectItem['status'],
      featured: Boolean(doc.featured),
      abstract: String(doc.abstract),
      thumbnailUrl: thumb && 'url' in thumb && thumb.url ? String(thumb.url) : null,
    }
  })
}

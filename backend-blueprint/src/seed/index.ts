import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import { institutesSeed } from './institutes'
import { personnelSeed } from './personnel'
import { projectsSeed } from './projects'

/**
 * Ensures PGroonga extension and CJK full-text indexes exist on PostgreSQL.
 * Falls back gracefully when running against a plain PostgreSQL instance without PGroonga.
 */
async function ensurePgroongaIndexes(payload: Payload): Promise<void> {
  const db = payload.db as unknown as {
    drizzle?: { execute: (query: ReturnType<typeof sql>) => Promise<unknown> }
  }
  if (!db?.drizzle?.execute) return

  try {
    await db.drizzle.execute(sql`CREATE EXTENSION IF NOT EXISTS pgroonga;`)
    await db.drizzle.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_projects_pgroonga_cjk
      ON projects
      USING pgroonga (project_code, name, name_en, status, abstract);
    `)
    await db.drizzle.execute(sql`
      CREATE INDEX IF NOT EXISTS idx_institutes_pgroonga_cjk
      ON institutes
      USING pgroonga (name, name_en, description);
    `)
    payload.logger.info('[DRC-SEED] PGroonga CJK search indexes verified.')
  } catch {
    payload.logger.info(
      '[DRC-SEED] PGroonga extension not detected on current PostgreSQL host; parameterized ILIKE fallback active.',
    )
  }
}

/**
 * Idempotent first-run database seeder.
 * Populates the 6 core Institutes, 6 Institute Leaders, 8 Research Projects,
 * and optional bootstrap Commander account ONLY when the database is empty.
 */
export async function seedDatabaseIfEmpty(payload: Payload): Promise<void> {
  await ensurePgroongaIndexes(payload)

  // 1. Bootstrap initial admin user if configured and no users exist yet
  const adminEmail = process.env.DELTA_INIT_ADMIN_EMAIL?.trim()
  const adminPassword = process.env.DELTA_INIT_ADMIN_PASSWORD?.trim()
  if (adminEmail && adminPassword) {
    const existingUsers = await payload.count({ collection: 'users' })
    if (existingUsers.totalDocs === 0) {
      await payload.create({
        collection: 'users',
        data: {
          email: adminEmail,
          password: adminPassword,
          callsign: 'COMMANDER-01',
          role: 'commander',
        },
      })
      payload.logger.info(`[DRC-SEED] Provisioned initial commander account: ${adminEmail}`)
    }
  }

  // 2. Check whether Institutes have already been seeded
  const existingInstitutes = await payload.count({ collection: 'institutes' })
  if (existingInstitutes.totalDocs > 0) {
    return
  }

  payload.logger.info('[DRC-SEED] Empty database detected — seeding Delta Research Center archives...')

  // 3. Seed Institutes
  const instituteIdBySlug = new Map<string, number | string>()
  for (const inst of institutesSeed) {
    const created = await payload.create({
      collection: 'institutes',
      data: inst,
    })
    instituteIdBySlug.set(inst.slug, created.id)
  }

  // 4. Seed Personnel (6 Institute Leaders)
  const personnelIdBySlug = new Map<string, number | string>()
  for (const person of personnelSeed) {
    const instituteId = instituteIdBySlug.get(person.instituteSlug)
    if (!instituteId) {
      throw new Error(`[DRC-SEED] Missing institute slug "${person.instituteSlug}" for ${person.slug}`)
    }

    const created = await payload.create({
      collection: 'personnel',
      data: {
        slug: person.slug,
        personnelCode: person.personnelCode,
        order: person.order,
        name: person.name,
        nameEn: person.nameEn,
        title: person.title,
        clearanceLevel: person.clearanceLevel,
        isEncrypted: person.isEncrypted,
        institute: instituteId as number,
        dossier: person.dossier,
        researchFocus: person.researchFocus,
      },
    })
    personnelIdBySlug.set(person.slug, created.id)
  }

  // 5. Seed Projects
  for (const project of projectsSeed) {
    const instituteId = instituteIdBySlug.get(project.instituteSlug)
    if (!instituteId) {
      throw new Error(
        `[DRC-SEED] Missing institute slug "${project.instituteSlug}" for ${project.projectCode}`,
      )
    }
    const leadId = project.leadPersonnelSlug
      ? personnelIdBySlug.get(project.leadPersonnelSlug)
      : undefined

    await payload.create({
      collection: 'projects',
      data: {
        projectCode: project.projectCode,
        name: project.name,
        nameEn: project.nameEn,
        institute: instituteId as number,
        leadPersonnel: leadId ? (leadId as number) : undefined,
        progress: project.progress,
        status: project.status,
        featured: project.featured,
        abstract: project.abstract,
      },
    })
  }

  payload.logger.info(
    `[DRC-SEED] Seeded ${institutesSeed.length} institutes, ${personnelSeed.length} leaders, and ${projectsSeed.length} projects.`,
  )
}

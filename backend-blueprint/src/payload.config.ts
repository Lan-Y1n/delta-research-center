import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Institutes } from './collections/Institutes'
import { Personnel } from './collections/Personnel'
import { Projects } from './collections/Projects'
import { seedDatabaseIfEmpty } from './seed'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  // Obscure CMS admin panel behind custom secret route (never /admin)
  routes: {
    admin: '/delta-command',
    api: '/api',
  },
  cookiePrefix: 'dlt_cmd',
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: ' · DELTA COMMAND',
    },
  },
  collections: [Users, Media, Institutes, Personnel, Projects],
  editor: lexicalEditor(),
  secret:
    process.env.PAYLOAD_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? (() => {
          throw new Error('CRITICAL: PAYLOAD_SECRET environment variable must be set in production.')
        })()
      : 'delta-dev-ephemeral-secret-change-in-prod'),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    pool: {
      connectionString:
        process.env.DATABASE_URI || 'postgresql://delta_core:delta_local@127.0.0.1:5432/delta_research',
      max: 12,
      idleTimeoutMillis: 30_000,
    },
  }),
  // Strict 5MB upload cap — eliminates need for RAM-heavy ClamAV on 8GB host
  upload: {
    limits: {
      fileSize: 5 * 1024 * 1024,
    },
  },
  graphQL: {
    disablePlaygroundInProduction: true,
  },
  sharp,
  async onInit(payload) {
    await seedDatabaseIfEmpty(payload)
  },
})

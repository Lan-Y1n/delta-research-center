import config from '@payload-config'
import { getPayload } from 'payload'
import { seedDatabaseIfEmpty } from './index'

async function main() {
  const payload = await getPayload({ config })
  await seedDatabaseIfEmpty(payload)
  payload.logger.info('[DRC-SEED] Manual seed check complete.')
  process.exit(0)
}

main().catch((err) => {
  console.error('[DRC-SEED] Fatal error during database seeding:', err)
  process.exit(1)
})

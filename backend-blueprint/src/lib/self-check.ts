import assert from 'node:assert/strict'
import { deriveHardenedPasswordHash, verifyHardenedPasswordHash } from './auth-crypto'
import { institutesSeed } from '@/seed/institutes'
import { personnelSeed } from '@/seed/personnel'
import { projectsSeed } from '@/seed/projects'
import { searchProjectsArchive } from './search'

async function runSelfCheck() {
  // 1. Verify PBKDF2-HMAC-SHA512 (600,000 iterations) + constant-time check
  const hash = await deriveHardenedPasswordHash('DeltaCommand!2026#Secure')
  assert.ok(hash.startsWith('pbkdf2-sha512$600000$'), 'Expected 600k-iteration PBKDF2-SHA512 prefix')
  assert.equal(await verifyHardenedPasswordHash('DeltaCommand!2026#Secure', hash), true)
  assert.equal(await verifyHardenedPasswordHash('WrongPassphrase!2026', hash), false)

  // 2. Verify exact 6 core Chinese Institute names & 6 leaders (including 澜因, 慧矢, 质湮)
  const expectedNames = ['物理研究院', '生物研究院', '化学研究院', '数学研究院', '哲学研究院', '武装力量']
  assert.deepEqual(
    institutesSeed.map((i) => i.name),
    expectedNames,
  )
  assert.equal(personnelSeed.length, 6)
  const namedLeaders = personnelSeed.filter((p) => !p.isEncrypted).map((p) => p.name)
  assert.deepEqual(namedLeaders, ['澜因', '慧矢', '质湮'])

  // 3. Verify foreign-key slugs across personnel & projects
  const instSlugs = new Set(institutesSeed.map((i) => i.slug))
  const personSlugs = new Set(personnelSeed.map((p) => p.slug))
  for (const p of personnelSeed) {
    assert.ok(instSlugs.has(p.instituteSlug), `Unknown instituteSlug: ${p.instituteSlug}`)
  }
  for (const prj of projectsSeed) {
    assert.ok(instSlugs.has(prj.instituteSlug), `Unknown project instituteSlug: ${prj.instituteSlug}`)
    if (prj.leadPersonnelSlug) {
      assert.ok(personSlugs.has(prj.leadPersonnelSlug), `Unknown lead slug: ${prj.leadPersonnelSlug}`)
    }
  }

  // 4. Verify Chinese fuzzy search fallback across name, status, institute, and projectCode
  const secretProjects = await searchProjectsArchive('绝密')
  assert.ok(secretProjects.length >= 2 && secretProjects.every((p) => p.status === '绝密'))
  const physicsProjects = await searchProjectsArchive('物理研究院')
  assert.ok(physicsProjects.length >= 2)
  const exactCode = await searchProjectsArchive('DLT-PRJ-001')
  assert.equal(exactCode.length, 1)

  console.log('[DRC-CHECK] Phase 1 crypto, seed referential integrity, and CJK search checks PASSED.')
}

runSelfCheck().catch((err) => {
  console.error('[DRC-CHECK] Self-check failed:', err)
  process.exit(1)
})

import { createHmac, pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const pbkdf2Async = promisify(pbkdf2)

// OWASP Password Storage Cheat Sheet recommendation for PBKDF2-HMAC-SHA512
const PBKDF2_ITERATIONS = 600_000
const KEY_LENGTH_BYTES = 64
const SALT_LENGTH_BYTES = 32
const DIGEST = 'sha512'

function getPepperMaterial(password: string): Buffer {
  const secret = process.env.PAYLOAD_SECRET || 'delta-dev-ephemeral-secret-change-in-prod'
  return createHmac('sha512', secret).update(password, 'utf8').digest()
}

/**
 * Derives a hardened PBKDF2-HMAC-SHA512 (600,000 iterations) + server-peppered digest.
 * Stored as `pbkdf2-sha512$600000$<saltHex>$<hashHex>`.
 */
export async function deriveHardenedPasswordHash(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH_BYTES)
  const pepperedInput = getPepperMaterial(password)
  const derivedKey = await pbkdf2Async(
    pepperedInput,
    salt,
    PBKDF2_ITERATIONS,
    KEY_LENGTH_BYTES,
    DIGEST,
  )
  return `pbkdf2-sha512$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${derivedKey.toString('hex')}`
}

/**
 * Constant-time verification of a password against a stored `deriveHardenedPasswordHash` record.
 */
export async function verifyHardenedPasswordHash(
  password: string,
  encodedRecord: string,
): Promise<boolean> {
  const parts = encodedRecord.split('$')
  if (parts.length !== 4 || parts[0] !== 'pbkdf2-sha512') {
    return false
  }

  const iterations = Number(parts[1])
  if (!Number.isInteger(iterations) || iterations < 100_000) {
    return false
  }

  const salt = Buffer.from(parts[2], 'hex')
  const expectedKey = Buffer.from(parts[3], 'hex')
  if (salt.length !== SALT_LENGTH_BYTES || expectedKey.length !== KEY_LENGTH_BYTES) {
    return false
  }

  const pepperedInput = getPepperMaterial(password)
  const candidateKey = await pbkdf2Async(
    pepperedInput,
    salt,
    iterations,
    expectedKey.length,
    DIGEST,
  )

  return timingSafeEqual(candidateKey, expectedKey)
}

import { APIError, type CollectionConfig } from 'payload'
import { deriveHardenedPasswordHash, verifyHardenedPasswordHash } from '@/lib/auth-crypto'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: 'Command Operator / 指挥官账户',
    plural: 'Command Operators / 权限中枢账户',
  },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'callsign', 'role', 'updatedAt'],
  },
  auth: {
    // 2-hour short-lived JWT session + strict brute-force lockout
    tokenExpiration: 60 * 60 * 2,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    cookies: {
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'Strict',
    },
  },
  access: {
    // Strictly private: zero unauthenticated enumeration of admin accounts
    read: ({ req: { user } }) => Boolean(user),
    create: ({ req: { user } }) => Boolean(user),
    update: ({ req: { user } }) => Boolean(user),
    delete: ({ req: { user } }) => user?.role === 'commander',
  },
  hooks: {
    beforeValidate: [
      async ({ data, operation }) => {
        if (!data) return data
        const rawPassword = typeof data.password === 'string' ? data.password : undefined
        if ((operation === 'create' || operation === 'update') && rawPassword) {
          if (rawPassword.length < 12) {
            throw new APIError('Security Policy: Admin passphrase must be at least 12 characters.', 400)
          }
          // Compute OWASP-hardened 600k-iteration PBKDF2-SHA512 + HMAC pepper digest
          data.hardenedHash = await deriveHardenedPasswordHash(rawPassword)
        }
        return data
      },
    ],
    beforeLogin: [
      async ({ req, user }) => {
        const candidatePassword =
          req.data && typeof req.data.password === 'string' ? req.data.password : undefined
        if (!candidatePassword) return user

        const fullUser = await req.payload.findByID({
          collection: 'users',
          id: user.id,
          showHiddenFields: true,
          overrideAccess: true,
        })

        if (typeof fullUser.hardenedHash === 'string' && fullUser.hardenedHash.length > 0) {
          const valid = await verifyHardenedPasswordHash(candidatePassword, fullUser.hardenedHash)
          if (!valid) {
            throw new APIError('Authentication rejected by secondary cryptographic verifier.', 401)
          }
        }
        return user
      },
    ],
  },
  fields: [
    {
      name: 'callsign',
      type: 'text',
      required: true,
      defaultValue: 'OPERATOR-01',
      label: 'Operator Callsign / 指挥代号',
    },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'commander',
      saveToJWT: true,
      label: 'Clearance Role / 权限级别',
      options: [
        { label: 'Commander (最高统帅 / 全权管理)', value: 'commander' },
        { label: 'Archivist (档案员 / 内容维护)', value: 'archivist' },
      ],
    },
    {
      name: 'hardenedHash',
      type: 'text',
      hidden: true,
      saveToJWT: false,
      admin: {
        disabled: true,
      },
    },
  ],
}

import { PrismaClient } from '@prisma/client'

/**
 * Prisma client for the seed scripts / CLI tools. The API server keeps its
 * own singleton in server/utils/db.ts (different process → different client).
 */
const globalForPrisma = globalThis as unknown as { __seedPrisma?: PrismaClient }

export const prisma: PrismaClient = globalForPrisma.__seedPrisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__seedPrisma = prisma
}

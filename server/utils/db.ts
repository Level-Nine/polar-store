import { existsSync } from 'node:fs'
import path from 'node:path'
import { PrismaClient } from '@prisma/client'

/**
 * The workspace .env uses a schema-relative SQLite URL (`file:./dev.db`).
 * That works in dev — Prisma resolves it against `packages/database/prisma/` —
 * but the Nitro-bundled client in `.output/` resolves it against its own
 * directory, silently creating an empty database. Anchor relative file URLs
 * to the workspace `packages/database/prisma/` folder so dev and the built
 * server use the same database. Postgres/absolute URLs are left untouched.
 */
function resolveSqliteDatabaseUrl() {
  const url = process.env.DATABASE_URL || ''
  const match = url.match(/^file:(.+)$/)
  if (!match || path.isAbsolute(match[1])) return

  const rel = match[1]
  let dir = process.cwd()
  for (let i = 0; i < 6; i++) {
    for (const candidate of [path.join(dir, 'packages', 'database', 'prisma', rel), path.join(dir, rel)]) {
      if (existsSync(candidate)) {
        process.env.DATABASE_URL = `file:${candidate}`
        return
      }
    }
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  // Not found (fresh checkout, DB not pushed yet) — keep the original URL.
}

resolveSqliteDatabaseUrl()

const globalForPrisma = globalThis as unknown as { __prisma?: PrismaClient }

export const prisma: PrismaClient = globalForPrisma.__prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__prisma = prisma
}

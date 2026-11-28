/**
 * scripts/seed_roles.ts — idempotent upsert of the six default RBAC roles.
 *
 * Used standalone (`npm run seed:roles`) and imported by `seed_grocery.ts`.
 * Roles are BOOTSTRAP data (not fixtures): every environment needs them, so
 * this upsert is safe to run anywhere, anytime.
 */
import { pathToFileURL } from 'node:url'
import type { PrismaClient } from '@prisma/client'
import { DEFAULT_ROLES } from '../src/roles'

export async function seedRoles(prisma: PrismaClient): Promise<string[]> {
  const names: string[] = []
  for (const role of DEFAULT_ROLES) {
    const row = await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: { name: role.name, description: role.description }
    })
    names.push(row.name)
  }
  return names
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const { prisma } = await import('../src/db')
  const names = await seedRoles(prisma)
  console.log(`✓ roles ensured (${names.length}): ${names.join(', ')}`)
  await prisma.$disconnect()
}

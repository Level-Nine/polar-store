/**
 * scripts/seed_grocery.ts — idempotent seed of demo data (roles + fixtures).
 *
 * Used standalone (`npm run seed:grocery`) and imported by the test harness
 * (tests/global-setup.ts). Calls seedRoles() then inserts demo departments,
 * categories, brands, stores, products, articles and a demo user. Safe to
 * re-run: unique keys (slugs, email) are upserted.
 *
 * TEST DATA ONLY (dev/tests/demos) — never the main/production dataset.
 * Real data enters through live usage and the admin CSV import (task 5.11).
 */
import { pathToFileURL } from 'node:url'
import type { PrismaClient } from '@prisma/client'
import { seedRoles } from './seed_roles'
import {
  ARTICLES,
  BRANDS,
  CATEGORIES,
  DEMO_USER,
  DEPARTMENTS,
  PRODUCTS,
  STORES
} from './grocery_data'

export async function seedGrocery(prisma: PrismaClient): Promise<void> {
  // 1. Ensure RBAC roles exist (shared bootstrap)
  await seedRoles(prisma)

  // 2. Departments
  const departments = new Map<string, string>()
  for (const d of DEPARTMENTS) {
    const row = await prisma.department.upsert({
      where: { slug: d.slug },
      update: { name: d.name, position: d.position },
      create: { name: d.name, slug: d.slug, position: d.position }
    })
    departments.set(d.slug, row.id)
  }

  // 3. Categories (each ties to a department slug)
  const categories = new Map<string, string>()
  for (const c of CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, position: c.position, department_id: departments.get(c.department) ?? null },
      create: {
        name: c.name,
        slug: c.slug,
        position: c.position,
        department_id: departments.get(c.department) ?? null
      }
    })
    categories.set(c.slug, row.id)
  }

  // 4. Brands
  const brands = new Map<string, string>()
  for (const b of BRANDS) {
    const row = await prisma.brand.upsert({
      where: { slug: b.slug },
      update: { name: b.name },
      create: { name: b.name, slug: b.slug }
    })
    brands.set(b.slug, row.id)
  }

  // 5. Stores (vendor tenants)
  const stores = new Map<string, string>()
  for (const s of STORES) {
    const row = await prisma.store.upsert({
      where: { slug: s.slug },
      update: { name: s.name, description: s.description },
      create: {
        name: s.name,
        slug: s.slug,
        description: s.description,
        contact_email: s.contact_email,
        status: 'active'
      }
    })
    stores.set(s.slug, row.id)
  }

  // 6. Products (+ wholesale volume tiers)
  for (const p of PRODUCTS) {
    const row = await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        title: p.title,
        description: p.description,
        price: p.price,
        compare_at_price: p.compare_at_price ?? null,
        stock: p.stock,
        badges: p.badges ? JSON.stringify(p.badges) : null,
        is_wholesale: p.is_wholesale ?? false,
        min_order_qty: p.min_order_qty ?? 1
      },
      create: {
        title: p.title,
        slug: p.slug,
        description: p.description,
        status: 'active',
        price: p.price,
        compare_at_price: p.compare_at_price ?? null,
        stock: p.stock,
        badges: p.badges ? JSON.stringify(p.badges) : null,
        is_wholesale: p.is_wholesale ?? false,
        min_order_qty: p.min_order_qty ?? 1,
        department_id: departments.get(p.department) ?? null,
        category_id: categories.get(p.category) ?? null,
        brand_id: brands.get(p.brand) ?? null,
        store_id: stores.get(p.store) ?? null
      }
    })

    if (p.volumeTiers?.length) {
      // Idempotent: drop and recreate tiers for this product
      await prisma.volumeTier.deleteMany({ where: { product_id: row.id } })
      await prisma.volumeTier.createMany({
        data: p.volumeTiers.map(t => ({
          product_id: row.id,
          min_qty: t.min_qty,
          max_qty: t.max_qty ?? null,
          price: t.price
        }))
      })
    }
  }

  // 7. Articles (published immediately — fixtures are demo content)
  for (const a of ARTICLES) {
    await prisma.article.upsert({
      where: { slug: a.slug },
      update: { title: a.title, excerpt: a.excerpt, body: a.body },
      create: {
        title: a.title,
        slug: a.slug,
        excerpt: a.excerpt,
        body: a.body,
        status: 'published',
        category: a.category,
        tags: JSON.stringify(a.tags),
        featured: a.featured ?? false,
        published_at: new Date()
      }
    })
  }

  // 8. Demo user (customer role) — used by dev login and tests
  const existing = await prisma.user.findUnique({ where: { email: DEMO_USER.email } })
  let userId: string
  if (existing) {
    userId = existing.id
  } else {
    const { hashPassword } = await import('../../../server/utils/security')
    const created = await prisma.user.create({
      data: {
        email: DEMO_USER.email,
        name: DEMO_USER.name,
        password_hash: await hashPassword(DEMO_USER.password),
        email_verified_at: new Date()
      }
    })
    userId = created.id
  }
  const customerRole = await prisma.role.findUnique({ where: { name: 'customer' } })
  if (customerRole) {
    const link = await prisma.userRole.findUnique({
      where: { user_id_role_id: { user_id: userId, role_id: customerRole.id } }
    })
    if (!link) await prisma.userRole.create({ data: { user_id: userId, role_id: customerRole.id } })
  }
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href
if (isMain) {
  const { prisma } = await import('../src/db')
  await seedGrocery(prisma)
  console.log(`✓ grocery fixtures seeded (${PRODUCTS.length} products, ${ARTICLES.length} articles, ${DEMO_USER.email})`)
  await prisma.$disconnect()
}

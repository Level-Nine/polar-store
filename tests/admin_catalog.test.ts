/**
 * Admin product catalog acceptance: role-gated CRUD, variants/images,
 * duplicate SKU rejection, list/detail serialization and soft archive.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { client, type TestClient, uniq } from './helpers'

const api = (globalThis as any).testApi as { client: typeof client }

describe('admin product catalog (Admin 4)', () => {
  let admin: TestClient

  beforeAll(async () => {
    const { PrismaClient } = await import('@prisma/client')
    const prisma = new PrismaClient()
    const account = api.client()
    try {
      const { user, password } = await account.registerUser('catalog-admin')
      const role = await prisma.role.upsert({
        where: { name: 'admin' },
        update: {},
        create: { name: 'admin', description: 'Store administrator' }
      })
      await prisma.userRole.upsert({
        where: { user_id_role_id: { user_id: user.id, role_id: role.id } },
        update: {},
        create: { user_id: user.id, role_id: role.id }
      })
      const login = await account.post('/api/auth/admin/login', { email: user.email, password })
      if (!login.ok) throw new Error(`admin login failed: ${login.status} ${JSON.stringify(login.data)}`)
      admin = account
    } finally {
      await prisma.$disconnect()
    }
  })

  it('denies anonymous access to product administration', async () => {
    const response = await api.client().get('/api/admin/products')
    expect(response.status).toBe(401)
  })

  it('creates, lists, reads, updates and archives products with variants and images', async () => {
    const skuA = uniq('VAR-A')
    const skuB = uniq('VAR-B')
    const title = uniq('Variable product')
    const created = await admin.post('/api/admin/products', {
      title,
      product_type: 'variable',
      status: 'draft',
      price: 2500,
      stock: 12,
      variants: [
        { title: 'Small', sku: skuA, price: 2500, stock: 5, options: { size: 'S' } },
        { title: 'Large', sku: skuB, price: 3000, stock: 7, options: { size: 'L' } }
      ],
      images: [
        { url: 'https://example.test/catalog-front.jpg', alt: 'Front view', position: 0 },
        { url: 'https://example.test/catalog-side.jpg', alt: 'Side view', position: 1 }
      ]
    })
    expect(created.status).toBe(200)
    const productId = created.data.product.id
    expect(created.data.product.variants).toHaveLength(2)
    expect(created.data.product.images).toHaveLength(2)
    expect(created.data.product.variants.map((variant: any) => variant.sku)).toEqual([skuA, skuB])

    const list = await admin.get(`/api/admin/products?q=${encodeURIComponent(title)}`)
    expect(list.status).toBe(200)
    expect(list.data.items.some((product: any) => product.id === productId)).toBe(true)
    const row = list.data.items.find((product: any) => product.id === productId)
    expect(row.sku).toBe(skuA)

    const detail = await admin.get(`/api/admin/products/${productId}`)
    expect(detail.status).toBe(200)
    expect(detail.data.product.images.map((image: any) => image.position)).toEqual([0, 1])

    const updated = await admin.patch(`/api/admin/products/${productId}`, {
      title: `${title} Updated`,
      variants: [
        { title: 'Small', sku: skuA, price: 2600, stock: 4 },
        { title: 'Large', sku: skuB, price: 3100, stock: 8 }
      ]
    })
    expect(updated.status).toBe(200)
    expect(updated.data.product.title).toBe(`${title} Updated`)
    expect(updated.data.product.variants).toHaveLength(2)

    const archived = await admin.delete(`/api/admin/products/${productId}`)
    expect(archived.status).toBe(200)
    expect(archived.data.status).toBe('archived')
  })

  it('rejects a duplicate SKU without creating a second product', async () => {
    const sku = uniq('SHARED-SKU')
    const first = await admin.post('/api/admin/products', {
      title: uniq('SKU owner'),
      variants: [{ title: 'Default', sku, stock: 1 }]
    })
    expect(first.status).toBe(200)

    const duplicate = await admin.post('/api/admin/products', {
      title: uniq('SKU duplicate'),
      variants: [{ title: 'Default', sku, stock: 1 }]
    })
    expect(duplicate.status).toBe(409)
    await admin.delete(`/api/admin/products/${first.data.product.id}`)
  })
})

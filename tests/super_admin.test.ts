import { beforeAll, describe, expect, it } from 'vitest'
import { client, TestClient, uniq } from './helpers'
import { createRoleAccount, createSuperAdmin } from './super_admin_helpers'

const api = (globalThis as any).testApi as { client: typeof client }
const { PrismaClient } = await import('@prisma/client')

describe('super-admin access and tenant isolation', () => {
  let superAdmin: TestClient
  let superAccount: any
  let vendor: TestClient
  let vendorAccount: any
  let storeId: string
  let tenantId: string

  beforeAll(async () => {
    const prisma = new PrismaClient()
    try {
      superAccount = await createSuperAdmin()
      superAdmin = superAccount.client
      vendorAccount = await createRoleAccount('vendor', 'tenant-owner')
      const store = await prisma.store.create({
        data: { name: uniq('Tenant'), slug: uniq('tenant').toLowerCase(), owner_id: vendorAccount.user.id, status: 'active' }
      })
      storeId = store.id
      const tenant = await prisma.tenant.create({ data: { store_id: store.id, status: 'active' } })
      tenantId = tenant.id
      const login = await vendorAccount.client.post('/api/auth/login', {
        email: vendorAccount.user.email,
        password: vendorAccount.password
      })
      if (!login.ok) throw new Error(`vendor login failed: ${JSON.stringify(login.data)}`)
      vendor = vendorAccount.client
    } finally {
      await prisma.$disconnect()
    }
  })

  it('rejects anonymous and admin users, and requires the dedicated super-admin 2FA login', async () => {
    expect((await api.client().get('/api/super/stores')).status).toBe(401)

    const regularLogin = await api.client().post('/api/auth/login', {
      email: superAccount.user.email,
      password: superAccount.password
    })
    expect(regularLogin.status).toBe(403)

    const admin = await createRoleAccount('admin', 'plain-admin')
    const adminLogin = await admin.client.post('/api/auth/admin/login', { email: admin.user.email, password: admin.password })
    expect(adminLogin.data.requires_2fa_setup).toBe(true)
    const plainAdminCode = (await import('../server/utils/admin-security')).totpCode(adminLogin.data.secret)
    const completedAdminLogin = await admin.client.post('/api/auth/admin/login', {
      email: admin.user.email, password: admin.password, code: plainAdminCode
    })
    expect(completedAdminLogin.ok).toBe(true)
    expect((await admin.client.get('/api/super/stores')).status).toBe(403)
  })

  it('lists tenants and suspension revokes owner sessions and blocks later vendor logins', async () => {
    expect((await vendor.get('/api/auth/me')).status).toBe(200)
    const list = await superAdmin.get(`/api/super/stores?q=${encodeURIComponent('Tenant')}`)
    expect(list.status).toBe(200)
    expect(list.data.items.some((store: any) => store.id === storeId)).toBe(true)

    const suspended = await superAdmin.post(`/api/super/stores/${storeId}/status`, { status: 'suspended' })
    expect(suspended.status).toBe(200)
    expect(suspended.data.store.status).toBe('suspended')

    const prisma = new PrismaClient()
    try {
      expect((await prisma.tenant.findUnique({ where: { id: tenantId } }))?.status).toBe('suspended')
      expect(await prisma.refreshToken.count({ where: { user_id: vendorAccount.user.id, revoked_at: null } })).toBe(0)
    } finally {
      await prisma.$disconnect()
    }
    expect((await vendor.get('/api/auth/me')).status).toBe(401)
    const newSession = await api.client().post('/api/auth/login', {
      email: vendorAccount.user.email,
      password: vendorAccount.password
    })
    expect(newSession.status).toBe(401)
  })
})

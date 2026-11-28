import { beforeAll, describe, expect, it } from 'vitest'
import { client, TestClient, uniq } from './helpers'
import { createRoleAccount, createSuperAdmin } from './super_admin_helpers'

const api = (globalThis as any).testApi as { client: typeof client }
const { PrismaClient } = await import('@prisma/client')

describe('super-admin marketplace operations', () => {
  let superAdmin: TestClient
  let courierId: string
  let affiliateId: string

  beforeAll(async () => {
    superAdmin = (await createSuperAdmin()).client
    const courierAccount = await createRoleAccount('courier', 'platform-courier')
    const affiliateAccount = await createRoleAccount('affiliate', 'platform-affiliate')
    const prisma = new PrismaClient()
    try {
      const courier = await prisma.courierProfile.create({
        data: { user_id: courierAccount.user.id, company: uniq('Courier'), status: 'pending', service_areas: '["North"]' }
      })
      courierId = courier.id
      const affiliate = await prisma.affiliate.create({
        data: { user_id: affiliateAccount.user.id, status: 'pending', account_type: 'creator' }
      })
      affiliateId = affiliate.id
    } finally {
      await prisma.$disconnect()
    }
  })

  it('provides platform-wide courier and affiliate queues and audits status reviews', async () => {
    const queues = await superAdmin.get('/api/super/operations')
    expect(queues.status).toBe(200)
    expect(queues.data.couriers.some((row: any) => row.id === courierId)).toBe(true)
    expect(queues.data.affiliates.some((row: any) => row.id === affiliateId)).toBe(true)

    expect((await superAdmin.patch(`/api/super/couriers/${courierId}/status`, { status: 'approved' })).status).toBe(200)
    expect((await superAdmin.patch(`/api/super/affiliates/${affiliateId}/status`, { status: 'approved' })).status).toBe(200)
    expect((await superAdmin.patch(`/api/super/couriers/${courierId}/status`, { status: 'unknown' })).status).toBe(400)

    const audit = await superAdmin.get('/api/super/audit?action=super.courier.status')
    expect(audit.status).toBe(200)
    expect(audit.data.items.some((entry: any) => entry.entity_id === courierId)).toBe(true)
  })
})

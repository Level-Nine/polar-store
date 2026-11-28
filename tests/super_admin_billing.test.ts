import { beforeAll, describe, expect, it } from 'vitest'
import { client, TestClient, uniq } from './helpers'
import { createSuperAdmin } from './super_admin_helpers'

const api = (globalThis as any).testApi as { client: typeof client }
const { PrismaClient } = await import('@prisma/client')

describe('super-admin subscription plans and platform settings', () => {
  let superAdmin: TestClient
  beforeAll(async () => { superAdmin = (await createSuperAdmin()).client })

  it('creates plans, assigns them to tenants, computes MRR and audits sensitive changes', async () => {
    const slug = uniq('plan').toLowerCase()
    const price = 2400
    const created = await superAdmin.post('/api/super/plans', {
      name: 'Test Growth Plan',
      slug,
      price,
      currency: 'USD',
      interval: 'monthly',
      limits: { products: 200, staff: 10, storage_gb: 25, ai_credits: 4000 }
    })
    expect(created.status).toBe(200)
    const planId = created.data.plan.id

    const prisma = new PrismaClient()
    let storeId = ''
    try {
      const store = await prisma.store.create({ data: { name: uniq('Billing tenant'), slug: uniq('billing').toLowerCase(), status: 'active' } })
      storeId = store.id
    } finally {
      await prisma.$disconnect()
    }
    expect((await superAdmin.patch(`/api/super/stores/${storeId}/plan`, { plan_id: planId })).status).toBe(200)
    const plans = await superAdmin.get('/api/super/plans')
    expect(plans.data.items.find((plan: any) => plan.id === planId).tenant_count).toBe(1)

    const analytics = await superAdmin.get('/api/super/analytics?days=30')
    expect(analytics.status).toBe(200)
    expect(analytics.data.mrr).toBeGreaterThanOrEqual(price)

    const audit = await superAdmin.get('/api/super/audit?action=super.plan.create')
    expect(audit.status).toBe(200)
    expect(audit.data.items.some((entry: any) => entry.entity_id === planId)).toBe(true)
  })

  it('allows supported non-secret settings but rejects secret or arbitrary keys', async () => {
    const saved = await superAdmin.put('/api/super/settings', {
      values: { ai_enabled: false, default_currency: 'EUR', signups_enabled: true }
    })
    expect(saved.status).toBe(200)
    expect(saved.data.settings.ai_enabled).toBe('false')
    expect(saved.data.settings.default_currency).toBe('EUR')

    const rejected = await superAdmin.put('/api/super/settings', { values: { provider_api_key: 'must-not-be-stored' } })
    expect(rejected.status).toBe(400)
  })
})

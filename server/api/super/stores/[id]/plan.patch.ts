/** PATCH /api/super/stores/:id/plan — assign/remove a plan for a tenant. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const store = await prisma.store.findUnique({ where: { id } })
    if (!store) throw notFound('Store not found')

    const planId = body?.plan_id === null || body?.plan_id === '' ? null : String(body?.plan_id ?? '')
    if (planId) {
      const plan = await prisma.subscriptionPlan.findUnique({ where: { id: planId } })
      if (!plan || plan.status !== 'active') throw badRequest('Select an active subscription plan')
    }
    const existing = await prisma.tenant.findUnique({ where: { store_id: id } })
    const tenant = existing
      ? await prisma.tenant.update({ where: { store_id: id }, data: { plan_id: planId } })
      : await prisma.tenant.create({
          data: { store_id: id, plan_id: planId, status: store.status === 'active' ? 'active' : store.status }
        })
    await auditFromEvent(event, {
      action: 'super.tenant.plan.assign',
      entityType: 'tenant',
      entityId: tenant.id,
      before: { plan_id: existing?.plan_id ?? null },
      after: { plan_id: planId, store_id: id }
    })
    return { tenant }
  })
)

import { serializeStore } from '../../../../utils/serializers'

/**
 * PATCH /api/super/stores/:id/status — approve / suspend / activate a tenant (Super Admin 3).
 * Suspension hides the store and blocks its vendor logins (isolation test).
 */
export default defineEventHandler(async event =>
  requireRole('super_admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const status = String(body?.status ?? '')
    if (!['active', 'pending', 'trial', 'suspended', 'terminated'].includes(status)) {
      throw badRequest('status must be active|pending|trial|suspended|terminated')
    }

    const store = await prisma.store.findUnique({ where: { id } })
    if (!store) throw notFound('Store not found')

    const updated = await prisma.store.update({ where: { id }, data: { status } })
    const tenant = await prisma.tenant.findUnique({ where: { store_id: id } })
    if (tenant) await prisma.tenant.update({ where: { store_id: id }, data: { status } })

    // Suspending/terminating a store revokes all refresh sessions for its owner.
    if (['suspended', 'terminated'].includes(status) && store.owner_id) {
      await prisma.refreshToken.updateMany({
        where: { user_id: store.owner_id, revoked_at: null },
        data: { revoked_at: new Date() }
      })
    }

    await auditFromEvent(event, {
      action: 'super.store.status',
      entityType: 'store',
      entityId: id,
      before: { status: store.status, tenant_status: tenant?.status ?? null },
      after: { status, tenant_status: status }
    })
    return { store: serializeStore(updated) }
  })
)

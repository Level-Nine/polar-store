/** PATCH /api/super/couriers/:id/status — platform-level courier review. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const status = String(body?.status ?? '')
    if (!['pending', 'approved', 'rejected', 'inactive'].includes(status)) {
      throw badRequest('status must be pending, approved, rejected or inactive')
    }
    const current = await prisma.courierProfile.findUnique({ where: { id } })
    if (!current) throw notFound('Courier profile not found')
    const updated = await prisma.courierProfile.update({ where: { id }, data: { status } })
    await auditFromEvent(event, {
      action: 'super.courier.status',
      entityType: 'courier_profile',
      entityId: id,
      before: { status: current.status },
      after: { status }
    })
    return { courier: updated }
  })
)

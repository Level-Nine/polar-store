/** PATCH /api/super/affiliates/:id/status — platform-level affiliate review. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const status = String(body?.status ?? '')
    if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
      throw badRequest('status must be pending, approved, rejected or suspended')
    }
    const current = await prisma.affiliate.findUnique({ where: { id } })
    if (!current) throw notFound('Affiliate profile not found')
    const updated = await prisma.affiliate.update({ where: { id }, data: { status } })
    await auditFromEvent(event, {
      action: 'super.affiliate.status',
      entityType: 'affiliate',
      entityId: id,
      before: { status: current.status },
      after: { status }
    })
    return { affiliate: updated }
  })
)

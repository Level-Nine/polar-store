/**
 * PATCH /api/admin/affiliates/:id — approve/reject + set rate (Admin 20).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const aff = await prisma.affiliate.findUnique({ where: { id } })
    if (!aff) throw notFound('Affiliate not found')

    const data: any = {}
    if (body?.status && ['pending', 'approved', 'rejected', 'suspended'].includes(String(body.status))) {
      data.status = String(body.status)
    }
    if (body?.commission_rate != null) data.commission_rate = Number(body.commission_rate)
    if (body?.payout_method != null) data.payout_method = String(body.payout_method)

    const updated = await prisma.affiliate.update({ where: { id }, data })
    // Approving an application grants the affiliate role so portal access opens up.
    if (data.status === 'approved') await grantRole(updated.user_id, 'affiliate')
    await auditFromEvent(event, {
      action: 'admin.affiliate.update',
      entityType: 'affiliate',
      entityId: id,
      before: { status: aff.status },
      after: { status: updated.status }
    })
    return { affiliate: updated }
  })
)

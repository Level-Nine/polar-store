/**
 * PATCH /api/admin/wholesale/:id — approve/reject a wholesale buyer and set
 * credit limit / payment terms (Admin 11).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const profile = await prisma.wholesaleProfile.findUnique({ where: { id } })
    if (!profile) throw notFound('Wholesale profile not found')

    const data: any = {}
    if (body?.status && ['pending', 'approved', 'rejected', 'suspended'].includes(String(body.status))) {
      data.status = String(body.status)
    }
    if (body?.credit_limit != null) data.credit_limit = Math.max(0, Math.round(Number(body.credit_limit)))
    if (body?.terms !== undefined) data.terms = body.terms ? String(body.terms) : null

    const updated = await prisma.wholesaleProfile.update({ where: { id }, data })
    await auditFromEvent(event, {
      action: 'admin.wholesale.update',
      entityType: 'wholesale_profile',
      entityId: id,
      before: { status: profile.status, credit_limit: profile.credit_limit },
      after: { status: updated.status, credit_limit: updated.credit_limit }
    })
    return { buyer: updated }
  })
)

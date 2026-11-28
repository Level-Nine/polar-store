/**
 * PATCH /api/admin/customers/:id — update a customer (Admin 10).
 * Supports block/unblock (status), name/phone edits and notes.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) throw notFound('User not found')

    const data: any = {}
    if (body?.status && ['active', 'blocked', 'suspended'].includes(String(body.status))) {
      data.status = String(body.status)
    }
    if (body?.name != null) data.name = String(body.name)
    if (body?.phone != null) data.phone = String(body.phone)

    const updated = await prisma.user.update({ where: { id }, data })
    await auditFromEvent(event, {
      action: 'admin.customer.update',
      entityType: 'user',
      entityId: id,
      before: { status: user.status },
      after: { status: updated.status }
    })
    return { customer: serializeUser(updated) }
  })
)

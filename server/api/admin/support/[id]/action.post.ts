/**
 * POST /api/admin/support/:id/assign — assign a ticket + set status/priority
 * (Admin 24). POST /api/admin/support/:id/messages handled by reply below via
 * method switch: POST body { reply } appends an agent message.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const ticket = await prisma.supportTicket.findUnique({ where: { id } })
    if (!ticket) throw notFound('Ticket not found')
    const body = await readBody(event)

    if (body?.reply) {
      const msg = await prisma.ticketMessage.create({
        data: { ticket_id: id, sender_id: auth.userId, body: String(body.reply).slice(0, 5000) }
      })
      await prisma.supportTicket.update({ where: { id }, data: { updated_at: new Date() } })
      await auditFromEvent(event, { action: 'admin.support.reply', entityType: 'ticket', entityId: id })
      return { message: msg }
    }

    const data: any = {}
    if (body?.assigned_to !== undefined) data.assigned_to = body.assigned_to || null
    if (body?.status && ['open', 'in_progress', 'resolved', 'closed'].includes(String(body.status))) {
      data.status = String(body.status)
    }
    if (body?.priority && ['low', 'normal', 'high', 'urgent'].includes(String(body.priority))) {
      data.priority = String(body.priority)
    }
    const updated = await prisma.supportTicket.update({ where: { id }, data })
    await auditFromEvent(event, { action: 'admin.support.assign', entityType: 'ticket', entityId: id, after: data })
    return { ticket: updated }
  })
)

/** POST /api/support/tickets/:id/messages — reply to your own ticket. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')!
  const body = await readBody(event)
  const text = String(body?.message ?? body?.body ?? '').trim()
  if (!text) throw badRequest('message is required')

  const ticket = await prisma.supportTicket.findUnique({ where: { id } })
  if (!ticket || ticket.user_id !== auth.userId) throw notFound('Ticket not found')

  const msg = await prisma.ticketMessage.create({
    data: { ticket_id: id, sender_id: auth.userId, body: text.slice(0, 4000) }
  })
  await prisma.supportTicket.update({ where: { id }, data: { updated_at: new Date() } })
  return { message: { id: msg.id, body: msg.body, created_at: msg.created_at } }
})

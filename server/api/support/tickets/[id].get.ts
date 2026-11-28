/** GET /api/support/tickets/:id — own ticket with thread. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')!
  const ticket = await prisma.supportTicket.findUnique({
    where: { id },
    include: { messages: { orderBy: { created_at: 'asc' } } }
  })
  if (!ticket || ticket.user_id !== auth.userId) throw notFound('Ticket not found')
  return { ticket: serializeTicket(ticket) }
})

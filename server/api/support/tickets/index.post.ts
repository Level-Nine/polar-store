/** POST /api/support/tickets — open a ticket with an initial message. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const subject = String(body?.subject ?? '').trim()
  const message = String(body?.message ?? '').trim()
  if (!subject) throw badRequest('subject is required')
  if (!message) throw badRequest('message is required')

  const ticket = await prisma.supportTicket.create({
    data: {
      user_id: auth.userId,
      subject: subject.slice(0, 200),
      category: String(body?.category ?? 'general'),
      priority: String(body?.priority ?? 'normal'),
      messages: { create: { sender_id: auth.userId, body: message.slice(0, 4000) } }
    },
    include: { messages: true }
  })
  return { ticket: serializeTicket(ticket) }
})

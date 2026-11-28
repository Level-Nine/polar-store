/** GET /api/support/tickets — the caller's tickets. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const page = parsePage(getQuery(event))
  const where = { user_id: auth.userId }
  const [total, rows] = await Promise.all([
    prisma.supportTicket.count({ where }),
    prisma.supportTicket.findMany({
      where,
      orderBy: { updated_at: 'desc' },
      skip: page.skip,
      take: page.take,
      include: { messages: { orderBy: { created_at: 'asc' } } }
    })
  ])
  return pageEnvelope(rows.map(serializeTicket), total, page)
})

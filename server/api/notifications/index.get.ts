/** GET /api/notifications — requires a session (task 1.1). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const page = parsePage(getQuery(event))
  const where = { user_id: auth.userId }
  const [total, unread, rows] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { ...where, read_at: null } }),
    prisma.notification.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: page.skip,
      take: page.take
    })
  ])
  return { ...pageEnvelope(rows.map(serializeNotification), total, page), unread_count: unread }
})

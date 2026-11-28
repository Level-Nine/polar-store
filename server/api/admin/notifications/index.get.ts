/**
 * GET /api/admin/notifications — delivery log (Admin 27).
 * Query: user_id, type, page. Recent in-app notifications across all users.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.type) where.type = String(query.type)
    if (query.user_id) where.user_id = String(query.user_id)

    const [total, rows, sentToday] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { user: { select: { email: true } } }
      }),
      prisma.notification.count({ where: { created_at: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } })
    ])

    return {
      ...pageEnvelope(rows, total, page),
      sent_last_24h: sentToday
    }
  })
)

/**
 * GET /api/admin/subscriptions — recurring subscription list (Admin 29).
 * Query: status, page.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)

    const [total, rows, statusTotals] = await Promise.all([
      prisma.subscription.count({ where }),
      prisma.subscription.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          user: { select: { email: true, name: true } },
          product: { select: { id: true, title: true, price: true } }
        }
      }),
      prisma.subscription.groupBy({ by: ['status'], _count: { _all: true } })
    ])

    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all }))
    }
  })
)

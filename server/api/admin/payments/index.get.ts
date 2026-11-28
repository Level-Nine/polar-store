/**
 * GET /api/admin/payments — payment list/detail with filters (Admin 12).
 * Query: status, provider, order (number contains), page/perPage.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.provider) where.provider = String(query.provider)
    if (query.order) where.order = { number: { contains: String(query.order) } }

    const [total, rows] = await Promise.all([
      prisma.payment.count({ where }),
      prisma.payment.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { order: { select: { id: true, number: true, total: true, user: { select: { email: true } } } } }
      })
    ])

    const statusTotals = await prisma.payment.groupBy({ by: ['status'], _sum: { amount: true }, _count: { _all: true } })

    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all, amount: s._sum.amount ?? 0 }))
    }
  })
)

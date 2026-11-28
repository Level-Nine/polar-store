/**
 * GET /api/admin/reviews — moderation queue (Admin 19).
 * Query: status (pending|approved|rejected|flagged), product, page.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.product) where.product = { slug: { contains: String(query.product) } }

    const [total, rows] = await Promise.all([
      prisma.productReview.count({ where }),
      prisma.productReview.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          product: { select: { id: true, title: true, slug: true } },
          user: { select: { id: true, email: true, name: true } }
        }
      })
    ])

    const statusTotals = await prisma.productReview.groupBy({ by: ['status'], _count: { _all: true } })
    const ratingDist = await prisma.productReview.groupBy({ by: ['rating'], _count: { _all: true }, where: { status: 'approved' } })

    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all })),
      rating_distribution: ratingDist.map(r => ({ rating: r.rating, count: r._count._all })).sort((a, b) => a.rating - b.rating)
    }
  })
)

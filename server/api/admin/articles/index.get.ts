/**
 * GET /api/admin/articles — article list incl. drafts + moderation queue
 * (Admin 25 / Articles 8). Query: status, category, q, page.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.category) where.category = String(query.category)
    if (query.q) {
      where.OR = [
        { title: { contains: String(query.q) } },
        { slug: { contains: String(query.q) } }
      ]
    }

    const [total, rows] = await Promise.all([
      prisma.article.count({ where }),
      prisma.article.findMany({
        where,
        orderBy: { updated_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { author: { select: { id: true, email: true, name: true } } }
      })
    ])

    const statusTotals = await prisma.article.groupBy({ by: ['status'], _count: { _all: true } })
    const categories = await prisma.article.groupBy({ by: ['category'], _count: { _all: true } })

    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all })),
      categories: categories.map(c => ({ category: c.category, count: c._count._all }))
    }
  })
)

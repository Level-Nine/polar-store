/**
 * GET /api/admin/wholesale — wholesale buyer approval pipeline (Admin 11).
 * Query: status filter + search on business name.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.q) {
      where.OR = [
        { business_name: { contains: String(query.q) } },
        { user: { email: { contains: String(query.q) } } }
      ]
    }

    const [total, rows] = await Promise.all([
      prisma.wholesaleProfile.count({ where }),
      prisma.wholesaleProfile.findMany({
        where,
        orderBy: { updated_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { user: { select: { id: true, email: true, name: true } } }
      })
    ])

    const statusTotals = await prisma.wholesaleProfile.groupBy({ by: ['status'], _count: { _all: true } })
    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all }))
    }
  })
)

/**
 * GET /api/admin/quotes — wholesale quote request queue (Admin 9).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)

    const [total, rows] = await Promise.all([
      prisma.quoteRequest.count({ where }),
      prisma.quoteRequest.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { store: { select: { id: true, name: true } } }
      })
    ])
    return pageEnvelope(rows, total, page)
  })
)

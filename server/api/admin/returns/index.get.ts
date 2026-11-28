/**
 * GET /api/admin/returns — return request queue (Admin 15).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)

    const [total, rows] = await Promise.all([
      prisma.returnRequest.count({ where }),
      prisma.returnRequest.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { items: true, order: { select: { id: true, number: true, total: true } } }
      })
    ])
    return pageEnvelope(rows, total, page)
  })
)

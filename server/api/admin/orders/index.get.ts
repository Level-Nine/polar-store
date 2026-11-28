/**
 * GET /api/admin/orders — admin order list with filters (Admin 8).
 * Filters: status, payment_status, store, customer email, date range.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.payment_status) where.payment_status = String(query.payment_status)
    if (query.store) {
      const store = await prisma.store.findUnique({ where: { slug: String(query.store) } })
      where.store_id = store?.id ?? '__none__'
    }
    if (query.customer) {
      where.user = { email: { contains: String(query.customer) } }
    }
    if (query.from || query.to) {
      where.placed_at = {
        ...(query.from ? { gte: new Date(String(query.from)) } : {}),
        ...(query.to ? { lte: new Date(String(query.to)) } : {})
      }
    }

    const [total, rows] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { placed_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          items: true,
          user: { select: { id: true, email: true, name: true } },
          store: { select: { id: true, name: true, slug: true } },
          statusEvents: { orderBy: { created_at: 'desc' }, take: 1 }
        }
      })
    ])

    return pageEnvelope(
      rows.map(o => ({
        ...serializeOrder(o),
        customer: o.user ? { id: o.user.id, email: o.user.email, name: o.user.name } : null,
        store: o.store ? { id: o.store.id, name: o.store.name, slug: o.store.slug } : null
      })),
      total,
      page
    )
  })
)

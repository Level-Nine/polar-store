import { vendorStoreId } from '../../../utils/catalog'

/**
 * GET /api/vendor/orders — store-scoped order list (Vendor 8).
 * An order reaches a vendor when at least one item belongs to their store.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const storeId = await vendorStoreId(auth.userId)
    if (!storeId) throw notFound('No store found')

    const query = getQuery(event)
    const page = parsePage(query, 50)
    const where: any = { items: { some: { store_id: storeId } } }
    if (query.status) where.status = String(query.status)
    const [total, rows] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { placed_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { items: { where: { store_id: storeId } }, user: { select: { email: true, name: true } } }
      })
    ])
    return pageEnvelope(rows.map(serializeOrder), total, page)
  })
)

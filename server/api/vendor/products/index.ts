import { createProduct, updateProduct, vendorStoreId, assertProductInStore } from '../../../utils/catalog'

/**
 * GET/POST /api/vendor/products — list (own store only) / create (Vendor 5).
 * Isolation: every query is scoped to the caller's store (assertProductInStore).
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const storeId = await vendorStoreId(auth.userId)
    if (!storeId) throw notFound('No store found for your account')

    if (event.method === 'GET') {
      const query = getQuery(event)
      const page = parsePage(query, 100)
      const where: any = { store_id: storeId }
      if (query.status) where.status = String(query.status)
      const [total, rows] = await Promise.all([
        prisma.product.count({ where }),
        prisma.product.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip: page.skip,
          take: page.take,
          include: { images: { orderBy: { position: 'asc' }, take: 1 }, _count: { select: { variants: true } } }
        })
      ])
      return pageEnvelope(
        rows.map(p => ({ ...serializeProduct(p), variant_count: p._count.variants })),
        total,
        page
      )
    }

    const body = await readBody(event)
    const product = await createProduct({ ...(body ?? {}), store_id: storeId })
    await auditFromEvent(event, { action: 'vendor.product.create', entityType: 'product', entityId: product.id })
    return { product: serializeProduct(product, { detail: true }) }
  })
)

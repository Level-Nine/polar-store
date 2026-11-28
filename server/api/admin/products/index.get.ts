/**
 * GET /api/admin/products — admin product list (Admin 4).
 * Unlike the public catalog, this includes drafts/archived and supports a
 * `status` filter plus full-text `q` search across title/slug.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.store) {
      const store = await prisma.store.findUnique({ where: { slug: String(query.store) } })
      where.store_id = store?.id ?? '__none__'
    }
    if (query.q) {
      const search = String(query.q)
      where.OR = [
        { title: { contains: search } },
        { slug: { contains: search } },
        { variants: { some: { sku: { contains: search } } } }
      ]
    }

    const [total, rows] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          images: { orderBy: { position: 'asc' }, take: 1 },
          variants: { orderBy: { created_at: 'asc' }, take: 1, select: { sku: true } },
          brand: true,
          category: true,
          store: true,
          _count: { select: { variants: true } }
        }
      })
    ])

    return pageEnvelope(
      rows.map(p => ({
        ...serializeProduct(p),
        sku: p.variants[0]?.sku ?? null,
        category: p.category ? { id: p.category.id, name: p.category.name } : null,
        variant_count: p._count.variants
      })),
      total,
      page
    )
  })
)

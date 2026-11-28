const SORTS: Record<string, any> = {
  newest: { created_at: 'desc' },
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  popular: { rating_count: 'desc' },
  rating: { rating_avg: 'desc' }
}

export default defineEventHandler(async event => {
  const query = getQuery(event)
  const page = parsePage(query)
  const where: any = { status: 'active' }

  if (query.q) where.title = { contains: String(query.q) }
  if (query.department) {
    const dep = await prisma.department.findUnique({ where: { slug: String(query.department) } })
    where.department_id = dep?.id ?? '__none__'
  }
  if (query.category) {
    const cat = await prisma.category.findUnique({ where: { slug: String(query.category) } })
    where.category_id = cat?.id ?? '__none__'
  }
  if (query.brand) {
    const brand = await prisma.brand.findUnique({ where: { slug: String(query.brand) } })
    where.brand_id = brand?.id ?? '__none__'
  }
  if (query.store) {
    const store = await prisma.store.findUnique({ where: { slug: String(query.store) } })
    where.store_id = store?.id ?? '__none__'
  }
  const minPrice = Number(query.minPrice)
  const maxPrice = Number(query.maxPrice)
  if (!Number.isNaN(minPrice) && query.minPrice !== undefined) where.price = { ...(where.price ?? {}), gte: Math.round(minPrice) }
  if (!Number.isNaN(maxPrice) && query.maxPrice !== undefined) where.price = { ...(where.price ?? {}), lte: Math.round(maxPrice) }
  if (query.wholesale === 'true') where.is_wholesale = true

  const orderBy = SORTS[String(query.sort ?? 'newest')] ?? SORTS.newest
  const [total, rows] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip: page.skip,
      take: page.take,
      include: {
        images: { orderBy: { position: 'asc' }, take: 1 },
        brand: true,
        category: true,
        department: true,
        store: true
      }
    })
  ])

  return pageEnvelope(rows.map(p => serializeProduct(p)), total, page)
})

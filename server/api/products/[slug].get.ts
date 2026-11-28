export default defineEventHandler(async event => {
  const slug = getRouterParam(event, 'slug')
  const product = await prisma.product.findUnique({
    where: { slug: slug ?? '' },
    include: {
      images: { orderBy: { position: 'asc' } },
      variants: true,
      volumeTiers: { orderBy: { min_qty: 'asc' } },
      brand: true,
      category: true,
      department: true,
      store: true,
      _count: { select: { reviews: { where: { status: 'approved' } } } }
    }
  })
  if (!product || product.status !== 'active') throw notFound('Product not found')
  return { product: serializeProduct(product, { detail: true }) }
})

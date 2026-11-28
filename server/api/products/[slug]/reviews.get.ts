/**
 * GET /api/products/:slug/reviews — public list with OPTIONAL auth
 * (reads the session when present so anonymous callers can still hit it — task 1.1).
 */
export default defineEventHandler(async event => {
  const slug = getRouterParam(event, 'slug')
  const product = await prisma.product.findUnique({ where: { slug: slug ?? '' } })
  if (!product) throw notFound('Product not found')

  const page = parsePage(getQuery(event))
  const where = { product_id: product.id, status: 'approved' as const }
  const [total, rows] = await Promise.all([
    prisma.productReview.count({ where }),
    prisma.productReview.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: page.skip,
      take: page.take,
      include: { user: { select: { id: true, name: true, avatar_url: true } } }
    })
  ])

  // optional auth: expose the caller's own review when signed in
  const auth = getAuth(event)
  let mine = null
  if (auth) {
    const own = await prisma.productReview.findUnique({
      where: { product_id_user_id: { product_id: product.id, user_id: auth.userId } }
    })
    if (own) mine = serializeReview({ ...own, user: { id: auth.userId, name: auth.email } })
  }

  return {
    ...pageEnvelope(rows.map(serializeReview), total, page),
    mine,
    summary: { count: total }
  }
})

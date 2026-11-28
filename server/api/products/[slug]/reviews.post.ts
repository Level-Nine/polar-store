/** POST /api/products/:slug/reviews — create or update the caller's review. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const slug = getRouterParam(event, 'slug')
  const body = await readBody(event)

  const product = await prisma.product.findUnique({ where: { slug: slug ?? '' } })
  if (!product) throw notFound('Product not found')

  const rating = Math.round(Number(body?.rating ?? 0))
  if (rating < 1 || rating > 5) throw badRequest('Rating must be between 1 and 5')

  const data = {
    rating,
    title: body?.title ? String(body.title).slice(0, 160) : null,
    body: body?.body ? String(body.body).slice(0, 4000) : null
  }

  const existing = await prisma.productReview.findUnique({
    where: { product_id_user_id: { product_id: product.id, user_id: auth.userId } }
  })
  const review = existing
    ? await prisma.productReview.update({ where: { id: existing.id }, data })
    : await prisma.productReview.create({
        data: { ...data, product_id: product.id, user_id: auth.userId }
      })

  // keep product rating aggregate fresh
  const agg = await prisma.productReview.aggregate({
    where: { product_id: product.id, status: 'approved' },
    _avg: { rating: true },
    _count: true
  })
  await prisma.product.update({
    where: { id: product.id },
    data: { rating_avg: agg._avg.rating ?? 0, rating_count: agg._count }
  })

  return { review: serializeReview(review) }
})

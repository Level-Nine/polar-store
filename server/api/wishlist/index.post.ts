/** POST /api/wishlist — add a product to the wishlist (idempotent). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const productId = String(body?.productId ?? body?.product_id ?? '')
  if (!productId) throw badRequest('productId is required')
  const product = await prisma.product.findUnique({ where: { id: productId } })
  if (!product) throw notFound('Product not found')

  const existing = await prisma.wishlistItem.findUnique({
    where: { user_id_product_id: { user_id: auth.userId, product_id: productId } }
  })
  if (!existing) {
    await prisma.wishlistItem.create({ data: { user_id: auth.userId, product_id: productId } })
  }
  const count = await prisma.wishlistItem.count({ where: { user_id: auth.userId } })
  return { ok: true, count }
})

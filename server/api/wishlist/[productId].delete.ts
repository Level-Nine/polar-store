/** DELETE /api/wishlist/:productId */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const productId = getRouterParam(event, 'productId')!
  await prisma.wishlistItem.deleteMany({ where: { user_id: auth.userId, product_id: productId } })
  const count = await prisma.wishlistItem.count({ where: { user_id: auth.userId } })
  return { ok: true, count }
})

/** GET /api/wishlist — the caller's saved products. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const items = await prisma.wishlistItem.findMany({
    where: { user_id: auth.userId },
    orderBy: { created_at: 'desc' },
    include: {
      product: {
        include: { images: { orderBy: { position: 'asc' }, take: 1 }, brand: true, category: true, store: true }
      }
    }
  })
  return { items: items.map(i => ({ id: i.id, created_at: i.created_at, product: serializeProduct(i.product) })) }
})

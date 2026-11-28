/** POST /api/cart/coupon — apply a coupon code (or clear with { code: null }). */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const cart = await getOrCreateCart(event)

  if (!body?.code) {
    await prisma.cart.update({ where: { id: cart.id }, data: { coupon_code: null } })
    return getCartPayload(event)
  }

  const code = String(body.code).trim()
  const coupon = await prisma.coupon.findUnique({ where: { code } })
  const subtotal = cart.items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0)
  // Enforce per-user limits at attach time too (orders carry coupon_code).
  const userUsage = coupon?.per_user_limit != null && cart.user_id
    ? await prisma.order.count({ where: { user_id: cart.user_id, coupon_code: coupon.code, status: { not: 'cancelled' } } })
    : 0
  const result = applyCoupon(subtotal, coupon, new Date(), userUsage)
  if (!result.ok || !coupon) {
    throw badRequest(`Coupon rejected: ${result.reason ?? 'invalid'}`)
  }
  await prisma.cart.update({ where: { id: cart.id }, data: { coupon_code: coupon.code } })
  return getCartPayload(event)
})

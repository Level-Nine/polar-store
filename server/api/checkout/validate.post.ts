/** POST /api/checkout/validate — dry-run the cart before placing an order. */
export default defineEventHandler(async event => {
  const cart = await getCartPayload(event)
  const issues: string[] = []
  if (cart.items.length === 0) issues.push('cart_empty')
  for (const item of cart.items) {
    if (item.product.stock < item.quantity) issues.push(`out_of_stock:${item.product.slug}`)
  }
  return {
    ok: issues.length === 0,
    issues,
    items: cart.items,
    totals: cart.totals,
    coupon_code: cart.coupon_code
  }
})

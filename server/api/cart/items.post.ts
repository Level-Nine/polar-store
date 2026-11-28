/** POST /api/cart/items — add a product to the cart. */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const productId = String(body?.productId ?? body?.product_id ?? '')
  if (!productId) throw badRequest('productId is required')
  return addCartItem(event, {
    productId,
    variantId: body?.variantId ?? body?.variant_id ?? null,
    quantity: Number(body?.quantity ?? 1)
  })
})

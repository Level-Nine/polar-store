/** PATCH /api/cart/items/:id — update quantity (0 removes). */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const id = getRouterParam(event, 'id')!
  const quantity = Math.floor(Number(body?.quantity ?? 1))
  if (Number.isNaN(quantity)) throw badRequest('quantity must be a number')
  return updateCartItem(event, id, quantity)
})

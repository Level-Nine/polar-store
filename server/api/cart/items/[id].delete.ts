/** DELETE /api/cart/items/:id */
export default defineEventHandler(async event => {
  const id = getRouterParam(event, 'id')!
  return removeCartItem(event, id)
})

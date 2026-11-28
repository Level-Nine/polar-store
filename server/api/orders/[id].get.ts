/** GET /api/orders/:id — order detail (owner only). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')!
  const order = await getOrderForUser(id, auth.userId)
  return { order: serializeOrder(order) }
})

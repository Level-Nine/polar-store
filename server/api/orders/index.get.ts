/** GET /api/orders — the caller's orders, newest first. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const page = parsePage(getQuery(event))
  const { total, orders } = await listUserOrders(auth.userId, page)
  return pageEnvelope(orders, total, page)
})

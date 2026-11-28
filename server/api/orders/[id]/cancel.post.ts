/** POST /api/orders/:id/cancel — cancel the caller's own order. */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')!
  const existing = await getOrderForUser(id, auth.userId)
  const updated = await cancelOrder(existing.id, auth.userId, 'Cancelled by customer')
  await auditFromEvent(event, {
    action: 'order.cancel',
    entityType: 'Order',
    entityId: existing.id,
    before: { status: existing.status },
    after: { status: 'cancelled' }
  })
  return { order: serializeOrder({ ...updated, statusEvents: updated.statusEvents }) }
})

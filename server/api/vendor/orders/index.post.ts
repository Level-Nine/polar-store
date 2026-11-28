import { canTransition, appendStatusEvent } from '../../../utils/order'
import { vendorStoreId } from '../../../utils/catalog'

/**
 * POST /api/vendor/orders — transition an order containing this vendor's items (Vendor 8).
 * Isolation: 404 when the order has no item in the caller's store.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const storeId = await vendorStoreId(auth.userId)
    if (!storeId) throw notFound('No store found')

    const body = await readBody(event)
    const orderId = String(body?.order_id ?? '')
    const to = String(body?.status ?? '')
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } })
    if (!order || !order.items.some(i => i.store_id === storeId)) throw notFound('Order not found')
    if (!canTransition(order.status, to)) throw badRequest(`Cannot transition from "${order.status}" to "${to}"`)

    await prisma.order.update({ where: { id: orderId }, data: { status: to, updated_at: new Date() } })
    await appendStatusEvent(orderId, to, body?.note ?? `Set to ${to} by vendor`, auth.userId)
    await auditFromEvent(event, { action: 'vendor.order.status', entityType: 'order', entityId: orderId, after: { status: to } })
    if (order.user_id) {
      await notify({
        userId: order.user_id,
        type: 'order_update',
        title: `Order ${order.number} ${to}`,
        data: { order_id: orderId, status: to }
      })
    }
    const fresh = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true, statusEvents: { orderBy: { created_at: 'asc' } } } })
    return { order: serializeOrder(fresh) }
  })
)

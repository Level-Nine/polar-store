import { canTransition, appendStatusEvent } from '../../../../utils/order'

/**
 * POST /api/admin/orders/:id/status — transition an order status (Admin 8).
 * Validates against ORDER_TRANSITIONS; appends an OrderStatusEvent + audit log
 * and notifies the customer (acceptance: invalid transition rejected).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const to = String(body?.status ?? '').trim()
    const note = body?.note ? String(body.note).slice(0, 500) : null

    const order = await prisma.order.findUnique({ where: { id }, include: { user: true } })
    if (!order) throw notFound('Order not found')
    if (!canTransition(order.status, to)) {
      throw badRequest(`Cannot transition order from "${order.status}" to "${to}"`)
    }

    const updated = await prisma.order.update({
      where: { id },
      data: { status: to, updated_at: new Date() },
      include: { items: true, statusEvents: { orderBy: { created_at: 'asc' } } }
    })
    await appendStatusEvent(id, to, note ?? `Set to ${to} by admin`, auth.userId)
    await auditFromEvent(event, {
      action: 'admin.order.status',
      entityType: 'order',
      entityId: id,
      before: { status: order.status },
      after: { status: to, note }
    })
    if (order.user_id) {
      await notify({
        userId: order.user_id,
        type: 'order_update',
        title: `Order ${order.number} ${to}`,
        body: note ?? undefined,
        data: { order_id: id, number: order.number, status: to }
      })
    }

    return { order: serializeOrder(updated) }
  })
)

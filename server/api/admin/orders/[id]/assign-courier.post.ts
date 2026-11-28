import { generateOrderNumber } from '../../../../utils/order'

/**
 * POST /api/admin/orders/:id/assign-courier — create a delivery assignment (Admin 13).
 * Offers the order to an approved courier with a generated POD confirmation
 * code (COD amount taken from the order total when fulfillment is COD).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const courierUserId = String(body?.courier_id ?? '')
    const fee = Math.max(0, Math.round(body?.fee ?? 0))

    const order = await prisma.order.findUnique({ where: { id } })
    if (!order) throw notFound('Order not found')

    const courier = await prisma.courierProfile.findUnique({ where: { user_id: courierUserId } })
    if (!courier) throw notFound('Courier not found')
    if (courier.status !== 'approved') throw badRequest('Courier is not approved')

    const existing = await prisma.deliveryAssignment.findFirst({
      where: { order_id: id, status: { in: ['offered', 'accepted', 'picked_up', 'in_transit'] } }
    })
    if (existing) throw conflict('Order already has an active assignment')

    const podCode = Math.floor(100000 + Math.random() * 900000).toString()
    const assignment = await prisma.deliveryAssignment.create({
      data: {
        order_id: id,
        courier_id: courier.id,
        status: 'offered',
        fee,
        cod_amount: order.fulfillment === 'cod' ? order.total : 0,
        pod_code: podCode
      }
    })
    await prisma.deliveryEvent.create({ data: { assignment_id: assignment.id, type: 'offered', note: 'Assigned by admin' } })
    await notify({
      userId: courierUserId,
      type: 'delivery_offer',
      title: `New delivery offer for order ${order.number}`,
      body: 'Open the courier portal to accept or decline.',
      data: { assignment_id: assignment.id, order_id: id }
    })
    await auditFromEvent(event, { action: 'admin.order.assign_courier', entityType: 'order', entityId: id, after: { courier_id: courier.id, fee } })

    // POD code is returned to the admin (who shares it with the customer).
    return { assignment, pod_code: podCode }
  })
)

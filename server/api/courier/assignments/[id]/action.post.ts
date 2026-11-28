import { requireCourierId, canAssignmentTransition } from '../../../../utils/courier'
import { appendStatusEvent } from '../../../../utils/order'

/**
 * POST /api/courier/assignments/:id/action — accept / decline / progress / deliver (Courier 5, 8).
 * body.action ∈ accept | decline | pick_up | in_transit | deliver | fail.
 * Delivering requires the confirmation code (acceptance: "delivery without
 * confirmation code cannot complete") and writes a DeliveryEvent + COD record.
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const courierId = await requireCourierId(auth.userId)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const action = String(body?.action ?? '')

    const assignment = await prisma.deliveryAssignment.findUnique({ where: { id }, include: { order: true } })
    if (!assignment || assignment.courier_id !== courierId) throw notFound('Assignment not found')

    const target: Record<string, string> = {
      accept: 'accepted',
      decline: 'declined',
      pick_up: 'picked_up',
      in_transit: 'in_transit',
      deliver: 'delivered',
      fail: 'failed'
    }
    const to = target[action]
    if (!to) throw badRequest('action must be accept|decline|pick_up|in_transit|deliver|fail')
    if (!canAssignmentTransition(assignment.status, to)) {
      throw badRequest(`Cannot transition assignment from "${assignment.status}" to "${to}"`)
    }

    // Proof-of-delivery gate.
    if (to === 'delivered') {
      const code = body?.pod_code ? String(body.pod_code).trim() : ''
      if (!code || code !== assignment.pod_code) throw badRequest('Valid POD confirmation code required to complete delivery')
    }

    const now = new Date()
    const data: any = { status: to, updated_at: now }
    if (to === 'accepted') data.accepted_at = now
    if (to === 'delivered') data.delivered_at = now
    if (to === 'failed' && body?.reason) data.reason = String(body.reason)

    const updated = await prisma.deliveryAssignment.update({ where: { id }, data })

    await prisma.deliveryEvent.create({
      data: { assignment_id: id, type: to, note: body?.note ? String(body.note) : null, lat: body?.lat ?? null, lng: body?.lng ?? null }
    })

    // On delivery: settle COD (if any) + record the courier earning + advance the order.
    if (to === 'delivered') {
      if (assignment.cod_amount > 0) {
        await prisma.codTransaction.upsert({
          where: { assignment_id: id },
          update: { status: 'collected', amount: assignment.cod_amount },
          create: { assignment_id: id, amount: assignment.cod_amount, status: 'collected' }
        })
      }
      await prisma.courierEarning.create({
        data: { courier_id: courierId, base: assignment.fee, total: assignment.fee, status: 'pending', note: `Delivery ${assignment.order.number}` }
      })
      if (assignment.order.status !== 'delivered') {
        await prisma.order.update({ where: { id: assignment.order_id }, data: { status: 'delivered' } })
        await appendStatusEvent(assignment.order_id, 'delivered', 'Delivered by courier', auth.userId)
      }
      if (assignment.order.user_id) {
        await notify({
          userId: assignment.order.user_id,
          type: 'order_update',
          title: `Order ${assignment.order.number} delivered`,
          data: { order_id: assignment.order_id, status: 'delivered' }
        })
      }
    }

    return { assignment: updated }
  })
)

import { requireCourierId } from '../../../utils/courier'

/**
 * GET /api/courier/assignments — the courier's assignment queue + active jobs (Courier 5).
 * `status=offered` returns pending offers; otherwise active + recent deliveries.
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const courierId = await requireCourierId(auth.userId)
    const query = getQuery(event)
    const where: any = { courier_id: courierId }
    if (query.status) where.status = String(query.status)
    else where.status = { in: ['offered', 'accepted', 'picked_up', 'in_transit'] }

    const rows = await prisma.deliveryAssignment.findMany({
      where,
      orderBy: { offered_at: 'desc' },
      take: 100,
      include: {
        order: { select: { id: true, number: true, total: true, fulfillment: true, shipping_address: true } }
      }
    })
    return {
      assignments: rows.map(a => ({
        id: a.id,
        status: a.status,
        fee: a.fee,
        cod_amount: a.cod_amount,
        offered_at: a.offered_at,
        order: a.order
      }))
    }
  })
)

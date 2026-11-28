import { requireCourierId } from '../../../utils/courier'

/**
 * GET /api/courier/earnings — courier earnings ledger (Courier 13).
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const courierId = await requireCourierId(auth.userId)
    const [total, pending, rows] = await Promise.all([
      prisma.courierEarning.aggregate({ _sum: { total: true }, where: { courier_id: courierId } }),
      prisma.courierEarning.aggregate({ _sum: { total: true }, where: { courier_id: courierId, status: 'pending' } }),
      prisma.courierEarning.findMany({ where: { courier_id: courierId }, orderBy: { created_at: 'desc' }, take: 100 })
    ])
    return {
      earned_total: total._sum.total ?? 0,
      pending_total: pending._sum.total ?? 0,
      earnings: rows
    }
  })
)

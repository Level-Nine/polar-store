import { getCourierProfile } from '../../utils/courier'

/**
 * GET /api/courier/dashboard — courier aggregates (Courier 4).
 * Today's active assignments + today's/week's earnings + availability toggle.
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const profile = await getCourierProfile(auth.userId)
    if (!profile) throw notFound('No courier profile')

    const startOfDay = new Date()
    startOfDay.setHours(0, 0, 0, 0)
    const startOfWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

    const [active, todayEarnings, weekEarnings, deliveredCount] = await Promise.all([
      prisma.deliveryAssignment.count({ where: { courier_id: profile.id, status: { in: ['accepted', 'picked_up', 'in_transit'] } } }),
      prisma.courierEarning.aggregate({ _sum: { total: true }, where: { courier_id: profile.id, created_at: { gte: startOfDay } } }),
      prisma.courierEarning.aggregate({ _sum: { total: true }, where: { courier_id: profile.id, created_at: { gte: startOfWeek } } }),
      prisma.deliveryAssignment.count({ where: { courier_id: profile.id, status: 'delivered' } })
    ])

    return {
      online: profile.online,
      status: profile.status,
      rating_avg: profile.rating_avg,
      rating_count: profile.rating_count,
      active_deliveries: active,
      delivered_total: deliveredCount,
      earnings_today: todayEarnings._sum.total ?? 0,
      earnings_week: weekEarnings._sum.total ?? 0
    }
  })
)

import { requireCourierId } from '../../../utils/courier'

/**
 * GET /api/courier/shifts — list the courier's shifts (Courier 3).
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const courierId = await requireCourierId(auth.userId)
    const query = getQuery(event)
    const where: any = { courier_id: courierId }
    if (query.day) where.day = String(query.day)
    const shifts = await prisma.courierShift.findMany({
      where,
      orderBy: [{ day: 'asc' }, { start_time: 'asc' }],
      take: 100
    })
    return { shifts }
  })
)

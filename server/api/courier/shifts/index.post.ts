import { requireCourierId } from '../../../utils/courier'

/**
 * POST /api/courier/shifts — create a shift (Courier 3).
 * Overlapping shifts on the same day are rejected (acceptance criterion).
 */
export default defineEventHandler(async event =>
  requireRole('courier')(event, async () => {
    const auth = requireUser(event)
    const courierId = await requireCourierId(auth.userId)
    const body = await readBody(event)
    const day = String(body?.day ?? '')
    const start = String(body?.start_time ?? '')
    const end = String(body?.end_time ?? '')
    if (!day || !start || !end) throw badRequest('day, start_time and end_time are required')

    const overlap = await prisma.courierShift.findFirst({
      where: {
        courier_id: courierId,
        day,
        status: { notIn: ['cancelled'] },
        start_time: { lt: end },
        end_time: { gt: start }
      }
    })
    if (overlap) throw badRequest('Shift overlaps an existing shift')

    const shift = await prisma.courierShift.create({
      data: { courier_id: courierId, day, start_time: start, end_time: end, zone: body?.zone ?? null }
    })
    return { shift }
  })
)

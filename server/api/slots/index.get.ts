/** GET /api/slots — open delivery slots from today onward. */
export default defineEventHandler(async () => {
  const today = new Date().toISOString().slice(0, 10)
  const slots = await prisma.deliverySlot.findMany({
    where: { status: 'open', day: { gte: today } },
    orderBy: [{ day: 'asc' }, { start_time: 'asc' }],
    take: 50
  })
  return {
    slots: slots.map(s => ({
      id: s.id,
      day: s.day,
      start_time: s.start_time,
      end_time: s.end_time,
      remaining: Math.max(0, s.capacity - s.reserved)
    }))
  }
})

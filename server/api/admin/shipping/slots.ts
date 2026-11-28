/**
 * POST/PATCH/DELETE /api/admin/shipping/slots — delivery slot CRUD (Admin 13).
 * GET lives publicly at /api/slots. PATCH adjusts capacity/status; DELETE
 * removes an unreserved slot.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const method = event.method

    if (method === 'POST') {
      const body = await readBody(event)
      const day = String(body?.day ?? '').trim()
      const start_time = String(body?.start_time ?? '').trim()
      if (!day || !start_time) throw badRequest('day and start_time are required')
      const slot = await prisma.deliverySlot.upsert({
        where: { day_start_time: { day, start_time } },
        update: {
          end_time: String(body?.end_time ?? slot_end(start_time)),
          capacity: Math.max(1, Math.round(Number(body?.capacity ?? 10)))
        },
        create: {
          day,
          start_time,
          end_time: String(body?.end_time ?? slot_end(start_time)),
          capacity: Math.max(1, Math.round(Number(body?.capacity ?? 10)))
        }
      })
      await auditFromEvent(event, { action: 'admin.delivery_slot.upsert', entityType: 'delivery_slot', entityId: slot.id })
      return { slot }
    }

    const { id } = event.context.params as { id?: string } || {}
    const slotId = id ?? String(getQuery(event).id ?? '')
    if (!slotId) throw badRequest('id is required')
    const slot = await prisma.deliverySlot.findUnique({ where: { id: slotId } })
    if (!slot) throw notFound('Slot not found')

    if (method === 'DELETE') {
      if (slot.reserved > 0) throw conflict('Cannot delete a slot with reservations')
      await prisma.deliverySlot.delete({ where: { id: slotId } })
      await auditFromEvent(event, { action: 'admin.delivery_slot.delete', entityType: 'delivery_slot', entityId: slotId })
      return { ok: true }
    }

    const body = await readBody(event)
    const updated = await prisma.deliverySlot.update({
      where: { id: slotId },
      data: {
        ...(body?.capacity != null ? { capacity: Math.max(slot.reserved, Math.round(Number(body.capacity))) } : {}),
        ...(body?.status ? { status: String(body.status) } : {})
      }
    })
    await auditFromEvent(event, { action: 'admin.delivery_slot.update', entityType: 'delivery_slot', entityId: slotId })
    return { slot: updated, actor: auth.userId }
  })
)

function slot_end(start: string) {
  const [h = '0', m = '0'] = start.split(':')
  return `${String((Number(h) + 1) % 24).padStart(2, '0')}:${m.padStart(2, '0')}`
}

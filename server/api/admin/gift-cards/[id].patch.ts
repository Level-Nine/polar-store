/**
 * PATCH /api/admin/gift-cards/:id — activate / disable a gift card (Admin 18).
 * Accept: "disabled code rejected at checkout" (checkout checks status).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const card = await prisma.giftCard.findUnique({ where: { id } })
    if (!card) throw notFound('Gift card not found')

    const status = String(body?.status ?? '')
    if (!['active', 'disabled'].includes(status)) throw badRequest('status must be active|disabled')

    const updated = await prisma.giftCard.update({ where: { id }, data: { status } })
    await auditFromEvent(event, {
      action: 'admin.giftcard.status',
      entityType: 'gift_card',
      entityId: id,
      before: { status: card.status },
      after: { status: updated.status }
    })
    return { card: updated }
  })
)

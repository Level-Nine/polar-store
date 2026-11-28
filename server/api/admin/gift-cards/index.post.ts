/**
 * POST /api/admin/gift-cards — bulk generate gift card codes (Admin 18).
 * Body: { count (1–100), value (minor units), expires_at? }.
 * Accept: "bulk generate 5 codes".
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const count = Math.min(100, Math.max(1, Math.round(Number(body?.count ?? 1))))
    const value = Math.max(1, Math.round(Number(body?.value ?? 0)))
    if (!value) throw badRequest('value must be a positive amount (minor units)')

    const created = []
    const seen = new Set<string>()
    while (created.length < count) {
      const code = `SF-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
      if (seen.has(code)) continue
      seen.add(code)
      const card = await prisma.giftCard.create({
        data: {
          code,
          initial_value: value,
          balance: value,
          expires_at: body?.expires_at ? new Date(body.expires_at) : null
        }
      })
      created.push(card)
    }

    await auditFromEvent(event, {
      action: 'admin.giftcard.bulk_create',
      entityType: 'gift_card',
      after: { count: created.length, value }
    })
    return { cards: created, count: created.length }
  })
)

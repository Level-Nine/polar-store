/**
 * POST /api/admin/coupons — create a coupon (Admin 16).
 * kinds: percent | fixed | free_shipping.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const code = String(body?.code ?? '').trim().toUpperCase()
    const kind = String(body?.kind ?? 'percent')
    if (!code) throw badRequest('Coupon code is required')
    if (!['percent', 'fixed', 'free_shipping'].includes(kind)) throw badRequest('Invalid coupon kind')

    const existing = await prisma.coupon.findUnique({ where: { code } })
    if (existing) throw conflict(`Coupon "${code}" already exists`)

    const coupon = await prisma.coupon.create({
      data: {
        code,
        kind,
        value: Math.max(0, Math.round(body?.value ?? 0)),
        min_subtotal: body?.min_subtotal != null ? Math.round(body.min_subtotal) : null,
        usage_limit: body?.usage_limit != null ? Math.round(body.usage_limit) : null,
        per_user_limit: body?.per_user_limit != null ? Math.round(body.per_user_limit) : null,
        status: body?.status ?? 'active',
        starts_at: body?.starts_at ? new Date(body.starts_at) : null,
        ends_at: body?.ends_at ? new Date(body.ends_at) : null,
        store_id: body?.store_id ?? null
      }
    })
    await auditFromEvent(event, { action: 'admin.coupon.create', entityType: 'coupon', entityId: coupon.id, after: coupon })
    return { coupon }
  })
)

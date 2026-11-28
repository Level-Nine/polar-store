/**
 * PATCH /api/admin/coupons/:id — update a coupon (Admin 16).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const coupon = await prisma.coupon.findUnique({ where: { id } })
    if (!coupon) throw notFound('Coupon not found')

    const data: any = {}
    if (body?.status) data.status = String(body.status)
    if (body?.value != null) data.value = Math.max(0, Math.round(body.value))
    if (body?.min_subtotal !== undefined) data.min_subtotal = body.min_subtotal == null ? null : Math.round(body.min_subtotal)
    if (body?.usage_limit !== undefined) data.usage_limit = body.usage_limit == null ? null : Math.round(body.usage_limit)
    if (body?.per_user_limit !== undefined) data.per_user_limit = body.per_user_limit == null ? null : Math.round(body.per_user_limit)
    if (body?.starts_at !== undefined) data.starts_at = body.starts_at ? new Date(body.starts_at) : null
    if (body?.ends_at !== undefined) data.ends_at = body.ends_at ? new Date(body.ends_at) : null

    const updated = await prisma.coupon.update({ where: { id }, data })
    await auditFromEvent(event, { action: 'admin.coupon.update', entityType: 'coupon', entityId: id, before: coupon, after: updated })
    return { coupon: updated }
  })
)

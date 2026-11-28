/**
 * GET /api/admin/coupons — list all coupons (Admin 16).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)

    const [total, rows] = await Promise.all([
      prisma.coupon.count({ where }),
      prisma.coupon.findMany({ where, orderBy: { created_at: 'desc' }, skip: page.skip, take: page.take })
    ])
    return pageEnvelope(rows, total, page)
  })
)

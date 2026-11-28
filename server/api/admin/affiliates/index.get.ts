import { serializeUser } from '../../../utils/serializers'

/**
 * GET /api/admin/affiliates — affiliate registry with filters (Admin 20).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)

    const [total, rows] = await Promise.all([
      prisma.affiliate.count({ where }),
      prisma.affiliate.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { user: { include: { userRoles: { include: { role: true } } } }, _count: { select: { links: true, commissions: true } } }
      })
    ])

    return pageEnvelope(
      rows.map(a => ({
        id: a.id,
        status: a.status,
        account_type: a.account_type,
        commission_rate: a.commission_rate,
        payout_method: a.payout_method,
        created_at: a.created_at,
        user: serializeUser(a.user),
        link_count: a._count.links,
        commission_count: a._count.commissions
      })),
      total,
      page
    )
  })
)

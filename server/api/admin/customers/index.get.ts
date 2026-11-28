import { serializeUser } from '../../../utils/serializers'

/**
 * GET /api/admin/customers — customer list with search (Admin 10).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.q) {
      where.OR = [
        { email: { contains: String(query.q) } },
        { name: { contains: String(query.q) } }
      ]
    }
    if (query.status) where.status = String(query.status)

    const [total, rows] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          userRoles: { include: { role: true } },
          orders: { select: { total: true } },
          wholesaleProfile: true
        }
      })
    ])

    return pageEnvelope(
      rows.map(u => ({
        ...serializeUser(u),
        ltv: u.orders.reduce((sum, o) => sum + o.total, 0),
        order_count: u.orders.length,
        wholesale_status: u.wholesaleProfile?.status ?? null
      })),
      total,
      page
    )
  })
)

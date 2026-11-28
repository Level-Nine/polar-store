import { parsePermissions } from '../../../utils/permissions'
import { serializeUser } from '../../../utils/serializers'

/**
 * GET /api/admin/staff — list staff accounts (Admin 2).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.active === 'true') where.active = true
    if (query.active === 'false') where.active = false

    const [total, rows] = await Promise.all([
      prisma.staffAccount.count({ where }),
      prisma.staffAccount.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { user: { include: { userRoles: { include: { role: true } } } } }
      })
    ])

    return pageEnvelope(
      rows.map(s => ({
        id: s.id,
        department: s.department,
        title: s.title,
        active: s.active,
        permissions: parsePermissions(s.permissions),
        created_at: s.created_at,
        user: serializeUser(s.user)
      })),
      total,
      page
    )
  })
)

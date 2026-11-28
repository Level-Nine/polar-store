/**
 * GET /api/admin/audit — audit log browser with filters (Admin 38).
 * Filters: actor (email), action, entity_type, from/to dates.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.actor) where.actor_email = { contains: String(query.actor) }
    if (query.action) where.action = { contains: String(query.action) }
    if (query.entity_type) where.entity_type = String(query.entity_type)
    if (query.from || query.to) {
      where.created_at = {
        ...(query.from ? { gte: new Date(String(query.from)) } : {}),
        ...(query.to ? { lte: new Date(String(query.to)) } : {})
      }
    }

    const [total, rows] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({ where, orderBy: { created_at: 'desc' }, skip: page.skip, take: page.take })
    ])
    return pageEnvelope(rows, total, page)
  })
)

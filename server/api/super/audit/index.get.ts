/**
 * GET /api/super/audit — platform-wide audit browser (Super Admin 13).
 */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.action) where.action = { contains: String(query.action) }
    if (query.entity_type) where.entity_type = String(query.entity_type)
    if (query.actor) {
      where.OR = [
        { actor_email: { contains: String(query.actor) } },
        { actor_id: String(query.actor) }
      ]
    }

    const [total, items] = await Promise.all([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        select: {
          id: true,
          actor_id: true,
          actor_email: true,
          action: true,
          entity_type: true,
          entity_id: true,
          before: true,
          after: true,
          ip: true,
          created_at: true
        }
      })
    ])
    return pageEnvelope(items, total, page)
  })
)

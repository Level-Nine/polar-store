/**
 * GET /api/admin/banners — merchandising banner list (Admin 26).
 * Query: status, position.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.position) where.position = String(query.position)
    const rows = await prisma.banner.findMany({ where, orderBy: [{ position: 'asc' }, { sort: 'asc' }] })
    return { banners: rows }
  })
)

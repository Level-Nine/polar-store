/**
 * GET /api/admin/support — all support tickets with assignment state (Admin 24).
 * Query: status, priority, q (subject), page.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.priority) where.priority = String(query.priority)
    if (query.q) where.subject = { contains: String(query.q) }

    const [total, rows] = await Promise.all([
      prisma.supportTicket.count({ where }),
      prisma.supportTicket.findMany({
        where,
        orderBy: { updated_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: {
          user: { select: { id: true, email: true, name: true } },
          messages: { orderBy: { created_at: 'asc' }, include: { sender: { select: { email: true } } } }
        }
      })
    ])

    const statusTotals = await prisma.supportTicket.groupBy({ by: ['status'], _count: { _all: true } })
    const overdue = rows.filter(t => t.sla_due_at && t.sla_due_at < new Date() && !['resolved', 'closed'].includes(t.status))

    return {
      ...pageEnvelope(rows, total, page),
      status_totals: statusTotals.map(s => ({ status: s.status, count: s._count._all })),
      sla_breached_in_page: overdue.map(t => t.id)
    }
  })
)

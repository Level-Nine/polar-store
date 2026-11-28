/**
 * GET /api/admin/gift-cards — gift card balances + activity (Admin 18).
 * Query: status, q (code), page.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.q) where.code = { contains: String(query.q).toUpperCase() }

    const [total, rows] = await Promise.all([
      prisma.giftCard.count({ where }),
      prisma.giftCard.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { transactions: { orderBy: { created_at: 'desc' }, take: 5 } }
      })
    ])

    const totals = await prisma.giftCard.aggregate({
      where: { status: 'active' },
      _sum: { balance: true, initial_value: true },
      _count: { _all: true }
    })

    return {
      ...pageEnvelope(rows, total, page),
      totals: {
        active_count: totals._count._all,
        outstanding_balance: totals._sum.balance ?? 0,
        issued_value: totals._sum.initial_value ?? 0
      }
    }
  })
)

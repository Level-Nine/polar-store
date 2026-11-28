/**
 * GET /api/admin/dashboard — aggregate metrics (Admin 3).
 * Returns revenue/orders/customers/conversion, a daily sales series, low-stock
 * count and a pending-actions queue. Honours an optional `days` range filter.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const days = Math.max(1, Math.min(365, Number(query.days) || 30))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const [revenueAgg, orderCount, customerCount, lowStock, pendingQuotes, pendingReturns, pendingAffiliates, recentOrders] =
      await Promise.all([
        prisma.order.aggregate({
          _sum: { total: true },
          where: { placed_at: { gte: since }, status: { notIn: ['cancelled', 'refunded'] } }
        }),
        prisma.order.count({ where: { placed_at: { gte: since } } }),
        prisma.user.count({ where: { created_at: { gte: since } } }),
        prisma.product.count({ where: { status: 'active', stock: { lte: 5 } } }),
        prisma.quoteRequest.count({ where: { status: 'pending' } }),
        prisma.returnRequest.count({ where: { status: 'pending' } }),
        prisma.affiliate.count({ where: { status: 'pending' } }),
        prisma.order.findMany({
          where: { placed_at: { gte: since } },
          orderBy: { placed_at: 'desc' },
          take: 8,
          include: { user: { select: { email: true } }, items: true }
        })
      ])

    // Daily sales series for the chart.
    const seriesMap = new Map<string, { date: string; orders: number; revenue: number }>()
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000)
      seriesMap.set(d.toISOString().slice(0, 10), { date: d.toISOString().slice(0, 10), orders: 0, revenue: 0 })
    }
    const rows = await prisma.order.findMany({
      where: { placed_at: { gte: since }, status: { notIn: ['cancelled', 'refunded'] } },
      select: { total: true, placed_at: true }
    })
    for (const r of rows) {
      const key = r.placed_at.toISOString().slice(0, 10)
      const bucket = seriesMap.get(key)
      if (bucket) {
        bucket.orders += 1
        bucket.revenue += r.total
      }
    }

    return {
      range_days: days,
      metrics: {
        revenue: revenueAgg._sum.total ?? 0,
        orders: orderCount,
        customers: customerCount,
        conversion: 0, // requires session→checkout tracking; stubbed
        avg_order_value: orderCount > 0 ? Math.round((revenueAgg._sum.total ?? 0) / orderCount) : 0
      },
      sales_series: [...seriesMap.values()],
      low_stock_count: lowStock,
      pending_actions: {
        quotes: pendingQuotes,
        returns: pendingReturns,
        affiliate_applications: pendingAffiliates
      },
      recent_orders: recentOrders.map(o => ({
        id: o.id,
        number: o.number,
        total: o.total,
        status: o.status,
        customer_email: o.user?.email ?? null,
        placed_at: o.placed_at
      }))
    }
  })
)

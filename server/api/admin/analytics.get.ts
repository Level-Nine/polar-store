/**
 * GET /api/admin/analytics — report aggregates for the analytics/reports pages
 * (Admin 31). Revenue by category/brand/store, orders by status, refunds, tax
 * collected, inventory valuation, affiliate conversion and quote counts for a
 * date range with a compare-previous-period delta on the headline numbers.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const days = Math.max(1, Math.min(365, Number(query.days) || 30))
    const now = Date.now()
    const since = new Date(now - days * 24 * 60 * 60 * 1000)
    const prevFrom = new Date(now - 2 * days * 24 * 60 * 60 * 1000)

    const windowWhere = { placed_at: { gte: since } }
    const prevWhere = { placed_at: { gte: prevFrom, lt: since } }

    const [revNow, revPrev, ordersNow, ordersPrev, byStatus, refunds, inventoryVal, catRows, brandRows, storeRows, quotes, affCommissions, taxAgg] =
      await Promise.all([
        prisma.order.aggregate({ _sum: { total: true }, where: { ...windowWhere, status: { notIn: ['cancelled'] } } }),
        prisma.order.aggregate({ _sum: { total: true }, where: { ...prevWhere, status: { notIn: ['cancelled'] } } }),
        prisma.order.count({ where: windowWhere }),
        prisma.order.count({ where: prevWhere }),
        prisma.order.groupBy({ by: ['status'], _count: { _all: true }, _sum: { total: true }, where: windowWhere }),
        prisma.order.aggregate({ _sum: { total: true }, where: { ...windowWhere, status: 'refunded' } }),
        prisma.product.findMany({
          where: { status: { not: 'archived' } },
          select: { price: true, stock: true },
          take: 20000
        }),
        prisma.orderItem.findMany({
          where: { order: windowWhere },
          select: { price: true, quantity: true, product: { select: { title: true, category: { select: { name: true } } } } },
          take: 5000
        }),
        prisma.orderItem.findMany({
          where: { order: windowWhere },
          select: { price: true, quantity: true, product: { select: { brand: { select: { name: true } } } } },
          take: 5000
        }),
        prisma.orderItem.findMany({
          where: { order: windowWhere },
          select: { price: true, quantity: true, product: { select: { store: { select: { name: true } } } } },
          take: 5000
        }),
        prisma.quoteRequest.groupBy({ by: ['status'], _count: { _all: true } }),
        prisma.affiliateCommission.groupBy({ by: ['status'], _sum: { amount: true }, _count: { _all: true } }),
        prisma.taxRate.findMany({ where: { status: 'active' } })
      ])

    const groupSum = (rows: any[], keyOf: (r: any) => string) => {
      const map = new Map<string, number>()
      for (const r of rows) {
        const key = keyOf(r) || 'Uncategorized'
        map.set(key, (map.get(key) ?? 0) + r.price * r.quantity)
      }
      return [...map.entries()].map(([name, revenue]) => ({ name, revenue })).sort((a, b) => b.revenue - a.revenue)
    }

    const revenue = revNow._sum.total ?? 0
    const prevRevenue = revPrev._sum.total ?? 0
    const pct = (cur: number, prev: number) => (prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100))

    const avgTaxRate = taxAgg.length ? taxAgg.reduce((s, t) => s + t.rate, 0) / taxAgg.length : 0

    return {
      range_days: days,
      headline: {
        revenue,
        revenue_prev: prevRevenue,
        revenue_change_pct: pct(revenue, prevRevenue),
        orders: ordersNow,
        orders_prev: ordersPrev,
        orders_change_pct: pct(ordersNow, ordersPrev),
        refunds: refunds._sum.total ?? 0,
        tax_collected_est: Math.round(revenue * (avgTaxRate / 100)),
        inventory_valuation: inventoryVal.reduce((sum, p) => sum + p.price * p.stock, 0)
      },
      orders_by_status: byStatus.map(s => ({ status: s.status, count: s._count._all, revenue: s._sum.total ?? 0 })),
      revenue_by_category: groupSum(catRows, r => r.product?.category?.name),
      revenue_by_brand: groupSum(brandRows, r => r.product?.brand?.name),
      revenue_by_store: groupSum(storeRows, r => r.product?.store?.name),
      quotes: Object.fromEntries(quotes.map(q => [q.status, q._count._all])),
      affiliate_commissions: affCommissions.map(c => ({ status: c.status, count: c._count._all, amount: c._sum.amount ?? 0 }))
    }
  })
)

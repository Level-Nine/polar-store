/**
 * GET /api/super/analytics — platform-wide metrics (Super Admin 5).
 * GMV, orders, tenants, users across the whole marketplace.
 */
export default defineEventHandler(async event =>
  requireRole('super_admin')(event, async () => {
    const query = getQuery(event)
    const days = Math.max(1, Math.min(365, Number(query.days) || 30))
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const [gmvAgg, orderCount, storeCount, userCount, affiliateCount, courierCount, tenants, storesByStatus] = await Promise.all([
      prisma.order.aggregate({ _sum: { total: true }, where: { placed_at: { gte: since }, status: { notIn: ['cancelled', 'refunded'] } } }),
      prisma.order.count({ where: { placed_at: { gte: since } } }),
      prisma.store.count(),
      prisma.user.count(),
      prisma.affiliate.count({ where: { status: 'approved' } }),
      prisma.courierProfile.count({ where: { status: 'approved' } }),
      prisma.tenant.findMany({
        where: { status: { in: ['active', 'trial'] } },
        select: { status: true, plan_id: true }
      }),
      prisma.store.groupBy({ by: ['status'], _count: { _all: true } })
    ])

    const planIds = [...new Set(tenants.map(tenant => tenant.plan_id).filter((id): id is string => !!id))]
    const plans = planIds.length
      ? await prisma.subscriptionPlan.findMany({ where: { id: { in: planIds }, status: 'active' }, select: { id: true, price: true, interval: true } })
      : []
    const planById = new Map(plans.map(plan => [plan.id, plan]))
    const mrr = tenants.reduce((sum, tenant) => {
      if (tenant.status !== 'active' || !tenant.plan_id) return sum
      const plan = planById.get(tenant.plan_id)
      if (!plan) return sum
      return sum + (plan.interval === 'yearly' ? Math.round(plan.price / 12) : plan.price)
    }, 0)
    return {
      range_days: days,
      gmv: gmvAgg._sum.total ?? 0,
      orders: orderCount,
      tenants: storeCount,
      active_tenants: tenants.filter(tenant => tenant.status === 'active').length,
      mrr,
      arr: mrr * 12,
      stores_by_status: Object.fromEntries(storesByStatus.map(row => [row.status, row._count._all])),
      users: userCount,
      approved_affiliates: affiliateCount,
      approved_couriers: courierCount,
      avg_order_value: orderCount > 0 ? Math.round((gmvAgg._sum.total ?? 0) / orderCount) : 0
    }
  })
)

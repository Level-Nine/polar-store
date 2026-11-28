/** GET /api/super/plans — platform subscription plans and tenant counts. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const plans = await prisma.subscriptionPlan.findMany({ orderBy: { created_at: 'desc' } })
    const tenantCounts = await prisma.tenant.groupBy({
      by: ['plan_id'],
      _count: { _all: true },
      where: { plan_id: { not: null }, status: { in: ['active', 'trial'] } }
    })
    const counts = new Map(tenantCounts.map(row => [row.plan_id, row._count._all]))
    return {
      items: plans.map(plan => ({
        ...plan,
        limits: parsePlanLimits(plan.limits),
        tenant_count: counts.get(plan.id) ?? 0
      }))
    }
  })
)

function parsePlanLimits(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

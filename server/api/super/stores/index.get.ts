import { serializeStore } from '../../../utils/serializers'

/**
 * GET /api/super/stores — tenant (store) registry (Super Admin 3).
 */
export default defineEventHandler(async event =>
  requireRole('super_admin')(event, async () => {
    const query = getQuery(event)
    const page = parsePage(query, 100)
    const where: any = {}
    if (query.status) where.status = String(query.status)
    if (query.q) where.OR = [{ name: { contains: String(query.q) } }, { slug: { contains: String(query.q) } }]

    const [total, rows] = await Promise.all([
      prisma.store.count({ where }),
      prisma.store.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip: page.skip,
        take: page.take,
        include: { owner: { select: { id: true, email: true, name: true } }, _count: { select: { products: true, orders: true } } }
      })
    ])
    const tenantRows = rows.length
      ? await prisma.tenant.findMany({ where: { store_id: { in: rows.map(store => store.id) } } })
      : []
    const planIds = [...new Set(tenantRows.map(tenant => tenant.plan_id).filter((id): id is string => !!id))]
    const plans = planIds.length
      ? await prisma.subscriptionPlan.findMany({ where: { id: { in: planIds } }, select: { id: true, name: true, price: true, currency: true, interval: true } })
      : []
    const tenantByStore = new Map(tenantRows.map(tenant => [tenant.store_id, tenant]))
    const planById = new Map(plans.map(plan => [plan.id, plan]))

    return pageEnvelope(
      rows.map(s => ({
        ...serializeStore(s),
        owner: s.owner ? { id: s.owner.id, email: s.owner.email, name: s.owner.name } : null,
        product_count: s._count.products,
        order_count: s._count.orders,
        tenant: tenantByStore.get(s.id) ?? null,
        plan: planById.get(tenantByStore.get(s.id)?.plan_id ?? '') ?? null
      })),
      total,
      page
    )
  })
)

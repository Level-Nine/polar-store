/** POST /api/super/plans — create a subscription plan. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const body = await readBody(event)
    const name = String(body?.name ?? '').trim()
    const slug = String(body?.slug ?? '').trim().toLowerCase()
    const price = Number(body?.price)
    const currency = String(body?.currency ?? 'USD').trim().toUpperCase()
    const interval = String(body?.interval ?? 'monthly')
    if (!name || name.length > 80) throw badRequest('name is required (max 80 characters)')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw badRequest('slug must contain lowercase letters, numbers and hyphens')
    if (!Number.isSafeInteger(price) || price < 0) throw badRequest('price must be a non-negative integer in minor currency units')
    if (!/^[A-Z]{3}$/.test(currency)) throw badRequest('currency must be a 3-letter code')
    if (!['monthly', 'yearly'].includes(interval)) throw badRequest('interval must be monthly or yearly')
    const limits = validateLimits(body?.limits)

    const plan = await prisma.subscriptionPlan.create({
      data: { name, slug, price, currency, interval, limits: JSON.stringify(limits), status: 'active' }
    })
    await auditFromEvent(event, {
      action: 'super.plan.create',
      entityType: 'subscription_plan',
      entityId: plan.id,
      after: { name, slug, price, currency, interval, limits }
    })
    return { plan: { ...plan, limits } }
  })
)

function validateLimits(raw: unknown): Record<string, number> {
  if (raw === undefined || raw === null) return {}
  if (typeof raw !== 'object' || Array.isArray(raw)) throw badRequest('limits must be an object')
  const allowed = ['products', 'staff', 'storage_gb', 'ai_credits']
  const result: Record<string, number> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.includes(key)) throw badRequest(`unsupported plan limit: ${key}`)
    if (!Number.isSafeInteger(value) || Number(value) < 0) throw badRequest(`${key} limit must be a non-negative integer`)
    result[key] = Number(value)
  }
  return result
}

/** PATCH /api/super/plans/:id — edit plan metadata, price and limits. */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const current = await prisma.subscriptionPlan.findUnique({ where: { id } })
    if (!current) throw notFound('Subscription plan not found')
    const data: Record<string, unknown> = {}
    if (body?.name !== undefined) {
      const name = String(body.name).trim()
      if (!name || name.length > 80) throw badRequest('name is required (max 80 characters)')
      data.name = name
    }
    if (body?.price !== undefined) {
      const price = Number(body.price)
      if (!Number.isSafeInteger(price) || price < 0) throw badRequest('price must be a non-negative integer')
      data.price = price
    }
    if (body?.currency !== undefined) {
      const currency = String(body.currency).toUpperCase()
      if (!/^[A-Z]{3}$/.test(currency)) throw badRequest('currency must be a 3-letter code')
      data.currency = currency
    }
    if (body?.interval !== undefined) {
      if (!['monthly', 'yearly'].includes(String(body.interval))) throw badRequest('interval must be monthly or yearly')
      data.interval = String(body.interval)
    }
    if (body?.status !== undefined) {
      if (!['active', 'archived'].includes(String(body.status))) throw badRequest('status must be active or archived')
      data.status = String(body.status)
    }
    if (body?.limits !== undefined) data.limits = JSON.stringify(validateLimits(body.limits))
    const plan = await prisma.subscriptionPlan.update({ where: { id }, data })
    await auditFromEvent(event, {
      action: 'super.plan.update',
      entityType: 'subscription_plan',
      entityId: id,
      before: current,
      after: plan
    })
    return { plan: { ...plan, limits: parseLimits(plan.limits) } }
  })
)

function validateLimits(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw badRequest('limits must be an object')
  const allowed = ['products', 'staff', 'storage_gb', 'ai_credits']
  const result: Record<string, number> = {}
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!allowed.includes(key)) throw badRequest(`unsupported plan limit: ${key}`)
    if (!Number.isSafeInteger(value) || Number(value) < 0) throw badRequest(`${key} limit must be a non-negative integer`)
    result[key] = Number(value)
  }
  return result
}

function parseLimits(raw: string): Record<string, unknown> {
  try {
    const value = JSON.parse(raw)
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/**
 * PUT /api/profile (Client 2.1/2.6–2.12) — update profile fields,
 * preferences (currency/language/timezone + email toggles), account type
 * and avatar (stub: accepts a URL; real uploads land with task 2.17 assets).
 */
const LOCALES = new Set(['en', 'es', 'fr', 'de', 'ar', 'hi', 'sw'])
const CURRENCIES = new Set(['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'NGN', 'KES', 'INR'])
const ACCOUNT_TYPES = new Set(['individual', 'business', 'wholesale'])
const PREF_KEYS = [
  'marketing_email',
  'order_updates',
  'price_drop_alerts',
  'back_in_stock',
  'review_requests',
  'newsletter',
  'sms'
] as const

export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)

  const data: Record<string, unknown> = {}
  if (body?.name !== undefined) data.name = body.name === null ? null : String(body.name).trim().slice(0, 120)
  if (body?.phone !== undefined) data.phone = body.phone === null ? null : String(body.phone).trim().slice(0, 40)
  if (body?.avatar_url !== undefined) data.avatar_url = body.avatar_url === null ? null : String(body.avatar_url).slice(0, 500)
  if (body?.locale !== undefined && LOCALES.has(String(body.locale))) data.locale = String(body.locale)
  if (body?.currency !== undefined && CURRENCIES.has(String(body.currency))) data.currency = String(body.currency)
  if (body?.timezone !== undefined) data.timezone = String(body.timezone).trim().slice(0, 64) || 'UTC'
  if (body?.account_type !== undefined && ACCOUNT_TYPES.has(String(body.account_type))) {
    data.account_type = String(body.account_type)
  }

  if (body?.preferences && typeof body.preferences === 'object') {
    const current = await prisma.user.findUnique({ where: { id: auth.userId }, select: { prefs: true } })
    let prefs: Record<string, boolean> = {}
    try {
      prefs = current?.prefs ? JSON.parse(current.prefs) : {}
    } catch {
      prefs = {}
    }
    for (const key of PREF_KEYS) {
      if (key in (body.preferences as object)) prefs[key] = !!(body.preferences as any)[key]
    }
    data.prefs = JSON.stringify(prefs)
  }

  if (Object.keys(data).length === 0) throw badRequest('Nothing to update')

  const user = await prisma.user.update({
    where: { id: auth.userId },
    data,
    include: { userRoles: { include: { role: true } } }
  })
  return { user: serializeUser(user, roleNames(user)) }
})
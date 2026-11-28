/**
 * GET /api/profile (Client 2.1/2.6–2.9) — full profile + address book +
 * communication preferences in one payload.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    include: { addresses: { orderBy: [{ is_default_shipping: 'desc' }, { created_at: 'asc' }] } }
  })
  if (!user) throw unauthorized('Account no longer exists')

  const prefs = (() => {
    const defaults = {
      marketing_email: true,
      order_updates: true,
      price_drop_alerts: true,
      back_in_stock: true,
      review_requests: true,
      newsletter: true,
      sms: false
    }
    if (!user.prefs) return defaults
    try {
      return { ...defaults, ...JSON.parse(user.prefs) }
    } catch {
      return defaults
    }
  })()

  return {
    user: serializeUser(user),
    addresses: user.addresses.map(serializeAddressRow),
    preferences: prefs
  }
})
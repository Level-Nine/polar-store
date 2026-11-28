/**
 * GET/POST /api/shipping/zones — shipping zone rates (Admin 13).
 * GET is public (checkout can read rates); POST requires admin.
 * Body: { name, countries: string[], rate } (rate in minor units).
 */
export default defineEventHandler(async event => {
  if (event.method === 'GET') {
    const rows = await prisma.shippingZone.findMany({ orderBy: { created_at: 'desc' } })
    return {
      zones: rows.map(z => ({ ...z, countries: safeJson(z.countries, []) }))
    }
  }

  return requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const name = String(body?.name ?? '').trim()
    if (!name) throw badRequest('name is required')
    const zone = await prisma.shippingZone.create({
      data: {
        name,
        countries: JSON.stringify(Array.isArray(body?.countries) ? body.countries : []),
        rate: Math.max(0, Math.round(Number(body?.rate ?? 0))),
        status: body?.status ?? 'active'
      }
    })
    await auditFromEvent(event, { action: 'admin.shipping_zone.create', entityType: 'shipping_zone', entityId: zone.id })
    return { zone: { ...zone, countries: safeJson(zone.countries, []) } }
  })
})

function safeJson(raw: string | null, fallback: unknown) {
  if (!raw) return fallback
  try { return JSON.parse(raw) } catch { return fallback }
}

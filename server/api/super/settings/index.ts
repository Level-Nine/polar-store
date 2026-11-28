/**
 * GET/PUT /api/super/settings — global platform settings (Super Admin 6/7).
 * Settings exposed here are non-secret platform flags. Provider credentials
 * must only be stored in a deployment secret manager, never this table.
 */
const ALLOWED_SETTINGS = new Set([
  'ai_enabled',
  'signups_enabled',
  'maintenance_mode',
  'default_currency',
  'default_language',
  'announcement_banner',
  'feature_flags'
])

export default defineEventHandler(async event =>
  requireRole('super_admin')(event, async () => {
    const auth = requireUser(event)
    if (event.method === 'PUT') {
      const body = await readBody(event)
      const values = body?.values
      if (!values || typeof values !== 'object') throw badRequest('values object is required')
      const entries = Object.entries(values as Record<string, unknown>)
      if (!entries.length || entries.length > 20) throw badRequest('provide between 1 and 20 setting values')
      for (const [key, value] of entries) {
        if (!ALLOWED_SETTINGS.has(key)) throw badRequest(`setting is not editable through this endpoint: ${key}`)
        if (!['string', 'number', 'boolean'].includes(typeof value)) throw badRequest(`${key} must be a string, number or boolean`)
        if (String(value).length > 1000) throw badRequest(`${key} exceeds 1000 characters`)
      }
      for (const [key, value] of entries) {
        await prisma.platformSetting.upsert({
          where: { key },
          update: { value: String(value), updated_by: auth.userId },
          create: { key, value: String(value), updated_by: auth.userId }
        })
      }
      await auditFromEvent(event, { action: 'super.settings.update', entityType: 'setting', after: Object.fromEntries(entries) })
    }
    const rows = await prisma.platformSetting.findMany({ where: { scope: 'platform', key: { in: [...ALLOWED_SETTINGS] } } })
    const settings: Record<string, string> = {}
    for (const r of rows) settings[r.key] = r.value
    return { settings }
  })
)

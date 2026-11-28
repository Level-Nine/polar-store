/**
 * GET/PUT /api/admin/settings — platform key/value settings (Admin 34/38).
 * GET returns all; PUT upserts keys supplied in `values` (object).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    if (event.method === 'PUT') {
      const body = await readBody(event)
      const values = body?.values
      if (!values || typeof values !== 'object') throw badRequest('values object is required')
      const entries = Object.entries(values as Record<string, unknown>)
      for (const [key, value] of entries) {
        await prisma.platformSetting.upsert({
          where: { key },
          update: { value: String(value), updated_by: auth.userId },
          create: { key, value: String(value), updated_by: auth.userId }
        })
      }
      await auditFromEvent(event, { action: 'admin.settings.update', entityType: 'setting', after: Object.fromEntries(entries) })
    }
    const rows = await prisma.platformSetting.findMany()
    const settings: Record<string, string> = {}
    for (const r of rows) settings[r.key] = r.value
    return { settings }
  })
)

import { badRequest } from '../../../utils/errors'

/**
 * GET/POST /api/admin/tax-rates — list (GET) and create (POST) tax rates (Admin 14).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const method = event.method
    if (method === 'GET') {
      const rows = await prisma.taxRate.findMany({ orderBy: { created_at: 'desc' }, take: 200 })
      return { tax_rates: rows }
    }
    const body = await readBody(event)
    const name = String(body?.name ?? '').trim()
    if (!name) throw badRequest('name is required')
    const rate = Number(body?.rate ?? 0)
    const tax = await prisma.taxRate.create({
      data: {
        name,
        rate,
        country: body?.country ?? 'US',
        state: body?.state ?? null,
        zip_prefix: body?.zip_prefix ?? null,
        status: body?.status ?? 'active'
      }
    })
    await auditFromEvent(event, { action: 'admin.tax.create', entityType: 'tax_rate', entityId: tax.id, after: tax })
    return { tax_rate: tax }
  })
)

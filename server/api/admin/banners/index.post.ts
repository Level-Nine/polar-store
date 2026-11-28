import { badRequest, notFound } from '../../../utils/errors'

/**
 * POST /api/admin/banners — create a merchandising banner (Admin 26).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const title = String(body?.title ?? '').trim()
    const image_url = String(body?.image_url ?? '').trim()
    if (!title || !image_url) throw badRequest('title and image_url are required')

    const banner = await prisma.banner.create({
      data: {
        title,
        image_url,
        link: body?.link ?? null,
        position: body?.position ?? 'home_top',
        device: body?.device ?? 'all',
        starts_at: body?.starts_at ? new Date(body.starts_at) : null,
        ends_at: body?.ends_at ? new Date(body.ends_at) : null,
        status: body?.status ?? 'active',
        sort: body?.sort != null ? Math.round(body.sort) : 0
      }
    })
    await auditFromEvent(event, { action: 'admin.banner.create', entityType: 'banner', entityId: banner.id })
    return { banner }
  })
)

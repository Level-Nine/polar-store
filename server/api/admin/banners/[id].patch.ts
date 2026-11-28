/**
 * PATCH /api/admin/banners/:id — update a banner (Admin 26).
 * Also supports DELETE (removes it).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const banner = await prisma.banner.findUnique({ where: { id } })
    if (!banner) throw notFound('Banner not found')

    if (event.method === 'DELETE') {
      await prisma.banner.delete({ where: { id } })
      await auditFromEvent(event, { action: 'admin.banner.delete', entityType: 'banner', entityId: id, before: banner })
      return { ok: true }
    }

    const body = await readBody(event)
    const data: any = {}
    for (const key of ['title', 'image_url', 'link', 'position', 'device', 'status']) {
      if (body?.[key] !== undefined) data[key] = body[key]
    }
    if (body?.starts_at !== undefined) data.starts_at = body.starts_at ? new Date(body.starts_at) : null
    if (body?.ends_at !== undefined) data.ends_at = body.ends_at ? new Date(body.ends_at) : null
    if (body?.sort != null) data.sort = Math.round(Number(body.sort))

    const updated = await prisma.banner.update({ where: { id }, data })
    await auditFromEvent(event, { action: 'admin.banner.update', entityType: 'banner', entityId: id, after: data })
    return { banner: updated }
  })
)

/**
 * PATCH /api/admin/articles/:id — update an article (Admin 25).
 * Honours scheduled_at: a scheduled article stays draft until its time.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const article = await prisma.article.findUnique({ where: { id } })
    if (!article) throw notFound('Article not found')

    const data: any = {}
    if (body?.title != null) data.title = String(body.title)
    if (body?.excerpt !== undefined) data.excerpt = body.excerpt
    if (body?.body !== undefined) data.body = body.body
    if (body?.category !== undefined) data.category = body.category
    if (body?.tags !== undefined) data.tags = body.tags ? JSON.stringify(body.tags) : null
    if (body?.featured !== undefined) data.featured = !!body.featured
    if (body?.seo_title !== undefined) data.seo_title = body.seo_title
    if (body?.seo_description !== undefined) data.seo_description = body.seo_description
    if (body?.scheduled_at !== undefined) data.scheduled_at = body.scheduled_at ? new Date(body.scheduled_at) : null
    if (body?.status != null) {
      const status = String(body.status)
      data.status = status
      if (status === 'published' && !article.published_at) data.published_at = new Date()
    }

    const updated = await prisma.article.update({ where: { id }, data })
    await auditFromEvent(event, { action: 'admin.article.update', entityType: 'article', entityId: id })
    return { article: serializeArticle(updated, { detail: true }) }
  })
)

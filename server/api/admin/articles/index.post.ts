import { slugify } from '../../../utils/catalog'

/**
 * POST /api/admin/articles — create an article/page (Admin 25).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const body = await readBody(event)
    const title = String(body?.title ?? '').trim()
    if (!title) throw badRequest('Title is required')

    let slug = slugify(body?.slug || title)
    const existing = await prisma.article.findUnique({ where: { slug } })
    if (existing) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`

    const article = await prisma.article.create({
      data: {
        title,
        slug,
        excerpt: body?.excerpt ?? null,
        body: body?.body ?? '',
        status: body?.status ?? 'draft',
        category: body?.category ?? null,
        tags: body?.tags ? JSON.stringify(body.tags) : null,
        featured: !!body?.featured,
        author_id: auth.userId,
        seo_title: body?.seo_title ?? null,
        seo_description: body?.seo_description ?? null,
        published_at: body?.status === 'published' ? new Date() : null,
        scheduled_at: body?.scheduled_at ? new Date(body.scheduled_at) : null
      }
    })
    await auditFromEvent(event, { action: 'admin.article.create', entityType: 'article', entityId: article.id, after: { title } })
    return { article: serializeArticle(article, { detail: true }) }
  })
)

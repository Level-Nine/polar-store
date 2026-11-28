/** GET /api/articles — published articles (public, paginated). */
export default defineEventHandler(async event => {
  const query = getQuery(event)
  const page = parsePage(query)
  const where: any = { status: 'published' }
  if (query.category) where.category = String(query.category)
  if (query.q) where.title = { contains: String(query.q) }

  const [total, rows] = await Promise.all([
    prisma.article.count({ where }),
    prisma.article.findMany({
      where,
      orderBy: [{ featured: 'desc' }, { published_at: 'desc' }],
      skip: page.skip,
      take: page.take,
      include: { author: { select: { id: true, name: true, avatar_url: true } } }
    })
  ])
  return pageEnvelope(rows.map(a => serializeArticle(a)), total, page)
})

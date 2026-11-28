/** GET /api/articles/:slug — published article detail (increments view count). */
export default defineEventHandler(async event => {
  const slug = getRouterParam(event, 'slug')
  const article = await prisma.article.findUnique({
    where: { slug: slug ?? '' },
    include: { author: { select: { id: true, name: true, avatar_url: true } } }
  })
  if (!article || article.status !== 'published') throw notFound('Article not found')
  await prisma.article.update({ where: { id: article.id }, data: { view_count: { increment: 1 } } })
  return { article: serializeArticle({ ...article, view_count: article.view_count + 1 }, { detail: true }) }
})

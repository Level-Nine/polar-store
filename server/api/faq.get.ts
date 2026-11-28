/** GET /api/faq — public FAQ list (static baseline + published FAQ articles). */
export default defineEventHandler(async () => {
  const articles = await prisma.article.findMany({
    where: { status: 'published', category: 'faq' },
    orderBy: { published_at: 'desc' },
    take: 20
  })
  const faqs = [
    { q: 'How do I track my order?', a: 'Open Account → Orders for live status, or ask the chatbot “where is my order”.' },
    { q: 'Can I buy in bulk?', a: 'Yes — wholesale buyers get volume tiers and can request quotes from stores.' },
    { q: 'What payment methods are accepted?', a: 'Cards, cash on delivery and gift cards (stub gateway in dev).' },
    ...articles.map(a => ({ q: a.title, a: a.excerpt ?? '', slug: a.slug }))
  ]
  return { faqs }
})

export default defineEventHandler(async event => {
  const q = String(getQuery(event).q ?? '').trim().toLowerCase()
  if (q.length < 2) return { suggestions: [] }
  const rows = await prisma.product.findMany({
    where: { status: 'active', title: { contains: q } },
    take: 8,
    select: { title: true, slug: true, price: true, currency: true }
  })
  return { suggestions: rows }
})

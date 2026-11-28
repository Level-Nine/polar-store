export default defineEventHandler(async () => {
  const stores = await prisma.store.findMany({
    where: { status: 'active' },
    orderBy: { created_at: 'desc' },
    include: { _count: { select: { products: true } } }
  })
  return {
    stores: stores.map(s => ({
      ...serializeStore(s),
      products: s._count.products
    }))
  }
})

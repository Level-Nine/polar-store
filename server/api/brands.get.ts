export default defineEventHandler(async () => {
  const brands = await prisma.brand.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { products: true } } }
  })
  return {
    brands: brands.map(b => ({
      id: b.id,
      name: b.name,
      slug: b.slug,
      logo_url: b.logo_url,
      products: b._count.products
    }))
  }
})

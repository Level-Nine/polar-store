export default defineEventHandler(async () => {
  const departments = await prisma.department.findMany({
    orderBy: { position: 'asc' },
    include: { _count: { select: { categories: true, products: true } } }
  })
  return {
    departments: departments.map(d => ({
      id: d.id,
      name: d.name,
      slug: d.slug,
      position: d.position,
      image_url: d.image_url,
      categories: d._count.categories,
      products: d._count.products
    }))
  }
})

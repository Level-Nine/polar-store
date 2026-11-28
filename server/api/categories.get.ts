export default defineEventHandler(async event => {
  const query = getQuery(event)
  const where: any = {}
  if (query.department) {
    const dep = await prisma.department.findUnique({ where: { slug: String(query.department) } })
    where.department_id = dep?.id ?? '__none__'
  }
  if (query.parent) {
    const parent = await prisma.category.findUnique({ where: { slug: String(query.parent) } })
    where.parent_id = parent?.id ?? '__none__'
  }
  const categories = await prisma.category.findMany({
    where,
    orderBy: { position: 'asc' },
    include: { _count: { select: { products: true, children: true } } }
  })
  return {
    categories: categories.map(c => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      department_id: c.department_id,
      parent_id: c.parent_id,
      position: c.position,
      image_url: c.image_url,
      products: c._count.products,
      children: c._count.children
    }))
  }
})

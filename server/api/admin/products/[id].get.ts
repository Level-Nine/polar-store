/**
 * GET /api/admin/products/:id — admin product detail (Admin 4).
 * Returns the full record (all statuses) including variants, images, tiers.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { position: 'asc' } },
        variants: true,
        volumeTiers: { orderBy: { min_qty: 'asc' } },
        brand: true,
        category: true,
        department: true,
        store: true
      }
    })
    if (!product) throw notFound('Product not found')
    return { product: serializeProduct(product, { detail: true }) }
  })
)

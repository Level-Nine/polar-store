import { updateProduct } from '../../../utils/catalog'

/**
 * PATCH /api/admin/products/:id — update a product (Admin 4).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const before = await prisma.product.findUnique({ where: { id } })
    if (!before) throw notFound('Product not found')

    const product = await updateProduct(id, body ?? {})
    await auditFromEvent(event, {
      action: 'admin.product.update',
      entityType: 'product',
      entityId: id,
      before: { title: before.title, status: before.status, price: before.price },
      after: { title: product.title, status: product.status, price: product.price }
    })
    return { product: serializeProduct(product, { detail: true }) }
  })
)

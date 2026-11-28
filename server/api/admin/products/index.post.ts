import { createProduct } from '../../../utils/catalog'

/**
 * POST /api/admin/products — create a product (Admin 4).
 * Accepts a full payload: variants (SKU-validated), images, volume tiers,
 * tax/shipping metadata. Duplicate SKUs are rejected inside createProduct.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const body = await readBody(event)
    const product = await createProduct(body ?? {})

    await auditFromEvent(event, {
      action: 'admin.product.create',
      entityType: 'product',
      entityId: product.id,
      after: { title: product.title, status: product.status, price: product.price }
    })

    return { product: serializeProduct(product, { detail: true }) }
  })
)

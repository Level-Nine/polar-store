import { updateProduct, vendorStoreId, assertProductInStore } from '../../../utils/catalog'

/**
 * PATCH/DELETE /api/vendor/products/:id — update / archive own product (Vendor 5).
 * Isolation: 404 when the product isn't in the caller's store.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const storeId = await vendorStoreId(auth.userId)
    await assertProductInStore(id, storeId)

    if (event.method === 'DELETE') {
      await prisma.product.update({ where: { id }, data: { status: 'archived' } })
      await auditFromEvent(event, { action: 'vendor.product.archive', entityType: 'product', entityId: id })
      return { ok: true, id, status: 'archived' }
    }

    const body = await readBody(event)
    const product = await updateProduct(id, body ?? {})
    await auditFromEvent(event, { action: 'vendor.product.update', entityType: 'product', entityId: id })
    return { product: serializeProduct(product, { detail: true }) }
  })
)

import { vendorStoreId, assertProductInStore } from '../../../utils/catalog'

/**
 * POST /api/vendor/inventory/adjust — adjust stock for an own product (Vendor 7).
 * Mirrors the admin adjustment but is scoped to the caller's store.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const storeId = await vendorStoreId(auth.userId)
    const body = await readBody(event)
    const productId = String(body?.product_id ?? '')
    const delta = Math.round(Number(body?.delta ?? 0))
    const reason = String(body?.reason ?? 'manual')

    await assertProductInStore(productId, storeId)
    const product = await prisma.product.findUnique({ where: { id: productId } })
    if (!product) throw notFound('Product not found')
    if (!Number.isFinite(delta) || delta === 0) throw badRequest('delta must be a non-zero integer')
    if (product.stock + delta < 0) throw badRequest('Adjustment would result in negative stock')

    await prisma.product.update({ where: { id: productId }, data: { stock: product.stock + delta } })
    const row = await prisma.inventory.create({
      data: {
        product_id: productId,
        delta,
        quantity_after: product.stock + delta,
        reason,
        note: body?.note ? String(body.note) : null,
        actor_id: auth.userId
      }
    })
    await auditFromEvent(event, { action: 'vendor.inventory.adjust', entityType: 'product', entityId: productId, after: { delta } })
    return { ok: true, ledger: row, new_stock: product.stock + delta }
  })
)

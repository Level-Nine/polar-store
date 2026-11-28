import { auditFromEvent } from '../../../utils/audit'

/**
 * POST /api/admin/inventory/adjust — adjust stock for a product/variant (Admin 6).
 * Applies the delta, records an Inventory ledger row with the resulting
 * quantity, and rejects adjustments that would drive stock negative.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const body = await readBody(event)
    const productId = String(body?.product_id ?? '')
    const variantId = body?.variant_id ? String(body.variant_id) : null
    const delta = Math.round(Number(body?.delta ?? 0))
    const reason = String(body?.reason ?? 'manual')
    const note = body?.note ? String(body.note).slice(0, 500) : null

    if (!productId) throw badRequest('product_id is required')
    if (!Number.isFinite(delta) || delta === 0) throw badRequest('delta must be a non-zero integer')

    const product = await prisma.product.findUnique({ where: { id: productId } })
    if (!product) throw notFound('Product not found')

    let currentStock: number
    if (variantId) {
      const variant = await prisma.productVariant.findUnique({ where: { id: variantId } })
      if (!variant || variant.product_id !== productId) throw notFound('Variant not found')
      currentStock = variant.stock
      if (currentStock + delta < 0) throw badRequest('Adjustment would result in negative stock')
      await prisma.productVariant.update({ where: { id: variantId }, data: { stock: currentStock + delta } })
    } else {
      currentStock = product.stock
      if (currentStock + delta < 0) throw badRequest('Adjustment would result in negative stock')
      await prisma.product.update({ where: { id: productId }, data: { stock: currentStock + delta } })
    }

    const row = await prisma.inventory.create({
      data: {
        product_id: productId,
        variant_id: variantId,
        delta,
        quantity_after: currentStock + delta,
        reason,
        note,
        actor_id: auth.userId
      }
    })
    await auditFromEvent(event, {
      action: 'admin.inventory.adjust',
      entityType: 'product',
      entityId: productId,
      after: { delta, quantity_after: currentStock + delta, reason }
    })

    return { ok: true, ledger: row, new_stock: currentStock + delta }
  })
)

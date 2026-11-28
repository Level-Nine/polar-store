/**
 * DELETE /api/admin/products/:id — archive a product (Admin 4).
 * Soft delete via status=archived so historical orders keep their snapshots.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const product = await prisma.product.findUnique({ where: { id } })
    if (!product) throw notFound('Product not found')

    await prisma.product.update({ where: { id }, data: { status: 'archived' } })
    await auditFromEvent(event, {
      action: 'admin.product.archive',
      entityType: 'product',
      entityId: id,
      before: { status: product.status },
      after: { status: 'archived' }
    })
    return { ok: true, id, status: 'archived' }
  })
)

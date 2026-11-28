import { canTransition, appendStatusEvent } from '../../../../utils/order'

/**
 * POST /api/admin/returns/:id/review — approve/reject a return (Admin 15).
 * On approve+restock, returns items to stock. On the final refund step the
 * linked order is transitioned to refunded (payment refund is a stub).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const action = String(body?.action ?? '')
    if (!['approve', 'reject', 'receive', 'refund'].includes(action)) {
      throw badRequest('action must be approve|reject|receive|refund')
    }

    const ret = await prisma.returnRequest.findUnique({ where: { id }, include: { items: true, order: true } })
    if (!ret) throw notFound('Return not found')

    const statusMap: Record<string, string> = { approve: 'approved', reject: 'rejected', receive: 'received', refund: 'refunded' }
    const updated = await prisma.returnRequest.update({ where: { id }, data: { status: statusMap[action] } })

    // Restock approved+received items when restock=true.
    if (action === 'receive') {
      for (const item of ret.items) {
        if (item.restock && item.order_item_id) {
          const orderItem = await prisma.orderItem.findUnique({ where: { id: item.order_item_id } })
          if (orderItem?.product_id) {
            await prisma.product.update({
              where: { id: orderItem.product_id },
              data: { stock: { increment: item.quantity } }
            })
            const prod = await prisma.product.findUnique({ where: { id: orderItem.product_id } })
            await prisma.inventory.create({
              data: {
                product_id: orderItem.product_id,
                delta: item.quantity,
                quantity_after: prod?.stock ?? 0,
                reason: 'return_restock',
                note: `Return ${id}`,
                actor_id: auth.userId
              }
            })
          }
        }
      }
    }

    // Refund step transitions the order to refunded.
    if (action === 'refund' && canTransition(ret.order.status, 'refunded')) {
      await prisma.order.update({ where: { id: ret.order_id }, data: { status: 'refunded', payment_status: 'refunded' } })
      await appendStatusEvent(ret.order_id, 'refunded', `Return ${id} refunded`, auth.userId)
      await prisma.payment.updateMany({ where: { order_id: ret.order_id }, data: { status: 'refunded' } })
    }

    await auditFromEvent(event, {
      action: `admin.return.${action}`,
      entityType: 'return_request',
      entityId: id,
      before: { status: ret.status },
      after: { status: updated.status }
    })
    return { return: updated }
  })
)

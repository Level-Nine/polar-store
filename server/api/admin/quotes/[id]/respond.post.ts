/**
 * POST /api/admin/quotes/:id/respond — counter-offer / accept / reject (Admin 9).
 * Accept with an agreed price converts the quote into an order (Admin 9 accept
 * path: "quote accept path creates an order with agreed tier pricing").
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const action = String(body?.action ?? 'counter')

    const quote = await prisma.quoteRequest.findUnique({ where: { id }, include: { store: true } })
    if (!quote) throw notFound('Quote not found')

    if (action === 'reject') {
      const updated = await prisma.quoteRequest.update({ where: { id }, data: { status: 'rejected' } })
      await auditFromEvent(event, { action: 'admin.quote.reject', entityType: 'quote', entityId: id })
      return { quote: updated }
    }

    if (action === 'counter') {
      const price = Math.max(0, Math.round(body?.offered_price ?? 0))
      const updated = await prisma.quoteRequest.update({
        where: { id },
        data: { offered_price: price, status: 'countered', expires_at: body?.expires_at ? new Date(body.expires_at) : null }
      })
      await auditFromEvent(event, { action: 'admin.quote.counter', entityType: 'quote', entityId: id, after: { price } })
      return { quote: updated }
    }

    if (action === 'accept') {
      const price = Math.max(0, Math.round(body?.offered_price ?? quote.offered_price ?? 0))
      const product = quote.product_id ? await prisma.product.findUnique({ where: { id: quote.product_id } }) : null
      const unit = price
      const total = unit * quote.quantity
      const order = await prisma.order.create({
        data: {
          number: generateOrderNumber(),
          user_id: quote.user_id,
          store_id: quote.store_id,
          status: 'pending',
          fulfillment: 'delivery',
          subtotal: total,
          total,
          notes: `Wholesale quote ${id}`,
          items: {
            create: [
              {
                product_id: quote.product_id,
                store_id: quote.store_id,
                title: product?.title ?? 'Wholesale quote',
                sku: null,
                quantity: quote.quantity,
                unit_price: unit,
                total
              }
            ]
          }
        },
        include: { items: true }
      })
      await appendStatusEvent(order.id, 'pending', 'Converted from wholesale quote', auth.userId)
      await prisma.quoteRequest.update({ where: { id }, data: { status: 'accepted', offered_price: price } })
      await auditFromEvent(event, { action: 'admin.quote.accept', entityType: 'quote', entityId: id, after: { order_id: order.id } })
      return { quote: { id, status: 'accepted' }, order: serializeOrder(order) }
    }

    throw badRequest('action must be accept|counter|reject')
  })
)

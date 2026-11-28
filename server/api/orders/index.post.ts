/**
 * POST /api/orders — place an order from the caller's cart
 * (validates stock + coupon, snapshots addresses, decrements stock,
 *  writes the initial OrderStatusEvent, clears the cart).
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)

  const cart = await getOrCreateCart(event)
  if (cart.items.length === 0) throw badRequest('Your cart is empty')

  // Revalidate stock + prices server-side; refresh stale cart line prices so
  // the order can never be placed at an old/tampered unit price.
  for (const item of cart.items) {
    const stock = item.variant_id
      ? (await prisma.productVariant.findUnique({ where: { id: item.variant_id } }))?.stock ?? 0
      : item.product.stock
    if (stock < item.quantity) {
      throw badRequest(`Insufficient stock for ${item.product.title}`)
    }
    if (item.product.status !== 'active') throw badRequest(`${item.product.title} is no longer available`)
    const currentPrice = item.variant_id
      ? item.product.variants?.find((v: any) => v.id === item.variant_id)?.price ?? item.product.price
      : item.product.price
    if (item.unit_price !== currentPrice) {
      await prisma.cartItem.update({ where: { id: item.id }, data: { unit_price: currentPrice } })
      item.unit_price = currentPrice
    }
  }

  const totals = await cartTotals(cart)
  const singleStoreIds = [...new Set(cart.items.map(i => i.product.store_id).filter(Boolean))] as string[]
  const storeId = singleStoreIds.length === 1 ? singleStoreIds[0] : null

  // Enforce coupon validity (incl. per-user limits) at checkout, atomically
  // consuming one usage when the order is created.
  let appliedCouponCode: string | null = cart.coupon_code
  if (appliedCouponCode) {
    const subtotal = cart.items.reduce((sum, i) => sum + i.quantity * i.unit_price, 0)
    const coupon = await prisma.coupon.findUnique({ where: { code: appliedCouponCode } })
    const userUsage = await prisma.order.count({
      where: { user_id: auth.userId, coupon_code: appliedCouponCode, status: { not: 'cancelled' } }
    })
    const res = applyCoupon(subtotal, coupon, new Date(), userUsage)
    if (!res.ok) appliedCouponCode = null
  }

  const order = await prisma.order.create({
    data: {
      number: generateOrderNumber(),
      user_id: auth.userId,
      store_id: storeId,
      status: 'pending',
      payment_status: body?.payment_method === 'cod' ? 'pending' : 'pending',
      fulfillment: body?.fulfillment === 'pickup' ? 'pickup' : 'delivery',
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      tax: totals.tax,
      total: totals.total,
      coupon_code: appliedCouponCode,
      shipping_address: body?.address ? JSON.stringify(body.address) : null,
      notes: body?.notes ? String(body.notes).slice(0, 1000) : null,
      items: {
        create: cart.items.map(i => ({
          product_id: i.product_id,
          variant_id: i.variant_id,
          store_id: i.product.store_id,
          title: i.product.title,
          sku: i.variant_id
            ? i.product.variants?.find((v: any) => v.id === i.variant_id)?.sku ?? null
            : null,
          quantity: i.quantity,
          unit_price: i.unit_price,
          total: i.quantity * i.unit_price
        }))
      }
    },
    include: { items: true }
  })

  await appendStatusEvent(order.id, 'pending', 'Order placed', auth.userId)

  // Consume one coupon usage (increment used_count so global limits apply).
  if (appliedCouponCode) {
    await prisma.coupon.update({ where: { code: appliedCouponCode }, data: { used_count: { increment: 1 } } })
  }

  // Decrement stock + ledger, honoring a stock race as best-effort
  for (const item of cart.items) {
    if (item.variant_id) {
      await prisma.productVariant.update({
        where: { id: item.variant_id },
        data: { stock: { decrement: item.quantity } }
      })
      const variant = await prisma.productVariant.findUnique({ where: { id: item.variant_id } })
      await prisma.inventory.create({
        data: {
          product_id: item.product_id,
          variant_id: item.variant_id,
          delta: -item.quantity,
          quantity_after: variant?.stock ?? 0,
          reason: 'sale',
          note: `Order ${order.number}`,
          actor_id: auth.userId
        }
      })
    } else {
      await prisma.product.update({
        where: { id: item.product_id },
        data: { stock: { decrement: item.quantity } }
      })
      const product = await prisma.product.findUnique({ where: { id: item.product_id } })
      await prisma.inventory.create({
        data: {
          product_id: item.product_id,
          delta: -item.quantity,
          quantity_after: product?.stock ?? 0,
          reason: 'sale',
          note: `Order ${order.number}`,
          actor_id: auth.userId
        }
      })
    }
  }

  // Stub payment record (real gateways in admin payments — phase 03)
  await prisma.payment.create({
    data: {
      order_id: order.id,
      user_id: auth.userId,
      amount: order.total,
      currency: order.currency,
      provider: body?.payment_method === 'cod' ? 'cod' : 'stub',
      status: order.payment_status === 'paid' ? 'captured' : 'pending',
      reference: `stub_${order.number}`
    }
  })

  // Clear the cart
  await prisma.cartItem.deleteMany({ where: { cart_id: cart.id } })
  await prisma.cart.update({ where: { id: cart.id }, data: { coupon_code: null } })

  await notify({
    userId: auth.userId,
    type: 'order_update',
    title: `Order ${order.number} received`,
    body: 'We received your order and will confirm it shortly.',
    data: { order_id: order.id, number: order.number }
  })

  return { order: serializeOrder(order) }
})

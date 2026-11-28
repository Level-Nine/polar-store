import type { H3Event } from 'h3'
import { getCookie, setCookie } from 'h3'
import { prisma } from './db'
import { GUEST_COOKIE } from './security'
import { badRequest, notFound } from './errors'
import { applyCoupon, quoteTotals, type Totals } from './pricing'

export interface CartWithItems {
  id: string
  user_id: string | null
  session_id: string | null
  coupon_code: string | null
  items: any[]
}

/** Stable guest id (cookie) — used for anonymous carts. */
export function guestId(event: H3Event): string {
  let sid = getCookie(event, GUEST_COOKIE)
  if (!sid) {
    sid = `g_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
    setCookie(event, GUEST_COOKIE, sid, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
  }
  return sid
}

const cartInclude = {
  items: {
    orderBy: { created_at: 'asc' as const },
    include: { product: { include: { images: { orderBy: { position: 'asc' as const }, take: 1 }, store: true } } }
  }
}

/** Fetch the caller's cart (user-keyed when authed, guest-cookie keyed otherwise). */
export async function getOrCreateCart(event: H3Event): Promise<CartWithItems> {
  const auth = event.context.auth as { userId: string } | undefined
  if (auth?.userId) {
    const existing = await prisma.cart.findUnique({ where: { user_id: auth.userId }, include: cartInclude })
    if (existing) return existing
    // adopt a guest cart on first authenticated access
    const guestSid = getCookie(event, GUEST_COOKIE)
    const guestCart = guestSid ? await prisma.cart.findUnique({ where: { session_id: guestSid }, include: cartInclude }) : null
    if (guestCart) {
      await prisma.cart.update({ where: { id: guestCart.id }, data: { user_id: auth.userId, session_id: null } })
      return (await prisma.cart.findUnique({ where: { user_id: auth.userId }, include: cartInclude }))!
    }
    return prisma.cart.create({ data: { user_id: auth.userId }, include: cartInclude })
  }
  const sid = guestId(event)
  const existing = await prisma.cart.findUnique({ where: { session_id: sid }, include: cartInclude })
  if (existing) return existing
  return prisma.cart.create({ data: { session_id: sid }, include: cartInclude })
}

export async function addCartItem(
  event: H3Event,
  input: { productId: string; variantId?: string | null; quantity?: number }
) {
  const quantity = Math.max(1, Math.floor(input.quantity ?? 1))
  const product = await prisma.product.findUnique({
    where: { id: input.productId },
    include: { variants: true }
  })
  if (!product || product.status !== 'active') throw notFound('Product not found')
  const variant = input.variantId ? product.variants.find(v => v.id === input.variantId) : null
  if (input.variantId && !variant) throw notFound('Variant not found')
  const stock = variant ? variant.stock : product.stock
  if (stock < quantity) throw badRequest('Insufficient stock')
  if (product.min_order_qty > quantity) throw badRequest(`Minimum order quantity is ${product.min_order_qty}`)

  const cart = await getOrCreateCart(event)
  const unitPrice = variant?.price ?? product.price
  const existing = cart.items.find(
    i => i.product_id === product.id && (i.variant_id ?? null) === (input.variantId ?? null)
  )
  if (existing) {
    const nextQty = existing.quantity + quantity
    if (stock < nextQty) throw badRequest('Insufficient stock')
    await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: nextQty, unit_price: unitPrice } })
  } else {
    await prisma.cartItem.create({
      data: {
        cart_id: cart.id,
        product_id: product.id,
        variant_id: input.variantId ?? null,
        quantity,
        unit_price: unitPrice
      }
    })
  }
  return getCartPayload(event)
}

export async function updateCartItem(event: H3Event, itemId: string, quantity: number) {
  const cart = await getOrCreateCart(event)
  const item = cart.items.find(i => i.id === itemId)
  if (!item) throw notFound('Cart item not found')
  if (quantity < 1) {
    await prisma.cartItem.delete({ where: { id: itemId } })
  } else {
    const stock = item.variant_id
      ? (await prisma.productVariant.findUnique({ where: { id: item.variant_id } }))?.stock ?? 0
      : item.product.stock
    if (stock < quantity) throw badRequest('Insufficient stock')
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } })
  }
  return getCartPayload(event)
}

export async function removeCartItem(event: H3Event, itemId: string) {
  const cart = await getOrCreateCart(event)
  const item = cart.items.find(i => i.id === itemId)
  if (!item) throw notFound('Cart item not found')
  await prisma.cartItem.delete({ where: { id: itemId } })
  return getCartPayload(event)
}

/** How many orders the given user has already consumed this coupon code on. */
async function couponUserUsage(code: string, userId: string | null | undefined): Promise<number> {
  if (!userId) return 0
  return prisma.order.count({ where: { user_id: userId, coupon_code: code, status: { not: 'cancelled' } } })
}

/**
 * Compute totals for a cart (coupon, shipping, tax hook).
 * Prices are re-validated against the live catalog at quote time so a stale
 * cart row can never be used to purchase at an old (or tampered) price.
 */
export async function cartTotals(cart: CartWithItems): Promise<Totals> {
  // Re-price every line from current product/variant data (server-side truth).
  const freshPrices = await currentLinePrices(cart.items)
  const lines = cart.items.map((i, idx) => ({
    productId: i.product_id,
    variantId: i.variant_id,
    quantity: i.quantity,
    unitPrice: freshPrices[idx] ?? i.unit_price
  }))
  const subtotal = lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0)
  let coupon = null as any
  let userUsage = 0
  if (cart.coupon_code) {
    coupon = await prisma.coupon.findUnique({ where: { code: cart.coupon_code } })
    userUsage = await couponUserUsage(cart.coupon_code, cart.user_id)
  }
  const res = applyCoupon(subtotal, coupon, new Date(), userUsage)
  return quoteTotals({
    subtotal,
    couponDiscount: res.ok ? res.discount ?? 0 : 0,
    freeShipping: res.ok ? !!res.freeShipping : false
  })
}

/** Resolve the authoritative unit price for each cart line right now. */
async function currentLinePrices(items: any[]): Promise<number[]> {
  const productIds = [...new Set(items.map(i => i.product_id).filter(Boolean))] as string[]
  const variantIds = [...new Set(items.map(i => i.variant_id).filter(Boolean))] as string[]
  const [products, variants] = await Promise.all([
    prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, price: true } }),
    variantIds.length
      ? prisma.productVariant.findMany({ where: { id: { in: variantIds } }, select: { id: true, price: true, product_id: true } })
      : Promise.resolve([] as any[])
  ])
  const productById = new Map(products.map(p => [p.id, p.price]))
  const variantById = new Map(variants.map(v => [v.id, v.price]))
  return items.map(i => (i.variant_id ? variantById.get(i.variant_id) : undefined) ?? productById.get(i.product_id) ?? i.unit_price)
}

/** Full cart payload returned by every cart endpoint. */
export async function getCartPayload(event: H3Event) {
  const cart = await getOrCreateCart(event)
  const totals = await cartTotals(cart)
  return {
    id: cart.id,
    coupon_code: cart.coupon_code,
    count: cart.items.reduce((n, i) => n + i.quantity, 0),
    items: cart.items.map(i => ({
      id: i.id,
      product_id: i.product_id,
      variant_id: i.variant_id,
      quantity: i.quantity,
      unit_price: i.unit_price,
      line_total: i.quantity * i.unit_price,
      product: {
        id: i.product.id,
        slug: i.product.slug,
        title: i.product.title,
        stock: i.product.stock,
        image: i.product.images?.[0]?.url ?? null,
        store: i.product.store ? { id: i.product.store.id, name: i.product.store.name } : null
      }
    })),
    totals
  }
}


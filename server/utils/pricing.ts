/**
 * Shared pricing engine — used by cart, checkout, chat cart intents,
 * wholesale tiers, coupons and (from phase 04) tax. All money in minor units.
 */

export interface PriceLine {
  productId: string
  variantId?: string | null
  quantity: number
  unitPrice: number
}

export interface CouponLike {
  id: string
  code: string
  kind: string // percent | fixed | free_shipping
  value: number
  min_subtotal?: number | null
  usage_limit?: number | null
  used_count: number
  per_user_limit?: number | null
  status: string
  starts_at?: Date | null
  ends_at?: Date | null
}

export interface CouponResult {
  ok: boolean
  reason?: string
  discount?: number
  freeShipping?: boolean
}

export function lineTotal(line: { quantity: number; unitPrice: number }): number {
  return Math.max(0, line.quantity) * Math.max(0, line.unitPrice)
}

export function computeSubtotal(lines: PriceLine[]): number {
  return lines.reduce((sum, l) => sum + lineTotal(l), 0)
}

/** Resolve the effective unit price for a quantity (wholesale volume tiers). */
export function tierPriceFor(
  basePrice: number,
  tiers: { min_qty: number; max_qty?: number | null; price: number }[],
  quantity: number
): number {
  const match = tiers
    .filter(t => quantity >= t.min_qty && (t.max_qty == null || quantity <= t.max_qty))
    .sort((a, b) => b.min_qty - a.min_qty)[0]
  return match ? match.price : basePrice
}

/**
 * Validate a coupon against a subtotal. Returns a structured result (never throws).
 * `userUsage` is how many times the caller has already consumed this coupon —
 * used to enforce `per_user_limit` server-side at both attach and checkout time.
 */
export function applyCoupon(
  subtotal: number,
  coupon: CouponLike | null | undefined,
  now: Date = new Date(),
  userUsage = 0
): CouponResult {
  if (!coupon) return { ok: false, reason: 'not_found' }
  if (coupon.status !== 'active') return { ok: false, reason: 'disabled' }
  if (coupon.starts_at && coupon.starts_at > now) return { ok: false, reason: 'not_started' }
  if (coupon.ends_at && coupon.ends_at < now) return { ok: false, reason: 'expired' }
  if (coupon.usage_limit != null && coupon.used_count >= coupon.usage_limit) return { ok: false, reason: 'usage_limit' }
  if (coupon.per_user_limit != null && userUsage >= coupon.per_user_limit) return { ok: false, reason: 'per_user_limit' }
  if (coupon.min_subtotal != null && subtotal < coupon.min_subtotal) return { ok: false, reason: 'min_subtotal' }

  if (coupon.kind === 'free_shipping') return { ok: true, discount: 0, freeShipping: true }
  if (coupon.kind === 'percent') {
    const discount = Math.round((subtotal * Math.min(100, Math.max(0, coupon.value))) / 100)
    return { ok: true, discount: Math.min(discount, subtotal) }
  }
  if (coupon.kind === 'fixed') {
    return { ok: true, discount: Math.min(coupon.value, subtotal) }
  }
  return { ok: false, reason: 'unsupported_kind' }
}

export interface TotalsInput {
  subtotal: number
  couponDiscount?: number
  freeShipping?: boolean
  taxRate?: number // 0..1 — phase 04 wires real rates
  shippingBase?: number
}

export interface Totals {
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
}

// Flat rate in minor units
export const DEFAULT_SHIPPING = 500
export const FREE_SHIPPING_THRESHOLD = 5000

export function quoteTotals(input: TotalsInput): Totals {
  const subtotal = Math.max(0, input.subtotal)
  const discount = Math.min(input.couponDiscount ?? 0, subtotal)
  const net = subtotal - discount
  let shipping = input.freeShipping ? 0 : (input.shippingBase ?? (net >= FREE_SHIPPING_THRESHOLD ? 0 : DEFAULT_SHIPPING))
  if (net === 0) shipping = 0
  const tax = Math.round(net * (input.taxRate ?? 0))
  return { subtotal, discount, shipping, tax, total: net + shipping + tax }
}

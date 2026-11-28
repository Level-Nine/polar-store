import type { H3Event } from 'h3'
import { prisma } from './db'
import { notFound, badRequest } from './errors'
import { serializeOrder } from './serializers'

/** Human-readable order number: SF-YYMMDD-XXXX */
export function generateOrderNumber(): string {
  const d = new Date()
  const y = String(d.getFullYear()).slice(2)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `SF-${y}${m}${day}-${rand}`
}

/** Allowed status transitions (single source of truth for client + admin + vendor). */
export const ORDER_TRANSITIONS: Record<string, string[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: []
}

export function canTransition(from: string, to: string): boolean {
  return (ORDER_TRANSITIONS[from] ?? []).includes(to)
}

export async function appendStatusEvent(orderId: string, status: string, note?: string, actorId?: string | null) {
  return prisma.orderStatusEvent.create({
    data: { order_id: orderId, status, note: note ?? null, actor_id: actorId ?? null }
  })
}

/** List the caller's orders (newest first). */
export async function listUserOrders(userId: string, page: { skip: number; take: number }) {
  const where = { user_id: userId }
  const [total, rows] = await Promise.all([
    prisma.order.count({ where }),
    prisma.order.findMany({
      where,
      orderBy: { placed_at: 'desc' },
      skip: page.skip,
      take: page.take,
      include: { items: true, statusEvents: { orderBy: { created_at: 'desc' }, take: 5 } }
    })
  ])
  return { total, orders: rows.map(serializeOrder) }
}

/** Fetch one order ensuring it belongs to the caller (admins pass force=true). */
export async function getOrderForUser(orderId: string, userId: string | null, force = false) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, statusEvents: { orderBy: { created_at: 'asc' } }, payments: true }
  })
  if (!order) throw notFound('Order not found')
  if (!force && (!userId || order.user_id !== userId)) throw notFound('Order not found')
  return order
}

/** Cancel an order (owner or staff) — validates the transition. */
export async function cancelOrder(orderId: string, actorId: string | null, note?: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } })
  if (!order) throw notFound('Order not found')
  if (!canTransition(order.status, 'cancelled')) {
    throw badRequest(`Cannot cancel an order in status "${order.status}"`)
  }
  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: 'cancelled', updated_at: new Date() },
    include: { items: true, statusEvents: { orderBy: { created_at: 'asc' } } }
  })
  await appendStatusEvent(orderId, 'cancelled', note ?? 'Cancelled by customer', actorId)
  return updated
}

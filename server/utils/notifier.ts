import { prisma } from './db'

export interface NotifyInput {
  userId: string
  type: string
  title: string
  body?: string
  data?: Record<string, unknown>
  channel?: 'in_app' | 'email' | 'sms' | 'push'
}

/**
 * Central notification writer — used by every portal (orders, low stock,
 * payouts, chat, broadcasts, content). Email/SMS/push are outbox stubs until
 * phase 11 wires providers; rows land in Notification either way.
 */
export async function notify(input: NotifyInput) {
  return prisma.notification.create({
    data: {
      user_id: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      data: input.data ? JSON.stringify(input.data) : null,
      channel: input.channel ?? 'in_app'
    }
  })
}

/** Fan-out helper (broadcasts, order status to many actors). */
export async function notifyMany(userIds: string[], input: Omit<NotifyInput, 'userId'>) {
  if (userIds.length === 0) return 0
  const rows = userIds.map(userId => ({
    user_id: userId,
    type: input.type,
    title: input.title,
    body: input.body ?? null,
    data: input.data ? JSON.stringify(input.data) : null,
    channel: input.channel ?? 'in_app'
  }))
  const res = await prisma.notification.createMany({ data: rows })
  return res.count
}

export async function markNotificationRead(id: string, userId: string) {
  const n = await prisma.notification.findUnique({ where: { id } })
  if (!n || n.user_id !== userId) return null
  return prisma.notification.update({
    where: { id },
    data: { read_at: n.read_at ?? new Date() }
  })
}

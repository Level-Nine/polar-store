import type { H3Event } from 'h3'
import { prisma } from './db'

export interface AuditInput {
  action: string
  actorId?: string | null
  actorEmail?: string | null
  entityType?: string | null
  entityId?: string | null
  before?: unknown
  after?: unknown
  ip?: string | null
  userAgent?: string | null
}

/** Write an audit entry (enables Admin 26, Vendor 19, Super Admin 13). */
export async function logAudit(input: AuditInput) {
  return prisma.auditLog.create({
    data: {
      action: input.action,
      actor_id: input.actorId ?? null,
      actor_email: input.actorEmail ?? null,
      entity_type: input.entityType ?? null,
      entity_id: input.entityId ?? null,
      before: input.before === undefined ? null : JSON.stringify(input.before),
      after: input.after === undefined ? null : JSON.stringify(input.after),
      ip: input.ip ?? null,
      user_agent: input.userAgent ?? null
    }
  })
}

/** Extract client IP from proxy-aware headers (Cloudflare sets CF-Connecting-IP). */
export function clientIp(event: H3Event): string | null {
  const headers = event.node.req.headers
  return (
    (headers['cf-connecting-ip'] as string) ||
    (headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    (headers['x-real-ip'] as string) ||
    event.node.req.socket.remoteAddress ||
    null
  )
}

/** logAudit() variant that pulls actor + ip straight from the request. */
export async function auditFromEvent(
  event: H3Event,
  input: Omit<AuditInput, 'ip' | 'userAgent' | 'actorId' | 'actorEmail'> &
    Partial<Pick<AuditInput, 'actorId' | 'actorEmail'>>
) {
  const auth = event.context.auth as { userId: string; email: string } | undefined
  return logAudit({
    ...input,
    actorId: input.actorId ?? auth?.userId ?? null,
    actorEmail: input.actorEmail ?? auth?.email ?? null,
    ip: clientIp(event),
    userAgent: (event.node.req.headers['user-agent'] as string) ?? null
  })
}

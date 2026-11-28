import { prisma } from './db'
import { forbidden, notFound } from './errors'

/**
 * Affiliate helpers (phase 08). Approval gate: a pending affiliate is refused
 * (403) until an admin flips status → approved (task 4.7).
 */

export async function getAffiliate(userId: string) {
  return prisma.affiliate.findUnique({ where: { user_id: userId } })
}

export async function requireApprovedAffiliate(auth: { userId: string }) {
  const affiliate = await prisma.affiliate.findUnique({ where: { user_id: auth.userId } })
  if (!affiliate) throw notFound('No affiliate account')
  if (affiliate.status !== 'approved') throw forbidden('Affiliate account not approved')
  return affiliate
}

/** Generate a short unique link token. */
export function newLinkToken(): string {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6)
}

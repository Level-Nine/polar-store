import { prisma } from './db'
import { forbidden, notFound } from './errors'

/**
 * Courier helpers (phase 07). Every courier route resolves the caller's
 * CourierProfile and enforces the approval gate (unapproved → 403).
 */

export interface CourierAuth {
  userId: string
  email: string
  roles: string[]
}

/** Load the caller's courier profile; throws 403 when not approved. */
export async function requireApprovedCourier(auth: CourierAuth) {
  const profile = await prisma.courierProfile.findUnique({ where: { user_id: auth.userId } })
  if (!profile) throw notFound('No courier profile')
  if (profile.status !== 'approved') throw forbidden('Courier account not approved')
  return profile
}

/** Load the caller's courier profile regardless of status (for status views). */
export async function getCourierProfile(userId: string) {
  return prisma.courierProfile.findUnique({ where: { user_id: userId } })
}

/** Resolve courier id or throw 404. */
export async function requireCourierId(userId: string): Promise<string> {
  const profile = await prisma.courierProfile.findUnique({ where: { user_id: userId } })
  if (!profile) throw notFound('No courier profile')
  return profile.id
}

/** Allowed delivery assignment transitions. */
export const ASSIGNMENT_TRANSITIONS: Record<string, string[]> = {
  offered: ['accepted', 'declined'],
  accepted: ['picked_up', 'declined'],
  picked_up: ['in_transit', 'failed'],
  in_transit: ['delivered', 'failed'],
  delivered: [],
  declined: [],
  failed: []
}

export function canAssignmentTransition(from: string, to: string): boolean {
  return (ASSIGNMENT_TRANSITIONS[from] ?? []).includes(to)
}

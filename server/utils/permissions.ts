import { prisma } from './db'
import { forbidden } from './errors'

/**
 * Staff permission helpers (Admin 2). Permissions are stored on StaffAccount
 * as a JSON array of dotted strings ("orders.view", "products.edit", ...).
 * Admins/super_admins implicitly hold every permission; granular checks apply
 * only to non-admin staff who have a StaffAccount row.
 */

export interface StaffContext {
  userId: string
  roles: string[]
  permissions: string[]
  active: boolean
}

/** Resolve the caller's staff profile (null when the user has no StaffAccount). */
export async function getStaffAccount(userId: string) {
  return prisma.staffAccount.findUnique({ where: { user_id: userId } })
}

/** Parse the JSON permissions column into a string array. */
export function parsePermissions(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(p => typeof p === 'string') : []
  } catch {
    return []
  }
}

/**
 * Assert the caller may perform `permission`. Super admins and classic
 * admins pass always. Other staff must have an active StaffAccount whose
 * permissions include the string (or "*").
 */
export async function requirePermission(
  auth: { userId: string; roles: string[] } | null,
  permission: string
): Promise<void> {
  if (!auth) throw forbidden('Authentication required')
  if (auth.roles.includes('super_admin') || auth.roles.includes('admin')) return
  const staff = await getStaffAccount(auth.userId)
  if (!staff || !staff.active) throw forbidden('Staff account inactive')
  const perms = parsePermissions(staff.permissions)
  if (perms.includes('*') || perms.includes(permission)) return
  throw forbidden(`Missing permission: ${permission}`)
}

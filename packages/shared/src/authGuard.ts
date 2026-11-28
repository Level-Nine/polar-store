import { defineNuxtRouteMiddleware, navigateTo } from '#imports'
import { useAuth } from '../composables/useAuth'

/**
 * Shared route guard used by every portal app's `app/middleware/auth.ts`:
 *
 *   export default createAuthGuard()              // any signed-in user
 *   export default createAuthGuard('admin')       // admin portal
 *   export default createAuthGuard('super_admin') // super-admin portal
 *
 * Anonymous visitors are sent to `/login?next=…`. Signed-in users without the
 * required role are bounced back to `/login?forbidden=…` so the portal login
 * page can explain the mismatch. (The API enforces the same rules
 * authoritatively via `requireRole(...)` — this is UX, not security.)
 */
export function createAuthGuard(...roles: string[]) {
  return defineNuxtRouteMiddleware(async to => {
    const { user, ensureLoaded } = useAuth()
    await ensureLoaded()
    const next = encodeURIComponent(to.fullPath)

    if (!user.value) {
      return navigateTo(`/login?next=${next}`)
    }
    if (roles.length > 0 && !roles.some(r => (user.value!.roles ?? []).includes(r))) {
      return navigateTo(`/login?forbidden=${roles.join(',')}&next=${next}`)
    }
  })
}

/**
 * RBAC smoke route (task 1.3 acceptance): guarded by requireRole('admin').
 * Customer session → 403; admin session → 200. Real admin routes arrive in phase 03.
 */
export default defineEventHandler(event =>
  requireRole('admin')(event, () => {
    const auth = getAuth(event)
    return { ok: true, as: auth?.email, roles: auth?.roles ?? [] }
  })
)

# Super Admin portal

The portal runs at `apps/super_admin` and uses the shared Nitro API in `server/`.
Its overview, tenant, plan, operations, audit, and settings screens call
`/api/super/**`; the app proxy forwards those requests to the shared API.

## Protected sign-in

Platform owners sign in through `POST /api/auth/admin/login`, not the regular
customer login. First-time sign-in enrolls an authenticator (TOTP); subsequent
sign-ins require the 6-digit code. The shared admin login lockout, IP allowlist,
and session timeout controls also apply. Super Admin API handlers independently
require the `super_admin` role. Never store provider credentials in platform
settings; deployment secrets belong in the environment/secret manager.

## Implemented controls

- Tenant listing/search/filter, status changes, owner session revocation on
  suspension/termination, and plan assignment.
- Subscription plan create/update/archive, tenant counts, and basic MRR/ARR and
  marketplace GMV/order/user metrics.
- Cross-tenant courier/affiliate review queues and status changes.
- Allowlisted global non-secret settings and platform-wide audit browsing.

This is an incremental portal slice, not completion of every item in Phase 09.
See `rules/agent/09_super_admin_side.md` → **Deviations** for deferred work and
acceptance criteria that still need implementation.

# Phase 09 — Super Admin (Platform Owner)

**Goal / DoD:** the SaaS platform owner can manage tenants (stores), platform subscriptions/billing, global settings, platform-level AI, courier/affiliate oversight, trust & safety, infra/security ops, developer platform, BI and platform financials.

**Dependencies:** all prior phases (01–08) — super admin layers over every existing side.

**Spec coverage:** `rules/complete_features.txt` → **PART I (Super Admin), sections 1–20 + PART VII (UI/UX) section 6.15 — 21 sections total.**

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- No super-admin routes yet — create `server/api/super/` route group + `app/pages/super/` pages, guarded by `requireRole("super_admin")` (role seeded in phase 01).
- Tenant = `Store` (owner linked in phase 01); vendors/couriers/affiliates/admins all exist as `User` roles with management pipelines from phases 03–08.

## Tasks

- [ ] **9.1 Authentication & security (Super Admin 1)** — separate high-security login (mandatory 2FA + recovery codes), IP allowlist, session timeout, active sessions + force logout, login history, lockout, impersonate-admin (audited).
  - Accept: super-admin routes reject plain `admin` role (403).
  - Cloudflare: the super-admin console is fronted by **Cloudflare Access** (SSO + 2FA + device posture) per the 6-role policy (phase 11.10).
- [ ] **9.2 Platform staff & role management (Super Admin 2)** — platform staff accounts, role templates distinct from store roles, permission audit, staff activity log (`AuditLog` scoped platform-wide).
- [ ] **9.3 Tenant (store) management (Super Admin 3)** — store list/detail, approve/suspend/activate, plan assignment, feature flags per tenant, merge/close tenant, tenant activity timeline.
  - Accept: suspending a store hides it and blocks its vendor logins (isolation test).
- [ ] **9.4 Subscription plans & billing (Super Admin 4)** — plan CRUD (limits: products, staff, storage, AI credits), tenant subscription state (trial/active/past-due/cancelled), invoice records, upgrade/downgrade with proration stub, revenue metrics.
  - Cloudflare: per-tenant usage from **Analytics Engine** drives metered billing (phase 11.8); quota ceilings per task 11.19.
- [ ] **9.5 Platform-wide analytics (Super Admin 5)** — MRR/ARR, tenant growth, GMV, orders across tenants, churn, cohort table, CSV export, date-range compare.
  - UI: super-admin home = platform stat cards, live routing queue, system alerts (UI 7.5) on the phase 01 component library.
  - Cloudflare: platform telemetry joined with **Analytics Engine** datasets (phase 11.8).
- [ ] **9.6 Platform configuration & global settings (Super Admin 6)** — global key/value settings (branding, signups open/closed, default currency/language, feature master-switches), audit on change.
- [ ] **9.7 AI platform management (Super Admin 7)** — provider config (keys, models) shared by search/image/chatbot, global usage quotas + cost monitoring per tenant, rate limits, fallback provider, kill switch.
  - Accept: disabling AI via kill switch makes client chatbot/search return graceful "unavailable" response.
  - Cloudflare: **AI Gateway** is the control plane — provider routing, per-tenant caching/rate limits, unified spend observability; Workers AI invoked via the `ai` binding (tasks 11.14); keys in **Secrets Store** (11.11).
- [ ] **9.8 Marketplace-wide courier oversight (Super Admin 8)** — courier company list, approve/deactivate, SLA metrics across tenants, insurance/compliance doc status, platform-wide incident log.
- [ ] **9.9 Marketplace-wide affiliate oversight (Super Admin 9)** — cross-tenant affiliate registry, fraud dashboard (velocity, self-click), program policy defaults, global payout reserve review.
- [ ] **9.10 Trust, safety & compliance (Super Admin 10)** — prohibited-goods policy engine, KYC/KYB queue for tenants, sanctions-screening stub, dispute escalation intake, legal hold flags.
- [ ] **9.11 Support escalation (Super Admin 11)** — escalated ticket queue (from admin SLA breach), platform-level resolution, tenant-attributed issues, response-time report.
- [ ] **9.12 System infrastructure & monitoring (Super Admin 12)** — health dashboard (db latency, error rate, uptime), background job registry, storage/bandwidth per tenant, incident timeline, status-page feed.
- [ ] **9.13 Security operations (Super Admin 13)** — global audit browser (all actors), SIEM-style alert rules (mass export, privilege change), IP/bot blocklists, secrets rotation checklist, penetration-test log stub.
  - Cloudflare: **Security Analytics Dashboard** + **Log Explorer** saved queries are part of security ops (phase 11.12); Cloudflare **Audit Logs** retained 18 months.
- [ ] **9.14 API, integrations & developer platform (Super Admin 14)** — platform API keys (scoped: read/write, rate), OAuth-ish app registry stub, webhook catalog, developer docs page, sandbox mode flag, usage metering.
- [ ] **9.15 Platform content & marketing (Super Admin 15)** — platform landing/blog pages (reuse `Article` scoped to platform), SEO for platform site, referral-to-signup campaigns, announcement banner across tenants.
- [ ] **9.16 Data governance & BI (Super Admin 16)** — data export jobs (tenant, global), retention policy config, PII field registry, anonymization job stub, warehouse/BI connector stub.
- [ ] **9.17 Localization & global expansion (Super Admin 17)** — supported-language registry, per-tenant language enablement, regional payment/currency matrix, tax-region availability map.
- [ ] **9.18 Platform change management (Super Admin 18)** — release notes, changelog, staged rollout flag ( % of tenants), feature-flag kill history, maintenance-window scheduler.
- [ ] **9.19 Financial operations (Super Admin 19)** — platform revenue ledger (subscriptions + commissions), payout batches to vendors/couriers/affiliates (executes ledgers from phases 06/07/08), refunds at platform level, reconciliation report, tax remittance stub.
  - Accept: executing a payout batch flips commission/payout states + writes audit entries.
- [ ] **9.20 Platform settings & preferences (Super Admin 20)** — super-admin profile, 2FA/recovery management, notification prefs, session policy, data export, danger-zone actions (factory reset in test env only).
  - UI: super-admin FAB — quick broadcast / jump to routing queue (UI 5.5) on the shared FAB (task 2.18); the broadcast composer reuses the chat channels from task 2.17 (UI 4.20).
- [ ] **9.21 Group-buy oversight (UI 6.15)** — platform console over all tenants: active batch monitor (store, participants, value, time remaining), fraud checks (join velocity, self-join patterns), force-close + refund trigger, failed-batch report, program health metrics.
  - Accept: force-closing an unmet batch runs the same refund path as task 2.19; the batch list spans all stores; a non-super-admin role gets 403.

## Tests

- New: `tests/super_admin.test.ts` (RBAC 403 for admin, tenant suspend cascade), `tests/super_admin_billing.test.ts` (plans, revenue), `tests/super_admin_ops.test.ts` (AI kill switch, payout batches, audit browser, group-buy oversight + force-close refund).
- Run: `npm run test` green before phase 10.

## Deviations

- Implemented the first usable shared-backend slice: dedicated TOTP sign-in is required for super-admin accounts; tenant search/status/plan assignment, plan CRUD/status, basic platform metrics, allowlisted global settings, audit browsing, courier/affiliate review, and read-only open-ticket queue are wired to Prisma and super-admin-only endpoints.
- Phase 09 remains **pending**. Task 9.1 lacks recovery codes, hardware keys/SSO, a super-admin-specific IP allowlist, active-session UI/revocation, impersonation, and a break-glass workflow. Shared admin login controls are reused rather than duplicated.
- Tasks 9.2, 9.10, 9.14–9.18, and 9.20 are deferred: no platform staff/role builder, trust-and-safety/KYC/disputes, API-key/OAuth/webhook developer portal, platform content/campaign tools, data governance/export/warehouse, localization matrix, release/change management, or profile/session/danger-zone controls.
- Tasks 9.3–9.6, 9.8–9.9, 9.11–9.13, and 9.19 are partial: no tenant merge/offboarding/feature-flag enforcement or usage/SLA health, invoices/proration/dunning/refunds, cohort/churn/CSV reports, courier SLA/compliance/incident tools, affiliate fraud/reserve tools, ticket resolution/escalation reporting, infrastructure/job telemetry, SIEM alert rules/blocklists, or payout-batch execution/reconciliation.
- Task 9.7 currently saves a non-secret `ai_enabled` setting only; chatbot/search endpoints do not yet enforce the kill switch, and provider config, quota/cost telemetry, rate limits and fallback routing are deferred.
- Task 9.21 is deferred: no GroupBuy/Batch Prisma model or customer refund path exists in the checked-in shared schema, so no cross-tenant batch monitor/force-close route was invented.
- The requested implementation was started despite prerequisite phases 03–08 still being pending in the master plan. Phase 09 must not be marked done until those prerequisites and all above acceptance criteria are satisfied.

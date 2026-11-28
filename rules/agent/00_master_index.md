# 00 — Master Index: Agent Execution Plan

> **New here?** Start at `rules/agent/start_here.md` — the entry point that explains the documents, rules, and first five actions.

**Project:** store_front — Nuxt 3 multi-vendor e-commerce marketplace
**Spec source of truth:** `rules/complete_features.txt` (182 sections, 8 parts)
**This plan:** this index + 11 phase files (`01`–`11`) in `rules/agent/`. Execute top to bottom.
**Infrastructure reference:** `rules/cloudflare_architecture.md` (Cloudflare + Hyperdrive architecture — read before phase 11).

---

## How the agent uses this plan

1. Work through the phase files **in the order of the table below**. Do not start phase N+1 until phase N's tasks are checked off and its tests pass.
2. For each phase, read its file fully, then read the **Spec Coverage** sections in `rules/complete_features.txt` — those numbered sections are the requirements.
3. Mark each task `- [x]` when finished. Set the phase **Status** to ☑ when its Definition of Done is met.
4. If a spec item is impossible, ambiguous, or intentionally skipped (e.g. "(if applicable)"), record it in that phase file under `## Deviations` with a reason — never silently drop it.

## Checkpoint protocol — `checkpoint.json`

`checkpoint.json` at the project root is the **cached state of the project**: everything that has been created (files, API routes, Prisma models), phase statuses, standing decisions, known gaps and the next step. Its purpose is that agents **do not re-read or re-scan the whole project** on every turn.

- **Before work:** read `checkpoint.json` → this index → only the phase file and spec sections you need. Spot-check individual files only when your change depends on their content.
- **After every change, update `checkpoint.json` in the same turn:**
  - new / changed / deleted files → `created` (or `retired`)
  - new endpoints → `api`
  - task completed → `phases[].lastCompletedTask`; phase Done → `phases[].status: "done"`
  - unresolved problems → `knownGaps`
  - always refresh `nextUp`, `updatedAt` and `updatedBy`
- **Source of truth:** the Status column of the execution table below governs phases; `checkpoint.json` → `phases` mirrors it. Keep them identical — never let the two disagree.

## Global conventions (match the existing codebase)

- **Stack:** Nuxt 3 (Vue 3, TypeScript, Nitro server engine) — `nuxt.config.ts` at the root, app in `app/` (`app.vue`, `pages/`, `components/`, `composables/`, `layouts/`, `middleware/`, `utils/`), server in `server/` (Nitro).
- **Endpoints:** file-based Nitro routes — one directory per feature area under `server/api/<feature>/` (`auth`, `catalog`, `cart`, `orders`, `admin`, `vendor`, …), auto-registered by the framework. JSON APIs under `/api/...`; pages rendered by file-based routing in `app/pages/`.
- **Models:** Prisma schema in `prisma/schema.prisma`; every new model is added there and applied with a migration (`npx prisma migrate dev`); typed client imported from `@prisma/client`.
- **Business logic:** `server/utils/` for server-side services (pattern: `cart`, `order`, `pricing`, `notifier`, `audit`, `serializers`); shared client helpers in `app/composables/` (`useCart`, `useOrder`, `usePricing`) and `app/utils/` (`money`, `pagination`, `security`, `time`, `validation`).
- **Auth:** session cookie + JWT via `/api/auth/*` (Nitro handlers in `server/api/auth/`); role checks via the `requireRole(...)` helpers introduced in phase 01, backed by `server/middleware/` for cross-cutting guards.
- **UI kit:** shared design system from phase 01 (tasks 1.9–1.12) — design tokens, glass components, nav shell, shared FAB, status pills — lives in `app/assets/` (`store.css`) + `app/components/` + `app/layouts/`; every portal reuses it. No per-portal redesigns.
- **Tests:** Vitest + `@nuxt/test-utils` — files in `tests/**/*.test.ts`, shared fixtures in `tests/setup.ts` (config: `vitest.config.ts`).
- **Seed data = TEST data only:** `scripts/seed_grocery.ts` produces throwaway fixtures for dev/tests/demos. It is **never** the main/production dataset — real data comes from live usage (registrations, orders) and admin imports (task 5.11). Features must not assume seeded rows exist at runtime.

## Commands (run from project root)

| Purpose | Command |
|---|---|
| Run all tests | `npm run test` (Vitest, config in `vitest.config.ts`) |
| Dev server | `npm run dev` → http://localhost:3000 |
| Schema (dev/test) | `npx prisma db push` |
| Schema (migrations) | `npx prisma migrate dev -m "..."` (dev), `npx prisma migrate deploy` (prod) |
| Seed **test** data — dev/tests/demos only, **not main data** | `npm run seed:grocery` (`scripts/seed_grocery.ts`) |

## Definition of Done — per task

- Code follows the conventions above; no duplicated logic (reuse `server/utils/` services and `app/composables/`).
- New models added to `prisma/schema.prisma`; migration created when schema changed.
- Tests added/extended: happy path + at least one failure/permission path.
- `npm run test` passes with no failures.

## Definition of Done — per phase

- All tasks checked; every covered spec section demonstrably implemented (endpoint exists + test proves behavior).
- Full `npm run test` run green; deviations documented.

## Platform & deployment reference

- `rules/cloudflare_architecture.md` is the authoritative Cloudflare architecture: Workers, Pages, **Hyperdrive + PostgreSQL (NOT D1)**, R2, Workers KV, Durable Objects, Queues, Vectorize, Workers AI, AI Gateway, WAF/DDoS/Bot Management/API Shield/Rate Limiting/Turnstile, Zero Trust (Access/Tunnel/WARP), Secrets Store, certificates, Audit Logs/Logpush/Log Explorer, compliance — **plus PART 2** (AI bindings, Workflows, Email sending, hard service limits, cost/quota ceilings) and **PART 3** (Nuxt/Nitro performance: event-loop concurrency, Hyperdrive pooling, Nitro compression & route caching, Vite asset pipeline, CDN).
- **Graceful-degradation rule:** every Cloudflare integration is env-keyed (`CLOUDFLARE_*` flags) — local dev and `npm run test` must run with **no bindings and no network calls**. Phase 11 owns bindings; earlier phases add only env-keyed client/verify code as sub-bullets.
- **Decision:** Hyperdrive + existing PostgreSQL, not D1 (existing `wrangler.toml`/`package.json` D1 references are reconciled in task 11.1).

## Execution order & spec coverage (182 sections → 184 mapped units, each item mapped exactly once)

| # | Phase file | Spec coverage in `complete_features.txt` | Sections | Status |
|---|---|---|---|---|
| 1 | `01_foundation.md` | cross-cutting setup + PART VII (UI/UX) sections 1–3, 7 | 4 | ☑ |
| 2 | `02_client_side.md` | PART IV (Client) 1–30, 32–35 + PART VII 4, 5, 6.1–6.13, 8, 10 + PART VIII (Articles) 1–2 | 41 | ☑ |
| 3 | `03_admin_side_a.md` | PART II (Admin) sections 1–13 | 13 | ☐ |
| 4 | `04_admin_side_b.md` | PART II (Admin) 14–26 + PART VIII (Articles) 3–6, 8 | 18 | ☐ |
| 5 | `05_admin_side_c.md` | PART II (Admin) 27–39 + PART VIII (Articles) 9–11 | 16 | ☐ |
| 6 | `06_vendor_side.md` | PART III (Vendor) 1–20 + PART VII 6.14 + PART VIII (Articles) 7 | 22 | ☐ |
| 7 | `07_courier_side.md` | PART V (Courier) sections 1–27 | 27 | ☐ |
| 8 | `08_affiliate_side.md` | PART VI (Affiliate) sections 1–20 | 20 | ☐ |
| 9 | `09_super_admin_side.md` | PART I (Super Admin) 1–20 + PART VII 6.15 | 21 | ☐ |
| 10 | `10_polish_and_hardening.md` | cross-cutting sweep + PART VII 9 + PART VIII 12 | 2 | ☐ |
| 11 | `11_cloudflare_platform.md` | infrastructure — see `rules/cloudflare_architecture.md` (0 spec sections) | 0 | ☐ |
| | **Total** | | **184** | |

> **Counting note:** 182 distinct sections across 8 parts; UI/UX section 6 (Group Buying) is split — 6.1–6.13 → phase 02, 6.14 → phase 06, 6.15 → phase 09 — which yields 184 mapped units. Every spec item is claimed exactly once.

## Important notes

- **Spec order ≠ build order.** `complete_features.txt` presents Super Admin first (document order). This plan builds in dependency order: foundation → client → admin → vendor → courier → affiliate → super admin → polish → cloudflare platform (phase 11).
- **Section numbering restarts inside each part** (Admin "1." ≠ Client "1."). Always cite sections as `PART.section.item`, e.g. `Admin 8.3`.
- **New parts VII & VIII:** `PART VII (UI/UX)` and `PART VIII (Articles & Content)` were consolidated from `rules/ui_features.txt`. Cite them as `UI <section>.<item>` and `Articles <section>.<item>` (e.g. `UI 6.14`, `Articles 4.4`).
- **Group buying (UI 6) is new functionality** — models, APIs and UI did not exist in the previous spec. Phase 02 owns the core (UI 6.1–6.13); vendor demand visibility (6.14) is phase 06 task 6.21; super-admin oversight (6.15) is phase 09 task 9.21.
- **Known spec gap:** the Client part skips section 31 (goes 30 → 32) in the original spec — preserved intentionally; there is no Client section 31.
- **Roles baseline:** `User` currently has `account_type` but no role field; phase 01 introduces the RBAC used by every later phase.
- **Legacy folders:** `Admin/`, `Frontend/`, `Backend/`, `Courier/`, `SuperAdmin/` are the old React/Express implementation kept as reference only — all new work happens in the Nuxt app (`app/`, `server/`, `prisma/`).

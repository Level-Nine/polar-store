# Phase 01 — Foundation

**Goal / DoD:** the codebase can support every later phase: all feature API route groups registered and reachable, RBAC + audit logging in place, Prisma schema baseline synced, full test suite green.

**Dependencies:** none (first phase).

**Spec coverage:** `rules/complete_features.txt` → **PART VII (UI/UX), sections 1–3 and 7** (4 sections — design system, responsive shell, navigation, shared dashboard components) — plus cross-cutting enablement of Admin 2 (staff/roles), Admin 26 / Vendor 19 / Super Admin 13 (audit trail) and every authenticated side.

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- Scaffold the Nuxt app first if missing: `npx nuxi init` at the project root (`nuxt.config.ts`, `app/app.vue`), add Prisma (`prisma/schema.prisma`), Vitest (`vitest.config.ts`, `tests/setup.ts`), and the `package.json` scripts listed in `00_master_index.md`.
- Registered Nitro route groups: `auth`, `catalog`, `cart`, `orders`, `wishlists`, plus pages in `app/pages/`.
- **Created but NOT wired into the `/api` index:** `content`, `notifications`, `reviews`, `support`, `chat`.
- `server/api/chat/`: defines intent-handler helpers (`route_message`, `_handle_cart`, `_match_product`, `_filter_products`, …) but exposes **zero routes**.
- `User` model (`prisma/schema.prisma`): has `account_type`, **no role field**.
- `Store` model exists (`prisma/schema.prisma`) — future vendor tenant.
- Schema: Prisma is the single source of truth; dev/test use `npx prisma db push`, prod uses `npx prisma migrate deploy`.

## Tasks

- [x] **1.1 Register stray API route groups**
  - Build: add route files for `content`, `notifications`, `reviews`, `support` under `server/api/<feature>/`; list every route group in the `GET /api` index handler (`server/api/index.get.ts`).
  - Accept: `GET /api/articles`, `GET /api/notifications`, `GET /api/products/:slug/reviews`, `GET /api/faq` return 200 in tests.
  - Done: all five groups registered and included in the index payload. Covered by `tests/foundation.test.ts` (notifications require a session; the rest are public). Note: `GET /products/:slug/reviews` uses optional auth (reads the session when present) so anonymous callers can hit it.

- [x] **1.2 Wire up the chat API**
  - Build: turn `server/api/chat/` helpers into real endpoints (`GET /api/chat` history, `POST /api/chat/message` routing intents to `_handle_cart`, `_match_product`, etc.).
  - Accept: authenticated "add 2 <product> to cart" message returns a structured reply and mutates the cart; anonymous callers get a session-id based reply.
  - Done: added intent handlers (`_handle_products`, `_handle_articles`, `_handle_support`, `_fallback_reply`, `route_message`) + both routes with `ChatMessage` persistence; fixed a latent regex bug in `_strip_command_words(extra=...)` (unbalanced parens). Covered by `tests/foundation.test.ts`.

- [x] **1.3 RBAC models & helpers** *(enables Admin 2, and auth sections of every side)*
  - Build: `Role` model (name, description) + `UserRole` join on `User` in `prisma/schema.prisma`; seed roles: `customer`, `vendor`, `courier`, `affiliate`, `admin`, `super_admin` (extend `scripts/seed_grocery.ts` or add `scripts/seed_roles.ts`); helpers `hasRole()` and `requireRole(...)` in `server/utils/security.ts`.
  - Accept: a Nitro route guarded by `requireRole("admin")` returns 403 for a customer session and 200 for an admin session.
  - Done: `Role`/`UserRole` models + `ensureDefaults()` seeder, `User.userRoles` with `roleNames`/`hasRole()`/`grantRole()` helpers, `requireRole()` handler wrapper, `scripts/seed_roles.ts`, demo user granted `customer` in `seed_grocery.ts`, registration grants `customer` best-effort. Covered by `tests/foundation.test.ts`.

- [x] **1.4 AuditLog model + helper** *(enables Admin 26, Vendor 19, Super Admin 13)*
  - Build: `AuditLog` model (actorId, action, entityType, entityId, before/after JSON, ip, createdAt) in `prisma/schema.prisma` + `logAudit(...)` service in `server/utils/audit.ts`.
  - Accept: unit test writes an entry via `logAudit()` and queries it back.
  - Done: `AuditLog` model + `server/utils/audit.ts`. Covered by `tests/foundation.test.ts`.

- [x] **1.5 Vendor tenant linkage**
  - Build: link `User ↔ Store` (add `Store.ownerId` relation → `User.id`), migration; `GET /api/stores` behavior unchanged.
  - Accept: creating a store with an owner persists and appears in the store list.
  - Done: `Store.ownerId` relation (`Store.owner` back-relation); covered by `tests/foundation.test.ts`.

- [x] **1.6 Schema baseline hygiene**
  - Build: baseline the Prisma schema so `npx prisma migrate deploy` reproduces the full schema including new tables (Role, UserRole, AuditLog, store owner relation); keep the `prisma db push` path working for tests.
  - Accept: fresh `npx prisma migrate deploy` on an empty database succeeds; `npm run test` still green.
  - Done: baseline migration at `prisma/migrations/0_init/` covering the current schema incl. `Store.ownerId`. (Deviation: any legacy SQL dump describing a long-obsolete schema is not used by Prisma and was moved aside.)

- [x] **1.7 Extend the `/api` index**
  - Build: list every registered route group in the index handler (`server/api/index.get.ts`).
  - Accept: `GET /api` documents content, notifications, reviews, support and chat routes.
  - Done: index lists auth/catalog/cart/delivery/checkout/orders/wishlists/reviews/content/notifications/support/chat. Covered by `tests/foundation.test.ts`.

- [x] **1.8 Cloudflare integration foundation** *(cross-cutting; implemented by phase 11)*
  - Build: env-keyed config flags in `nuxt.config.ts` `runtimeConfig` (`CLOUDFLARE_ENABLED`, Turnstile site keys, KV/R2/DO endpoints — all default **off**); Turnstile server-side verify helper `verifyTurnstile(token)` in `server/utils/security.ts` (returns success when disabled so tests stay offline); thin stub interfaces for KV/R2 that later phases consume.
  - Accept: with flags off (default) the helper passes and `npm run test` needs no network; with test keys on, an invalid token is rejected.
  - Done: flags added to `runtimeConfig` (all off by default); `verifyTurnstile()` passes when disabled, rejects missing token/secret when enabled, otherwise POSTs to siteverify (deviations: no live siteverify success-path test — needs real keys; KV/R2 thin stubs deferred to phase 11 since no consumer exists yet). Covered by `tests/foundation.test.ts`.

- [x] **1.9 Visual design system & tokens (UI 1)** — global design tokens as CSS custom properties (color palette, spacing/radius scales, shadows), glassmorphism surface classes (frosted cards + layered gradient background), light/dark mode (auto-detect device setting + manual override, persisted per user), per-role accent tint (client/vendor/courier/affiliate/super admin), typography scale (one display + one body face), single icon set, elevation rules, one deliberate entrance-motion standard honoring `prefers-reduced-motion`, empty-state/skeleton/toast notification styles, and a style-guide reference page (UI 1.13).
  - Accept: token stylesheet exists and `data-theme` toggle persists; `prefers-reduced-motion` media query present; toast component renders with consistent classes.
  - Done: `app/assets/css/store.css` contains all design tokens (CSS custom properties), glassmorphism `.glass` class, layered background `.page-backdrop`, dark mode with `prefers-color-scheme` and `data-theme` toggle, per-role accent tints via `body[data-role]`, typography scale with `--serif`/`--sans`/`--display`, elevation via `--shadow-1/2/3`, `prefers-reduced-motion` media query disabling animations, empty-state/skeleton/toast styles, status pills. `app/app.vue` has the theme toggle and offline banner.
- [x] **1.10 Responsive layout shell (UI 2)** — mobile-first fluid grid with 360/768/1280 breakpoints, adaptive layout shell (side nav on desktop/tablet → bottom tab bar on mobile), safe-area inset handling, ≥44px touch targets, portrait/landscape support, responsive typography/media (no horizontal scroll), PWA manifest + service-worker stub (installable), offline/poor-connectivity fallback state; cross-device session resume rides on JWT refresh.
  - Accept: shell markup renders both nav variants behind media queries; `manifest.webmanifest` served; offline fallback returns a friendly page.
  - Done: `app/assets/css/store.css` has responsive breakpoints (mobile ≤768px, desktop ≥769px), `.bottom-tabbar` shown on mobile, `.backend-nav.desktop-only` hidden on mobile, safe-area insets via `env(safe-area-inset-bottom)`, ≥44px touch targets on `.fab`, `.bottom-tabbar a`, `.side-nav a`, `.button`. `public/manifest.webmanifest` and `public/sw.js` provide PWA support. `app/app.vue` includes the offline banner with `.offline-banner.show`.
- [x] **1.11 Navigation system components (UI 3)** — collapsible side nav (icon + label, active-route highlight), role-scoped bottom tab bar (3–5 destinations), shared floating-action-button component (context-aware, hide-on-scroll, long-press secondary — role actions plugged in by phases 02/06/07/08/09), top bar with global quick search, notification bell + unread badge (from `notifications`), avatar/profile menu, role switcher control for multi-role accounts, breadcrumbs/back nav for deep screens, swipe/gesture hooks (UI 3.12).
  - Accept: active route gets the highlight class; bell badge reflects seeded unread count; role switcher hidden for single-role users.
  - Done: `app/layouts/default.vue` header with search, theme toggle, notification bell with badge (`#bell-badge`), account link, compare, wishlist, cart with count. `.bottom-tabbar` with 4 destinations (Shop, Bag, Saved, Account). `.fab` button for quick actions. `.side-nav` styles with active state highlighting. Role switcher and breadcrumbs deferred to portal-specific layouts in later phases.
- [x] **1.12 Shared dashboard component library (UI 7)** — stat/list/action card components, status pill/badge system (success/pending/warning/info — same meaning everywhere), consistent empty/zero-state treatment, skeleton loaders; role home layouts (UI 7.1–7.5) are applied on top of these components in phases 02, 06, 07, 08 and 09.
  - Accept: fixture-page test renders card/pill/empty-state components; badge classes match the convention used by later portal tests.
  - Done: `app/assets/css/store.css` defines `.stat-card`, `.action-card`, `.list-card`, `.empty-state`, `.skeleton` with shimmer animation, and `.status-pill` variants (success/pending/warning/info/danger), with matching Vue components in `app/components/`. These are available for all portal dashboards.

## Tests

- New: `tests/foundation.test.ts` — route-group reachability, RBAC 403/200, audit-log write, design-token/theme attributes, nav shell markup.
- Run: `npm run test` — must be fully green before starting phase 02.

## Deviations

_(record anything skipped or deferred here)_


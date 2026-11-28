# Phase 10 — Polish & Hardening (Cross-Cutting Sweep)

**Goal / DoD:** the whole platform passes a final sweep — accessibility, mobile, localization, security, performance, docs — and the **full spec is verified end-to-end** with a green test suite.

**Dependencies:** phases 01–09 complete (all 182 spec sections implemented or documented as deviations).

**Spec coverage:** **PART VII (UI/UX) section 9 + PART VIII (Articles) section 12** (2 sections — accessibility/inclusive design + article accessibility/localization) — plus re-verification of cross-cutting sections already claimed elsewhere: Client 27–28, Admin 32–33/35.6/38, Vendor 20, Courier 22–23, Affiliate 18–19, Super Admin 12–13, UI 2–3/10 (applied in phases 01–02).

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Tasks

- [ ] **10.1 Full spec audit** — walk `rules/complete_features.txt` end to end (all 182 sections); for each, confirm: implemented + tested, or listed in a phase file's `## Deviations` with reason. Produce a compliance table (section → status → test name) appended to `00_master_index.md`.
- [ ] **10.2 Accessibility & inclusive-design sweep (UI 9, Articles 12)** — site-wide: visible keyboard focus states, screen-reader labels on all interactive elements, WCAG-compliant contrast over glass surfaces, `prefers-reduced-motion` honored (reduced-motion mode), font-size increase/decrease controls, high-contrast toggle, alt text on all meaningful images/icons, multi-language/RTL layout smoke test; article reading view: alt-text enforcement, screen-reader-optimized view, adjustable reading font size, captions/transcript fields for video; keyboard walkthrough of checkout.
  - Accept: component lint test asserts `alt=`/`aria-label`/`for=` on rendered pages; high-contrast and font-size controls persist across pages.
- [ ] **10.3 Responsive/mobile sweep** — verify every page (store, account, admin, vendor, courier, affiliate) at 360px/768px/1280px; fix overflow, tap targets, bottom-nav behavior.
- [ ] **10.4 Localization sweep** — no hard-coded user-facing strings in Vue components/pages (move to i18n dictionary), currency formatting via `utils/money`, RTL smoke test.
- [ ] **10.5 Security hardening** — rate limits on auth + AI endpoints (Nitro `server/middleware/` rate limiter), security headers (CSP, X-Frame-Options, HSTS via Nitro route rules / `nuxt.config.ts`), CSRF posture review for cookie flows, JWT rotation/revocation audit, input validation review via `utils/validation`, secret scan (no keys in repo), `.env.example` updated.
  - Accept: headers present in test response; login endpoint rate-limits after N attempts.
  - Cloudflare layer (tasks 11.9/11.11): WAF managed rules, always-on DDoS, Bot Management, API Shield schema validation + mTLS, granular per-path rate limits (e.g. max 4 failed logins/minute), Turnstile on auth/checkout, Advanced Certificate Manager with PCI-DSS cipher suites, post-quantum/TLS posture.
- [ ] **10.6 Performance pass** — N+1 query audit on list endpoints (use Prisma `include`/`select` eager loading), pagination caps enforced, heavy aggregates cached (Nitro `defineCachedEventHandler`), index review on `prisma/migrations/`, static assets compressed/minified by the Vite build (`store.css`/`store.js`).
  - Accept: seeded 1k-product list endpoint responds under agreed budget in test (e.g. < 500ms locally).
  - Cloudflare/Nuxt perf suite: the full performance stack (Nitro event-loop concurrency, Hyperdrive pooling, Nitro compression, Vite asset pipeline, CDN, route caching) is phase-11 task **11.20** — verify it is complete before sign-off.
- [ ] **10.7 Consistency review** — shared code deduplicated (vendor/admin catalog paths, notifier usage everywhere), error responses uniform (`server/utils/errors.ts` format), pagination envelope consistent, all route groups listed in `/api` index.
- [ ] **10.8 Seed & test data** — extend `scripts/seed_grocery.ts` to cover all sides (admin, vendor stores, courier, affiliate with clicks/commissions, super-admin tenant plans) for automated tests and demos **only** — seeded rows are throwaway fixtures and must **never** be treated as the main/production dataset; real data arrives via live usage and admin CSV import (task 5.11).
- [ ] **10.9 Final regression** — run full suite: `npm run test`; fix everything; then smoke-run `npm run dev` and verify: home, shop, product, cart, checkout, account, admin login, `/api` index.
  - Also: staging deploy smoke via `wrangler deploy` + Pages (phase 11.21) before final sign-off.
- [ ] **10.10 Documentation closeout** — update `00_master_index.md` statuses to ☑, finalize Deviations sections, write a short `rules/agent/COMPLETION_REPORT.md`: sections done (with test refs), deviations, known stubs, follow-ups.

## Tests

- New: `tests/a11y.test.ts`, `tests/security_headers.test.ts`.
- Final gate: **`npm run test` 100% green**, no skipped tests without a Deviations note.

## Deviations

_(final consolidated list lives in COMPLETION_REPORT.md)_

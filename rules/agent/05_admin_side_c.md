# Phase 05 — Admin Side C (Communications, Analytics & Settings)

**Goal / DoD:** admin controls notifications, retention flows, reports, SEO, localization, store/theme settings, integrations, import/export, security/audit and system maintenance.

**Dependencies:** phases 03–04 (admin area, catalog, orders, programs all exist).

**Spec coverage:** `rules/complete_features.txt` → **PART II (Admin), sections 27–39 + PART VIII (Articles/Content) sections 9, 10, 11 — 16 sections total.**

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- `server/api/admin/` group, staff RBAC, `AuditLog`, pricing/tax from prior phases.
- Models: `Notification`, `SavedCart`, `Subscription`, `Product`, `Store`, `User`, `Order`, `Article`.
- Pages in `app/pages/`, components in `app/components/` + `app/layouts/`, styles in `app/assets/` (`store.css`); email is not yet abstracted.

## Tasks

- [ ] **5.1 Notifications & communication management (Admin 27)** — notification templates (email/SMS/push stubs) per event, broadcast campaign sender to `Notification` + outbox log, channel toggles, delivery log with retry flag; introduce `server/utils/notifier.ts` used everywhere.
  - Accept: broadcast creates one `Notification` per opted-in user; template rendering tested.
  - Cloudflare: dispatch through **Queues** — order confirmations are the canonical queue use-case (phase 11.7).
- [ ] **5.2 Cart abandonment recovery (Admin 28)** — recovery rule config (delay, channels, coupon incentive), job scanning `SavedCart`, status per cart (sent/recovered), recovery report.
  - Accept: seeded abandoned cart gets a recovery message and is excluded on second run.
- [ ] **5.3 Subscription management (Admin 29)** — subscription list, plan catalog (price/frequency), pause/cancel/refund handling, dunning stub; ties to `Subscription` model.
  - Accept: admin cancel notifies owner and halts renewal (state machine test). *(Mark "(if applicable)" in Deviations if dropped.)*
- [ ] **5.4 Digital products management (Admin 30)** — digital asset upload/attach, license keys, download limits/expiry, delivery log on `Product`.
  - Accept: download link respects limit; expired link → 403. *(Mark "(if applicable)" in Deviations if dropped.)*
- [ ] **5.5 Reports & analytics (Admin 31)** — report endpoints: sales, revenue by category/brand/vendor, orders by status, customer cohort/LTV, inventory valuation, tax collected, refunds, affiliate conversion, wholesale quotes; CSV export; date-range + compare-previous-period.
  - Accept: each report returns sane aggregates on seeded data; CSV export parses.
  - Cloudflare: per-tenant usage metrics from **Analytics Engine** feed these reports and usage-based billing (phase 11.8).
- [ ] **5.6 SEO & marketing tools (Admin 32)** — per-entity meta titles/descriptions/canonical/OG tags rendered by templates, sitemap.xml, robots.txt, canonical rules, UTM campaign builder stub, meta redirect manager.
  - Accept: sitemap includes seeded products; product page emits stored meta tags.
- [ ] **5.7 Localization management (Admin 33)** — language packs (i18n dictionary tables or JSON files), currency list + default, timezone settings, per-language content fields for categories/products (stub), RTL flag.
  - Accept: switching language re-renders a seeded page from the dictionary; unknown key falls back to default.
- [ ] **5.8 Store settings (Admin 34)** — settings key/value store scoped to `Store` (profile, business hours, checkout options, registration fields, order-number format, cart persistence, invoice template, maintenance mode, legal pages, cookie consent, social-login provider config).
  - Accept: maintenance mode returns 503 for storefront while admin stays reachable; settings persisted + audited.
  - Cloudflare: settings cached in **CACHE_KV** with explicit invalidation on save (phase 11.4).
- [ ] **5.9 Theme & appearance (Admin 35)** — theme record (colors/fonts/logo), custom CSS injection, mobile layout flags, product-page layout option, accessibility checker stub (contrast), preview-then-publish (draft vs live theme).
  - Accept: live theme values drive CSS variables in `app/assets/css/store.css`; preview only visible to the author.
- [ ] **5.10 Integrations & API (Admin 36)** — API key CRUD for external consumers (hashes), webhook subscriptions (URL, events, secret, delivery log), integration stubs (ERP/CRM/warehouse/email-SMS), AI provider config + usage/cost monitor, health/error log page.
  - Accept: webhook fires on seeded order-created event (record delivery attempt); API key grants access to a test route, revoked key → 401.
  - Cloudflare: AI provider configuration consumed via **AI Gateway**; secrets live in **Secrets Store**; webhook deliveries queued with retries (phase 11.7/11.11).
- [ ] **5.11 Data import/export (Admin 37)** — CSV import for products/customers/orders with validation report + rollback (staging table or dry-run mode), scheduled export stub, bulk image upload matching by SKU, import history.
  - Accept: importing a bad CSV row reports line-level errors and commits nothing; good CSV round-trips.
  - Cloudflare: bulk image indexing runs on **Queues** (phase 11.7).
- [ ] **5.12 Security, compliance & audit (Admin 38)** — audit log browser (filters: actor, action, date), GDPR tools (export/delete request workflow), cookie consent config, fraud rule engine (blocklist, velocity), CAPTCHA toggle, rate-limit config UI, data retention policy job, security alert notifications, SSL/header status page.
  - Accept: audit browser returns seeded entries; GDPR export produces a JSON bundle for a user.
- [ ] **5.13 System maintenance & monitoring (Admin 39)** — backup trigger + restore stub, health/performance endpoint (DB latency, uptime), error log viewer (in-memory or file), cache clear (simple dict/file cache), scheduled-job registry with last-run status, queue depth stubs, storage/bandwidth usage, update check stub, staging flag, downtime announcement.
  - Accept: `/api/admin/health` reports db check; clearing cache doesn't 500.
- [ ] **5.14 Article SEO & distribution (Articles 9)** — per-article meta title/description/URL slug, Open Graph/social preview settings, canonical URL, sitemap inclusion, Article schema markup, newsletter-featured toggle (feeds task 5.1), social auto-post stub, RSS feed generation.
  - Accept: `sitemap.xml` lists a seeded article; the RSS feed returns valid XML containing the latest article; article pages emit stored meta/OG tags.
- [ ] **5.15 Content engagement & analytics (Articles 10)** — view count + read-through rate, time-on-page/scroll-depth tracking endpoint, click-through rate on embedded products, conversion attribution (sales originating from articles), top-performing articles report, search-query gaps report, comment/share engagement metrics, author performance report, A/B testing stub for headlines/thumbnails.
  - Accept: article views increment counters; the top-articles report returns seeded ordering; CTR counts embedded product clicks.
- [ ] **5.16 Content notifications (Articles 11)** — via `notifier` (task 5.1): new-article-published alert to subscribed clients, vendor submission status notice (approved/rejected), editorial notification on new submission, content-freshness alert to author, comment-reply notification, scheduled-publish confirmation.
  - Accept: publishing an article fans out to opted-in subscribers; the submitter receives a status-change notification (mirrors the 5.1 broadcast test).

## Tests

- New: `tests/admin_reports.test.ts`, `tests/admin_settings.test.ts`, `tests/admin_integrations.test.ts`, `tests/admin_articles.test.ts` (article SEO, engagement analytics, content notifications).
- Run: `npm run test` — PART II (sections 1–39) and Articles 9–11 now complete; update `00_master_index.md` statuses for phases 03–05.

## Deviations

_(record skipped/deferred spec items here — e.g. sections 29/30 "if applicable")_

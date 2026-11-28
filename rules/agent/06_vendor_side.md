# Phase 06 — Vendor Side

**Goal / DoD:** a vendor (shop owner) can register/verify, run their storefront, catalog, pricing, inventory, orders, wholesale, reviews, AI tools, special grocery flows, payouts, returns, notifications, support, compliance — and use it all on mobile.

**Dependencies:** phase 01 (RBAC: `vendor` role), phase 03 (admin approves vendors/products), phase 02 (client catalog/orders exist).

**Spec coverage:** `rules/complete_features.txt` → **PART III (Vendor), sections 1–20 + PART VII (UI/UX) section 6.14 + PART VIII (Articles) section 7 — 22 sections total.**

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- No vendor routes yet — create `server/api/vendor/` route group (+ optional `app/pages/vendor/` pages), guarded by `requireRole("vendor")`.
- `Store` model exists; **`Product` ↔ `Store` ownership linked in phase 01 (task 1.5)** — verify every vendor query filters by `store_id`.
- Reusable services: `server/utils/` (`pricing`, `order`, `cart`); admin catalog/inventory logic from phases 03–04 should be **shared, not duplicated** (extract to `server/utils/` where admin and vendor paths converge).

## Tasks

- [ ] **6.1 Vendor authentication & account (Vendor 1)** — vendor registration/application (with store signup), email login (reuse `auth`), 2FA option, reset password, session list, login history (`LoginEvent`), application status (pending/approved/rejected), deactivate request (audit-logged).
  - Accept: pending vendor gets 403 on vendor endpoints until approved (ties to admin 11/3 pipeline).
  - Cloudflare: Turnstile on vendor registration/login (helper task 1.8); vendor API fronted by **API Shield** schema validation + mTLS (phase 11.9).
- [ ] **6.2 Profile & verification (Vendor 2)** — store profile (name, logo, banner, description, contact, hours), verification documents upload + status, business details, payout method setup, policy text (shipping/returns) fields.
  - Accept: profile round-trip test; document status visible to admin (admin 11).
- [ ] **6.3 Dashboard overview (Vendor 3)** — metrics: sales, orders, pending shipments, stock alerts, ratings; sales chart series; recent orders; payout balance; date-range compare.
  - UI: vendor home = pending-orders queue, stock alerts, storefront performance glass cards (UI 7.2), built from the phase 01 component library (tasks 1.9–1.12).
  - Accept: seeded orders produce non-zero dashboard aggregates.
- [ ] **6.4 Storefront management (Vendor 4)** — storefront theme settings (colors/logo), page sections, about/policy pages, SEO fields per store, custom URL slug uniqueness.
- [ ] **6.5 Catalog & product management (Vendor 5)** — product CRUD **restricted to own store** (reuse shared service from admin 3.4): variants, images, attributes, badges, drafts; submit-for-approval flag if moderation enabled.
  - Accept: vendor A cannot read/update vendor B's product (404/403); image upload capped.
  - Cloudflare: product media uploads to **R2** when configured (phase 11.5).
- [ ] **6.6 Pricing & promotions (Vendor 6)** — vendor-level discounts, scheduled sales, volume tiers scoped to own products, coupon creation (vendor-funded vs platform-funded split).
  - Accept: vendor coupon works at checkout and records funding split.
- [ ] **6.7 Inventory management (Vendor 7)** — stock view/edit for own products, low-stock alerts, bulk CSV stock update, per-store inventory counts.
- [ ] **6.8 Order management, vendor side (Vendor 8)** — order list filtered to store items, accept/reject, picking status, packing slip print data, ship/mark-sent with tracking, split-shipment stub, buyer messaging thread.
  - Accept: status changes append `OrderStatusEvent` and notify the buyer (via `notifier` from admin 5.1).
- [ ] **6.9 Wholesale B2B management (Vendor 9)** — vendor price lists for wholesale buyers, quote responses on own products, net-terms display, wholesale order badge in list.
- [ ] **6.10 Reviews & ratings, vendor side (Vendor 10)** — review list for own products, reply (one public response), flag request to moderation (admin 19), rating stats.
  - Accept: reply appears under review; flagged review enters admin queue.
- [ ] **6.11 AI features, vendor side (Vendor 11)** — AI product description generator stub, AI repricing suggestions, chatbot assistant for vendor ops (read-only intents: stock, orders), search analytics for own products.
  - Accept: description generator returns stored draft text; vendor intents reject cross-store data.
- [ ] **6.12 Advance/scheduled ordering — grocery pre-booking (Vendor 12)** — pre-order products (enable, start/end dates, per-day capacity), pre-order queue view, conversion to order at slot date.
  - Accept: pre-order product cannot be bought outside window; capacity cap enforced.
- [ ] **6.13 Gifting / order-on-behalf (Vendor 13)** — create order on behalf of a walk-in customer (recipient name/phone, no account required), gift note field, gift-wrap option flag.
- [ ] **6.14 Priority delivery / subscriber handling (Vendor 14)** — flag priority orders (subscriber tier) in queue, priority pick/pack badge, SLA timer, subscriber marker surfaced from `Subscription`.
- [ ] **6.15 Financials & payouts (Vendor 15)** — earnings ledger per order (sale − commission − refunds), payout requests/records, invoice/statement PDF stub, transaction detail.
  - Accept: ledger math matches seeded orders incl. platform commission (admin 20/settings).
- [ ] **6.16 Returns & refunds, vendor side (Vendor 16)** — receive return requests for own items, approve/reject with reason, restock instruction, refund approval (flows to admin 4.2 if threshold requires).
- [ ] **6.17 Notifications center (Vendor 17)** — vendor-scoped `Notification` list, read/clear, per-event toggles (new order, low stock, review, payout).
- [ ] **6.18 Vendor support (Vendor 18)** — support tickets with `vendor` scope (reuse the `support` route group + role filter), knowledge base articles, onboarding checklist state.
  - Accept: vendor sees only own tickets; admin sees all (phase 04).
- [ ] **6.19 Compliance & marketplace policy (Vendor 19)** — policy acceptance/version log, prohibited-items checklist, compliance warnings, audit trail via `logAudit` for vendor actions.
- [ ] **6.20 Mobile-specific (Vendor 20)** — responsive vendor pages: bottom nav, swipe stat cards, pull-to-refresh, push-notification deep links (stub), quick ship action.
  - Accept: vendor pages pass viewport/semantics checks in template assertions.
  - UI: vendor FAB — add product / confirm next order (UI 5.3) on the shared FAB (task 2.18); vendor home cards per UI 7.2 (see task 6.3).
- [ ] **6.21 Group-buy demand visibility (UI 6.14)** — vendor view of active/upcoming group buys containing own products: participant counts, projected quantity vs capacity, cutoff countdown, per-batch prepare/fulfillment view; projected demand feeds capacity planning for advance/scheduled ordering (task 6.12).
  - Accept: a vendor sees only batches touching own products; projected quantity aggregates own items only (isolation test).
- [ ] **6.22 Vendor content contribution (Articles 7)** — article submission flow (guest post on own products) with content-guidelines access, submission status queue (in review / approved / rejected with feedback — reviewed via task 4.18), own-article performance visibility (views, clicks to own products), vendor spotlight request to editorial, product-seeding coordination form (send products to editorial for review articles).
  - Accept: a vendor submission enters "in review" and cannot self-publish; the vendor reads stats only for own articles.


## Tests

- New: `tests/vendor_catalog.test.ts` (ownership isolation!), `tests/vendor_orders.test.ts`, `tests/vendor_financials.test.ts`, `tests/vendor_special_flows.test.ts` (pre-booking, gifting), `tests/vendor_content_groupbuy.test.ts` (6.21 demand view isolation, 6.22 submission lifecycle).
- Run: `npm run test` green before phase 07.

## Deviations

_(record skipped/deferred spec items here)_

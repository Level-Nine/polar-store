# Phase 03 — Admin Side A (Core Operations)

**Goal / DoD:** admins can authenticate securely, manage staff, see a dashboard, and run the catalog → inventory → order → payment → shipping pipeline through a new admin area.

**Dependencies:** phase 01 (RBAC), phase 02 (client features to manage).

**Spec coverage:** `rules/complete_features.txt` → **PART II (Admin), sections 1–13** (13 sections).

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- No admin area yet — create `server/api/admin/` route group (JSON) + `app/pages/admin/` pages, guarded by `requireRole("admin")`.
- Manageable models already present: `Product/Variant/Image`, `Department/Category/Brand`, `Inventory`, `Order/Item/StatusEvent`, `Payment`, `Coupon`, `Store`, `User`, `WholesaleProfile`, `QuoteRequest`, `VolumeTier`, `DeliverySlot`, `ReturnRequest`.
- RBAC (`Role`, `requireRole`) and `AuditLog`/`logAudit()` from phase 01.

## Tasks

- [ ] **3.1 Admin authentication & security (Admin 1)** — admin login page/API (same session/JWT, role-gated), mandatory 2FA stub (TOTP secret + verify step), password policy enforcement, forgot-password admin reset, IP allowlist config, session timeout setting, active sessions list + force logout (revoke refresh tokens), login history (`LoginEvent`), failed-attempt lockout (Nitro rate-limit middleware), impersonate-customer (logged via `logAudit`).
  - Accept: 5 failed logins lock the account; 2FA required for role=admin; impersonation writes an audit entry.
  - Cloudflare: Turnstile challenge + **Bot Management** score filter on admin login; the super-admin console itself sits behind **Cloudflare Access** (phase 11.10).
- [ ] **3.2 Staff, roles & permissions (Admin 2)** — staff invitation model (`StaffAccount`), custom roles built from permission strings per module (view/create/edit/delete), assign multiple roles, activate/deactivate, staff activity log (reuse `AuditLog`), department field, permission templates, approval workflow flags (e.g. refund > X needs manager).
  - Accept: custom role with only `orders.view` cannot POST orders (403); deactivating staff revokes tokens.
- [ ] **3.3 Admin dashboard (Admin 3)** — aggregates endpoint: revenue/orders/customers/conversion, sales chart series (daily/weekly/monthly), low-stock widget, pending-actions queue, top sellers, wholesale-vs-retail split, affiliate snapshot, AI snapshot, date-range comparison; widgets configurable per user.
  - Accept: seeded data produces non-zero metrics; date-range filter respected.
- [ ] **3.4 Product management (Admin 4)** — CRUD `/api/admin/products` incl. types (simple/variable/digital/bundle/subscription), rich-text description, image/video upload (multi-image + reorder + alt), variants with SKU/price/stock, attributes, badges, related/cross-sell/up-sell assignment, status draft/active/archived, bulk actions.
  - Accept: create variable product with 2 variants + 2 images in one test; duplicate SKU rejected.
  - Cloudflare: images/videos stored in **R2** (zero egress) when configured, local disk in dev (phase 11.5).
- [ ] **3.5 Category, brand & attribute management (Admin 5)** — CRUD for departments/categories (tree, slug, order, SEO fields), brands, attribute definitions; image assignment.
  - Accept: nested category move keeps slugs unique; deleting a category with products blocked/relocated.
- [ ] **3.6 Inventory management (Admin 6)** — stock levels per product/variant/warehouse, low-stock thresholds + alerts, stock adjustments with reason, stock transfer stub, receiving log; `Inventory` model extension as needed.
  - Accept: adjustment updates quantity and writes an audit entry; negative stock prevented.
- [ ] **3.7 Wholesale pricing & catalog (Admin 7)** — volume tiers per product/category (`VolumeTier`), wholesale-only visibility flags, min-order quantities, price-list export.
  - Accept: tier price computed by quantity in test (use `server/utils/pricing`).
- [ ] **3.8 Order management (Admin 8)** — admin order list w/ filters (status, date, customer, total), detail view, status transitions + bulk update, notes, assign courier, print invoice stub, manual payment recording.
  - Accept: invalid status transition rejected; every transition appends `OrderStatusEvent` + audit log.
- [ ] **3.9 Wholesale order & quote management (Admin 9)** — quote request queue (respond, counter-offer, expiry), convert quote → order, net-terms/credit limit fields on `WholesaleProfile`.
  - Accept: quote accept path creates an order with agreed tier pricing.
- [ ] **3.10 Customer management (Admin 10)** — customer list w/ search, detail (orders, LTV, notes), block/unblock, impersonate (from 3.1), merge accounts stub, GDPR export/delete request flags.
- [ ] **3.11 Wholesale buyer management (Admin 11)** — approval pipeline for `WholesaleProfile` (documents, status), credit limit & terms, buyer list.
- [ ] **3.12 Payment management (Admin 12)** — payment list/detail, statuses, refund initiate (gated by 3.2 approval threshold), payment provider stub config, transaction export.
  - Accept: refund above threshold returns 401/403 without manager role.
- [ ] **3.13 Shipping & delivery management (Admin 13)** — shipping zones/rates config, delivery slot management (`DeliverySlot` CRUD + capacity), courier assignment rules, tracking-number entry, pickup vs delivery flags.

## Tests

- New: `tests/admin_auth.test.ts` (lockout, 2FA, sessions), `tests/admin_catalog.test.ts`, `tests/admin_orders.test.ts`, `tests/admin_staff.test.ts`.
- Run: `npm run test` green before phase 04.

## Deviations

- **3.4 Product management (partial slice):** the admin form now edits product metadata, image URL/alt-text ordering, and SKU variants, and supports list/detail/create/update/archive. Actual image/video upload and R2/local storage, product attributes, related/cross-sell/up-sell assignments, and bulk actions remain deferred; those acceptance items are not considered complete.

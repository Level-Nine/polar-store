# Phase 07 — Courier Side

**Goal / DoD:** couriers (and courier companies) can sign up, manage shifts, receive/execute deliveries, handle COD, exceptions, returns pickup, earnings, performance, communication — including AI chatbot coordination with customers.

**Dependencies:** phase 01 (RBAC: `courier` role), phase 03 (admin shipping/zones/slots), phase 02 (orders + tracking views).

**Spec coverage:** `rules/complete_features.txt` → **PART V (Courier), sections 1–27** (27 sections). *UI/UX patterns applied here (sections claimed in phases 01/02): courier home layout (UI 7.3) on task 7.4; courier FAB online/offline + scan (UI 5.2) on task 7.23; chat thread styling (UI 4) on task 7.17.*

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- No courier routes or models — create `server/api/courier/` route group + courier models in `prisma/schema.prisma` (suggested: `Courier`, `CourierShift`, `DeliveryAssignment`, `DeliveryEvent`, `CodTransaction`, `CourierEarning`, `FleetVehicle`) with a migration.
- Existing: `Order`, `OrderItem`, `OrderStatusEvent`, `DeliverySlot`, `Payment`; admin assignment hooks from phase 03 (tasks 3.8, 3.13).

## Tasks

- [ ] **7.1 Courier authentication & account (Courier 1)** — courier/company registration + application, login (reuse `auth`), 2FA option, reset, sessions, login history, application status, deactivate (audited).
  - Accept: unapproved courier gets 403 until admin approves.
- [ ] **7.2 Profile management (Courier 2)** — profile (name, photo, vehicle, license plate, service areas, documents), company affiliation, contact preferences.
- [ ] **7.3 Availability & shift management (Courier 3)** — shift create/update/cancel, working hours, break slots, zone availability, capacity per shift; overlap validation.
  - Accept: overlapping shift rejected; shift list filtered by date.
- [ ] **7.4 Dashboard overview (Courier 4)** — today's assignments, earnings today/week, acceptance rate, ratings, availability toggle, map stub.
  - UI: courier home = online/offline state, active delivery card with fee field, job queue list (UI 7.3) on the phase 01 components.
- [ ] **7.5 Delivery assignment & dispatch (Courier 5)** — assignment queue (offer/accept/decline with timeout), auto-dispatch stub (nearest/shift match), reassignment, bulk assign; admin override link (admin 3.13).
  - Accept: declined assignment returns to queue; state transitions append `DeliveryEvent`.
- [ ] **7.6 Pickup management (Courier 6)** — pickup tasks (from vendor/store), pickup windows, multi-stop route grouping, pickup confirmation code.
- [ ] **7.7 Navigation & routing (Courier 7)** — address payload + map-provider link stub, optimized stop order (nearest-neighbour on seeded coords), distance/duration estimate stub.
  - Accept: route endpoint returns stops in deterministic order for seeded coordinates.
- [ ] **7.8 Delivery execution (Courier 8)** — start → arrive → delivered flow with GPS ping log (`DeliveryEvent`), proof of delivery (signature/photo placeholder + code), customer notify at each step (via `notifier`).
  - Accept: delivery without confirmation code cannot complete.
  - Cloudflare: POD photos to **R2** (task 11.5); live delivery state in a sharded **Durable Object** (`LiveTracking`, tasks 11.6/11.18).
- [ ] **7.9 Failed delivery & exceptions (Courier 9)** — failure reasons (no answer, wrong address, refused), retry scheduling, exception escalation to admin, partial delivery flag.
- [ ] **7.10 COD & payments (Courier 10)** — collect cash amount, mark paid, reconciliation record (`CodTransaction`), discrepancy reporting; refund hand-back option.
  - Accept: COD total mismatch flags the transaction for review.
- [ ] **7.11 Package scanning & verification (Courier 11)** — barcode/order-number scan endpoint validating package↔order, tamper flag, wrong-package rejection.
  - Accept: scanning a package for another order errors and blocks delivery.
- [ ] **7.12 Returns & exchanges pickup (Courier 12)** — pickup tasks created from admin/client returns (admin 4.2), status updates, handover confirmation.
- [ ] **7.13 Earnings & payouts (Courier 13)** — earnings per delivery (base + per-km + surcharges), payout statements, payout status (ties to platform financials phase 09), dispute flag.
  - Accept: earning math matches seeded delivery rules.
- [ ] **7.14 Delivery history (Courier 14)** — searchable history (date, status, zone), receipt/POD lookup, CSV export.
- [ ] **7.15 Ratings & performance (Courier 15)** — customer rating of delivery, courier scorecard (on-time %, acceptance %, damage rate), tier/level flags, deactivation warning threshold.

- [ ] **7.16 Notifications center (Courier 16)** — assignment offers, shift reminders, payout notices; per-type toggles.
- [ ] **7.17 Communication & support (Courier 17)** — in-app message thread with customer (masked-number stub), courier support tickets (reuse the `support` route group role scope), FAQ.
  - Accept: courier thread scoped to own deliveries only.
- [ ] **7.18 Safety & compliance (Courier 18)** — safety checklist acknowledgment, incident report model/endpoint, document expiry reminders (license/insurance), audit via `logAudit`.
- [ ] **7.19 Wholesale & freight delivery (Courier 19)** — freight/weighted orders (pallet count, weight limits), B2B delivery windows, LTL flag on assignment, freight POD.
- [ ] **7.20 Fleet & company admin (Courier 20)** — company account manages couriers (invite, deactivate), vehicles CRUD (`FleetVehicle`), assignment rules per vehicle, company performance report; sub-role `courier_manager`.
  - Accept: company manager cannot touch another company's couriers (isolation test).
- [ ] **7.21 Live tracking & location sharing (Courier 21)** — GPS ping endpoint (throttled), current-location query for active delivery, shareable read-only tracking token for customer, 24h location retention.
  - Cloudflare: pings + shared tracking coordinated via sharded **Durable Objects** (phase 11.6/11.18); retention policy enforced on the DO/DB record.
- [ ] **7.22 Accessibility (Courier 22)** — large-text/high-contrast toggle, screen-reader labels, keyboard navigation on courier pages.
- [ ] **7.23 Mobile-specific (Courier 23)** — bottom nav, swipe cards, pull-to-refresh, offline queue stub (replay when online), deep links to assignment, camera scan hook (from 7.11).
  - UI: courier FAB — go online/offline toggle + scan package (UI 5.2) on the shared FAB (task 2.18).
  - Cloudflare: **WARP** device-posture profiles for courier devices (Zero Trust, phase 11.10).
- [ ] **7.24 Training & onboarding (Courier 24)** — onboarding checklist state, training modules (content stub), quiz completion flag, certificate record.
- [ ] **7.25 Referral & incentive programs (Courier 25)** — refer-a-courier code, signup attribution, incentive bonus ledger, streak/challenge flags.
- [ ] **7.26 Courier settings (Courier 26)** — notification prefs, default zone, online-hours defaults, privacy (hide location off-shift), data export, account closure request.
- [ ] **7.27 Delivery communication with AI chatbot & customer (Courier 27)** — chatbot intents for delivery status ("where is my order" → courier context), courier canned replies, ETA estimate message, delay announcement; plugs into the `chat` route group intent registry from phase 02.
  - Accept: delivery-status intent returns live assignment state; canned reply stored per courier.

## Tests

- New: `tests/courier_auth.test.ts`, `tests/courier_dispatch.test.ts` (assignment lifecycle + isolation), `tests/courier_execution.test.ts` (POD, COD, scan, failed delivery), `tests/courier_fleet.test.ts`.
- Run: `npm run test` green before phase 08.

## Deviations

_(record skipped/deferred spec items here)_

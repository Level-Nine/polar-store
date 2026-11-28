# Phase 08 — Affiliate Side

**Goal / DoD:** affiliates can apply, generate links/assets, drive tracked traffic, earn and get paid, run campaigns and content collabs, and manage everything through the portal (incl. mobile/a11y).

**Dependencies:** phase 01 (RBAC: `affiliate` role), phase 02 (client affiliate application, Affiliate 26), phase 04 (admin approves affiliates — Admin 20).

**Spec coverage:** `rules/complete_features.txt` → **PART VI (Affiliate), sections 1–20** (20 sections). *UI/UX patterns applied here (sections claimed in phases 01/02): affiliate home earnings card/link generator (UI 7.4) on task 8.3; affiliate FAB generate-link (UI 5.4) on task 8.18.*

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- Models already present: `Affiliate`, `AffiliateLink`, `AffiliateClick`, `AffiliateCommission` (`prisma/schema.prisma`).
- No affiliate routes yet — create `server/api/affiliate/` route group guarded by `requireRole("affiliate")` + `app/pages/affiliate/` pages if needed.
- Admin-side management done in phase 04 (task 4.7) — **do not duplicate**; this phase is the portal + tracking engine.

## Tasks

- [ ] **8.1 Authentication & account (Affiliate 1)** — registration/application (from client section 26), login (reuse `auth`), 2FA, reset, remember-me, session list, login history, application status view, account-type field (influencer/site/business/agency), deactivate request.
  - Accept: pending affiliate gets 403 until admin 4.7 approves.
- [ ] **8.2 Profile management (Affiliate 2)** — profile fields (name/phone/avatar/bio), website + social links, audience details, tax info (W-9/W-8 stub), payout method (bank/PayPal/mobile-money stub), password change, comms prefs, language/currency/timezone, completion %, agency sub-affiliate slots.
- [ ] **8.3 Dashboard overview (Affiliate 3)** — cards (clicks, conversions, commissions, pending payout), performance chart series, recent activity feed, tier status, top links widget, announcements, goal tracker, date-range compare, AI-suggested products to promote.
  - UI: affiliate home = earnings glass card, link generator, top product card (UI 7.4) on the phase 01 components.
  - Accept: seeded clicks/commissions produce non-zero cards.
- [ ] **8.4 Link & asset generation (Affiliate 4)** — link generator (product/page deep links, bulk), shortener (token + redirect endpoint), naming/labels, QR code stub (data-URL), coupon-code binding (unique code tied to affiliate, reuses `Coupon`), banner/widget generator stubs, UTM builder, expiry/scheduling, AI product search for link creation.
  - Accept: `GET /s/<token>` redirects + records `AffiliateClick`; expired link → 410.
  - Cloudflare: banner/QR/creative assets served from **R2** (phase 11.5).
- [ ] **8.5 Marketing materials library (Affiliate 5)** — creatives list (banners, swipes, PIDs), download/copy, brand guideline docs, request-a-creative form.
- [ ] **8.6 Product catalog & discovery (Affiliate 6)** — affiliate-scoped catalog (commissionable filter, EPC, conversion rate per product), search, favorites, AI-assisted match suggestions.
- [ ] **8.7 Click & conversion tracking (Affiliate 7)** — click recording (bot filtering, referrer/UTM capture), cookie + signed-URL attribution windows, conversion events (sale confirmed → commission), attribution report, self-click fraud flag.
  - Accept: last-affiliate-wins attribution tested with two links in sequence; window expiry respected.
- [ ] **8.8 Commission & earnings management (Affiliate 8)** — commission ledger (`AffiliateCommission`), statuses (pending/approved/paid/reversed), rate tiers, reversal on refund, earnings by program (retail/wholesale/content).
  - Accept: refund reverses an approved commission (links to admin returns).
- [ ] **8.9 Payout management (Affiliate 9)** — payout requests, minimum threshold, method management, payout history, fee deduction, hold reasons, proof-of-payment field.
  - Cloudflare: payout processing runs as a durable **Workflow** with approval steps (phase 11.15), with **Queues** for simple batch fan-out (11.7).
- [ ] **8.10 Campaign management (Affiliate 10)** — campaign list (invite-only/bonus events), enrollment, performance per campaign, creative set, deadline.
- [ ] **8.11 Reports & analytics (Affiliate 11)** — clicks/conversions/earnings reports (date, link, product, campaign), CSV export, sub-id breakdown.
- [ ] **8.12 Content & article collaboration (Affiliate 12)** — content brief list from `Article`, apply to promote, draft submission stub, approved content links back with affiliate tag.
- [ ] **8.13 Notifications center (Affiliate 13)** — commission earned, payout status, campaign invites, announcements; per-type toggles.
- [ ] **8.14 Support (Affiliate 14)** — tickets via the `support` route group role-scoped, searchable FAQ, knowledge base, program terms access, dedicated-manager contact field (top tier), onboarding walkthrough flag.
- [ ] **8.15 Referral program (Affiliate 15)** — "refer an affiliate" link + signup attribution, override commission on sub-affiliate earnings, referral history, agency sub-affiliate overview.
- [ ] **8.16 Compliance & disclosure (Affiliate 16)** — FTC disclosure templates, program rules display, brand usage guidelines, agreement acceptance log, compliance warnings, trademark/bidding restrictions display.
- [ ] **8.17 Leaderboard & gamification (Affiliate 17)** — opt-in leaderboard, achievement badges (first sale, 100 sales), monthly challenges, bonus rewards, progress bars.
  - Accept: opt-out affiliates excluded from public leaderboard.
- [ ] **8.18 Mobile-specific (Affiliate 18)** — bottom nav, swipeable stat cards, pull-to-refresh, quick share, mobile link generator, push deep links (stub), home-screen earnings widget, camera QR-test hook.
  - UI: affiliate FAB — generate new link (UI 5.4) on the shared FAB (task 2.18).
- [ ] **8.19 Accessibility (Affiliate 19)** — font-size controls, high-contrast, reduced-motion toggle, screen-reader/keyboard support, alt text on creatives.
- [ ] **8.20 Settings (Affiliate 20)** — notification prefs, default currency/language, default payout method, public-profile toggle (leaderboard), connected socials, API keys for agencies, data export, account closure request.

## Tests

- New: `tests/affiliate_links.test.ts` (generate, redirect, click tracking, expiry), `tests/affiliate_commissions.test.ts` (attribution, reversal, payouts), `tests/affiliate_portal.test.ts` (RBAC isolation, leaderboard opt-out).
- Run: `npm run test` green before phase 09.

## Deviations

_(record skipped/deferred spec items here)_

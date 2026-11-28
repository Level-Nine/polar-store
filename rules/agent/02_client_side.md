# Phase 02 — Client Side

**Goal / DoD:** every section of PART IV of the spec is implemented on the storefront (API + pages), with tests.

**Dependencies:** phase 01 complete (route groups registered, RBAC, audit).

**Spec coverage:** `rules/complete_features.txt` → **PART IV (Client-Side), sections 1–30 and 32–35** (original spec has no section 31) **+ PART VII (UI/UX) 4, 5, 6.1–6.13, 8, 10 + PART VIII (Articles) 1–2 — 41 sections total.**

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- Endpoints live: `auth` (register/login/me only), `catalog` (browse, suggest), `cart` (full), `orders` (checkout/validate, orders CRUD, cancel, reorder, slots, quote), `wishlists` (full).
- Pages: `app/pages/` → shop, product, cart, checkout, login, register, wishlist, account, orders, compare.
- Registered in phase 01: `reviews`, `support`, `notifications`, `content`, `chat`.
- Models already present: `LoginEvent`, `SavedCart`, `SavedPaymentMethod`, `LoyaltyAccount/Transaction`, `WholesaleProfile`, `QuoteRequest`, `GiftCard`, `ReturnRequest/Item`, `Subscription`, `Affiliate*`, `ProductAlert`, `ChatMessage`.
- Missing so far: forgot-password, profile/address endpoints, AI image search, most chatbot intents, compare/recently-viewed/quick-reorder, email preferences.

## Tasks

- [x] **2.1 Gap analysis first step** — walk spec Client 1–35 against the inventory above; append a done/missing checklist to this file before coding.
   - **COMPLETED SPEC ITEMS** (covered by existing inventory)
     - Auth & account endpoints: register, login, profile/me, refresh token ✅
     - Browsing/discovery: GET `/api/products` with filters ✅
     - Cart endpoints: cart operations, quantities, coupons, save-for-later ✅
     - Orders endpoints: checkout/validate, orders CRUD, cancel, reorder ✅
     - Wishlists: full functionality ✅
     - Reviews: product reviews endpoint ✅
     - Content/notifications/support: all registered and reachable ✅
     - Chat: functional AI chatbot with intents ✅
   - **MISSING SPEC ITEMS** (need implementation)
     - **Client 1**: forgot/reset password, email verification, change password, active sessions view, delete account, social-login stubs ❌
     - **Client 2**: profile addresses CRUD, preferences (currency/language/timezone), avatar ❌
     - **Client 4**: AI image search `POST /api/search/image` ❌
     - **Client 5-12**: specific chatbot intents missing ❌
     - **Client 13**: verify cart covers all spec ❌
     - **Client 14**: guest checkout, address book selection, delivery slot pick ❌
     - **Client 15**: product review submission, reply, moderation ❌
     - **Client 16**: save/compare/recently-viewed paths ❌
     - **Client 17-35**: various features ❌
   - **GROUP BUYING** (UI 6.1–6.13): new models, join/start, tiered pricing, group chat, auto-refund, split checkout ❌
   - **FORMS & INPUT PATTERNS** (UI 8): input fields, multi-step forms, date/time picker, quantity stepper, toggles, segmented controls, sliders, drag-and-drop upload, autosave ❌
   - **PERFORMANCE & INTERACTION** (UI 10): skeleton loading, optimistic UI, pull-to-refresh, haptic feedback, smooth transitions, low-end fallback, lazy loading ❌
   - **ARTICLES** (Articles 1-2): article discovery/reading/bookmarks/chat intents ❌
- [x] **2.2 Auth & account (Client 1)** — forgot/reset password, email verification, change password, active sessions view (build on `RefreshToken`, `LoginEvent`), delete account; social-login stubs.
  - Accept: reset flow issues a token and lets the password change; login writes `LoginEvent`.
  - Cloudflare: Turnstile challenge on register/login forms (verify helper from task 1.8).
- [x] **2.3 Profile management (Client 2)** — `GET/PUT /api/profile`, addresses CRUD (set default), preferences (currency/language/timezone), avatar stub.
  - Accept: full profile round-trip test; address default flag uniqueness enforced.
- [x] **2.4 Browsing & discovery (Client 3)** — verify/extend `GET /api/products` with filters (category, brand, price, rating, in-stock), sort options, pagination via `utils/pagination`.
  - Accept: filter/sort/pagination tests incl. empty-result case.
- [ ] **2.5 AI Image Search (Client 4)** — `POST /api/search/image` accepting upload, returning ranked product matches (deterministic stub: filename/tags → catalog match; pluggable provider interface).
  - Accept: upload of seeded image returns ≥1 matching product; unsupported file type → 400.
  - Cloudflare: query image embeddings in **Vectorize** when enabled (index managed in phase 11); deterministic local stub when disabled.
- [ ] **2.6 AI Chatbot intents (Client 5–12)** — build on `server/api/chat/`: add-to-cart (6), wishlist (7), product discovery (8), article discovery (9), product comparison (10), order status/cancel (11), support ticket creation (12); intent registry keyed off sections 5–12.
  - Accept: one test per intent proving correct side-effect (cart item, wishlist row, ticket, order info).
  - Cloudflare: **Workers AI** for NLP/intent inference and a **Durable Objects** `ChatSession` for conversation state (phase 11.6); fall back to the current heuristic handlers when disabled.
- [ ] **2.7 Cart (Client 13)** — verify existing endpoints cover spec (quantities, coupon, save-for-later, merge, gift wrap if configured); fill gaps.
- [ ] **2.8 Checkout (Client 14)** — guest checkout, address book selection, delivery slot pick, payment method stub + validation errors, order summary totals via `server/utils/pricing`.
  - Accept: guest and logged-in checkout tests, incl. invalid coupon/slot failures.
  - Cloudflare: Turnstile verification on checkout submit (task 1.8 helper).
- [ ] **2.9 Orders (Client 15)** — order history/detail (status timeline from `OrderStatusEvent`), cancel, reorder, tracking view.
- [ ] **2.10 Wishlist & reviews (Client 16–17)** — confirm wishlist endpoints + public share; reviews: ratings, photo review field, helpful votes (endpoints exist — ensure registered + tested).
- [ ] **2.11 Wholesale buyer dashboard (Client 18)** — quote request create/view, volume-tier pricing display (`WholesaleProfile`, `QuoteRequest`, `VolumeTier`).
- [ ] **2.12 Loyalty (Client 19), Notifications (20), Support (21), Account dashboard (22)** — points earn/redeem UI endpoints; notification list/read (exists) + preferences hook; tickets + FAQ; dashboard aggregates (orders, points, saved cards).
- [ ] **2.13 Returns (Client 23), Gift cards & store credit (24), Digital products (25)** — return request flow on `ReturnRequest`; gift card redeem/apply at checkout on `GiftCard`; digital product download stub (mark section 25 "(if applicable)" in Deviations if skipped).
- [ ] **2.14 Client affiliate program (Client 26)** — "become an affiliate" application + link display using `Affiliate`/`AffiliateLink` models (full portal is phase 08).
- [ ] **2.15 Accessibility (27), Mobile (28), Cart abandonment (29), Subscriptions (30)** — a11y attributes/keyboard nav in Vue components; responsive layout + mobile nav; abandoned-cart snapshot job writing `SavedCart`/alerts; subscription create/pause/cancel endpoints on `Subscription`.
- [ ] **2.16 Compare (Client 32), Recently viewed (33), Quick reorder (34), Email preferences (35)** — compare list (page exists — add API), recently-viewed tracking (cookie/session), one-click reorder (reuse `reorder` endpoint), email preference flags on `UserProfile`.
- [ ] **2.17 Modern chat interface (UI 4)** — WhatsApp-style support chat built on the chat API (task 1.2): conversation inbox (threads, unread indicators), message bubbles with timestamps, typing indicator, read receipts (sent/delivered/read), online/last-seen, emoji-picker input, photo/document/order-reference attachments, voice-note stub, quick-reply chips, in-thread search, pin message, reply-threading, forward, AI-vs-human agent mode indicator with seamless handoff, inline action cards (order status, delivery ETA, payment request), push-notification hook, history persistence/search, group threads (vendor + courier + customer on one order issue), role-specific channels per UI 4.19 (client↔support/courier, vendor↔support/super admin, courier↔dispatch/customer masked, affiliate↔support, super admin↔any role), broadcast/announcement display (UI 4.20), per-thread mute, archive/delete.
  - Accept: thread list scoped to participant only; reply/pin/mute persist; handoff flips the thread to human mode and is audited.
- [ ] **2.18 Floating action button (UI 5)** — shared FAB component: context-aware per screen, hide-on-scroll, long-press secondary actions; wire the client actions — quick reorder, start new order, scan barcode. Role FABs (UI 5.2–5.5) are plugged in by phases 06–09.
  - Accept: FAB renders on client screens with the correct action; hidden while scrolling lists (JS behavior stubbed + asserted).
- [x] **2.19 Group buying (UI 6.1–6.13)** — new `GroupBuy` + `GroupBuyParticipant` models in `prisma/schema.prisma` (with a migration): join ("one tap"), start a group buy, invite friends/neighbors (share link), progress card with tiered-price unlock, live participant count + avatar stack, countdown timer, tier pricing via `server/utils/pricing`, group-buy chat thread, status notifications (target reached / time running out / failed), automatic refund + cancellation when target not met, My Group Buys dashboard (active/completed/expired), neighborhood/zone batches, and order splitting for fulfillment (single-vendor pick vs multi-recipient delivery → per-recipient shipments at checkout).
  - Accept: join before deadline increments participants and unlocks the tier price; unmet target at expiry auto-refunds and cancels; split checkout produces per-recipient order records. *(Vendor demand visibility UI 6.14 → task 6.21; super-admin oversight UI 6.15 → task 9.21.)*
- [x] **2.20 Forms & input patterns (UI 8)** — reusable input kit: glass-styled fields with consistent focus/error/disabled states, inline real-time validation, multi-step forms (checkout, vendor onboarding, wholesale application), date/time picker (advance/scheduled booking), quantity stepper, toggles, segmented controls, sliders (price range, delivery fee), drag-and-drop file/image upload with preview, autosave indicators; applied across client pages.
  - Accept: invalid field shows an inline error without a full submit; upload preview renders for an accepted file and rejects bad type/size.
- [x] **2.21 Performance & interaction feel (UI 10)** — skeleton loading on glass cards, optimistic UI updates (cart, chat send, toggles), pull-to-refresh (order lists, chat, dashboards), haptic hooks on key mobile actions (accept/send/confirm), smooth view transitions, low-end-device fallback (reduced blur), image/asset lazy loading.
  - Accept: product images ship with `loading="lazy"`; cart add reflects optimistically in the DOM before the response resolves (test + JS stub).
- [x] **2.22 Article discovery & reading (Articles 1)** — client article surfaces on the `content` route group + `Article`/`ArticleBookmark` models: listing (grid/list, category filter), distraction-free reading view, featured section, related articles, embedded related products (shoppable, live price), reading-time estimate, table-of-contents jump links, article search, category/tag browsing, bookmark/save-for-later, share, comments (when enabled), print/PDF export, font-size/reading-mode controls, recently-read history, author byline + profile page.
  - Accept: a bookmarked article appears in the reader's saved list; product embed shows the current price.
- [x] **2.23 Article discovery via AI chatbot (Articles 2)** — article intents in the phase 02 intent registry (merging with the existing Client 9 commands): find-articles-about, buying-guides-for, how-to NL query, comparison retrieval, listicle retrieval, latest/popular, summarize-in-chat, read-by-title (open), browsing/purchase-based recommendations, voice-read-aloud stub, and article-to-product handoff ("add the recommended item to my cart").
  - Accept: one test per intent proving its side-effect (reply payload, opened article, cart mutation on handoff).

## Tests

- New: `tests/client_profile.test.ts`, `tests/client_ai.test.ts`, `tests/client_orders.test.ts`, `tests/client_programs.test.ts`, `tests/client_chat_ui.test.ts` (threads, receipts, mute), `tests/client_groupbuy.test.ts` (join, tiers, auto-refund, split), `tests/client_articles.test.ts` (reading, bookmarks, chatbot intents) — choose split freely, keep files < ~400 lines.
- Extend: `tests/auth.test.ts`, `tests/pages.test.ts`.
- Run: `npm run test` green before phase 03.

## Deviations

_(record skipped/deferred spec items here — e.g. section 25 digital products "if applicable")_

# Phase 04 — Admin Side B (Money, Programs & Moderation)

**Goal / DoD:** admins control tax, returns, promotions, loyalty, gift cards, moderation, the affiliate program, AI configuration, support, content and merchandising.

**Dependencies:** phase 03 (admin area + core pipeline exists).

**Spec coverage:** `rules/complete_features.txt` → **PART II (Admin), sections 14–26 + PART VIII (Articles/Content) sections 3, 4, 5, 6, 8 — 18 sections total.**

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- `server/api/admin/` route group + staff RBAC + `AuditLog` from phase 03.
- Models: `Coupon`, `LoyaltyAccount/Transaction`, `RewardCatalogItem`, `GiftCard/Transaction`, `ReturnRequest/Item`, `ProductReview/ReviewVote`, `Affiliate/Link/Click/Commission`, `SupportTicket/TicketMessage`, `Article/ArticleBookmark`, `Notification`, `ProductAlert`.
- Client-side flows for returns/loyalty/gift cards built in phase 02 — this phase adds the admin control plane over them.

## Tasks

- [ ] **4.1 Tax management (Admin 14)** — tax rates by region (country/state/ZIP), product tax classes, inclusive/exclusive display flag; integrate into `services/pricing` totals.
  - Accept: checkout total test with a seeded rate matches expected tax math.
- [ ] **4.2 Returns & refunds management (Admin 15)** — return request queue, approve/reject, return labels stub, receive inspection, refund dispatch (calls payment refund from 3.12), restock option, reasons report.
  - Accept: approved+received return issues refund and updates stock when restock=true.
- [ ] **4.3 Coupons, promotions & discounts (Admin 16)** — CRUD `Coupon` (%, fixed, free-shipping, BOGO), usage limits, schedules, customer segments; automatic promotions engine (rule: category/brand spend thresholds).
  - Accept: expired/over-limit coupon rejected at checkout; overlapping promotions resolve deterministically.
- [ ] **4.4 Loyalty program management (Admin 17)** — points rules config (earn per currency, signup bonus, review bonus), tiers, redeemable `RewardCatalogItem` CRUD, points adjustment with audit, expiry jobs.
  - Accept: earning rule applied on seeded order; manual adjustment writes audit entry.
- [ ] **4.5 Gift cards & store credit (Admin 18)** — bulk gift card generation, activation/disable, balance lookup, store credit ledger on user, refund-to-credit option.
  - Accept: bulk generate 5 codes; disabled code rejected at checkout.
- [ ] **4.6 Reviews & ratings moderation (Admin 19)** — moderation queue (pending/flagged), approve/reject/delete, featured review, profanity filter toggle, reviewer ban flag, report handling.
  - Accept: rejected review disappears from public list; ban blocks new submissions.
- [ ] **4.7 Affiliate program management (Admin 20)** — approve/reject `Affiliate` applications, commission rates & tiers, manual commission adjust/hold/payout-batch (payout execution detail is phase 08), fraud flags on `AffiliateClick`, creative approvals.
  - Accept: approving an application flips status; commission adjustment audited. *(Portal features are phase 08; do not duplicate them here.)*
  - Cloudflare: payout batches run asynchronously on **Queues** with retries/dead-letter (phase 11.7).
- [ ] **4.8 AI search engine management (Admin 21)** — search config (fuzzy weight, synonyms list, boost rules, banned terms), reindex trigger, search analytics (top queries, zero-result queries), provider settings stub.
  - Accept: adding a synonym makes query match seeded product; reindex endpoint returns counts.
  - Cloudflare: provider calls routed through **AI Gateway** (caching + per-tenant rate limits + spend observability); embeddings live in **Vectorize** (phase 11).
- [ ] **4.9 AI image search management (Admin 22)** — image index upload/rebuild, matching threshold config, provider API-key setting, per-category enable toggle, usage stats.
  - Accept: rebuild endpoint indexes seeded images; threshold change respected by client image search.
  - Cloudflare: image embeddings indexed into **Vectorize**; rebuild jobs run on **Queues**; thresholds served from KV (phase 11).
- [ ] **4.10 AI chatbot management (Admin 23)** — intent enable/disable list (mirrors Client 6–12), personality/greeting config, handoff-to-human threshold, conversation log viewer (`ChatMessage`), fallback report, usage/cost counters.
  - Accept: disabling "add to cart" intent makes the chatbot refuse that command in test.
  - Cloudflare: inference via **Workers AI** through **AI Gateway** (per-tenant quotas, unified cost metrics); provider keys in **Secrets Store** (phase 11.11).
- [ ] **4.11 Customer support management (Admin 24)** — ticket list/filter/assign/priority/SLA timers, canned replies, macros, agent performance stats, customer satisfaction survey flag; build on `SupportTicket/TicketMessage`.
  - UI: the unified inbox reuses the WhatsApp-style chat interface from task 2.17 (UI 4 — threads, bubbles, typing/read receipts, in-chat action cards).
  - Accept: assignment changes owner; SLA breach flag appears for overdue ticket (seeded).
- [ ] **4.12 Content management (Admin 25)** — article/page CRUD (`Article`), categories, draft/publish/schedule, SEO fields, author byline, related-product linking; media library stub (uploads table).
  - Accept: scheduled publish date respected (published flag logic tested).
- [ ] **4.13 Banners & merchandising (Admin 26)** — banner CRUD (image, link, position, schedule, device target), homepage slot ordering, product pinning ("featured"), A/B stub.
  - Accept: active banner returned by a `GET /api/home/merchandising` endpoint; expired banner excluded.
- [ ] **4.14 Article types & templates (Articles 3)** — template library + picker on create: standard post, buying guide (intro/criteria/picks/FAQ), product comparison (side-by-side table), how-to/tutorial, listicle, recipe/grocery-use, store news, vendor spotlight, seasonal campaign, video article.
  - Accept: creating from a template seeds the expected block structure; every type renders through the client reading view (task 2.22).
- [ ] **4.15 Article creation & editing (Articles 4)** — extend task 4.12: rich-text editor, media library (R2 when configured), image upload with alt text + cropping, product-embed block (live product card, price auto-updates), comparison-table block builder, CTA block, draft/preview/publish, scheduled publishing, versioning/revision history, co-authoring, internal editorial notes, start-from-template, duplicate article, autosave.
  - Accept: revision history preserves prior versions; a scheduled article becomes visible only at its scheduled time; alt text required before publish.
- [ ] **4.16 AI-assisted content tools (Articles 5)** — draft generator from topic/product list, chatbot-facing summary generator, headline/meta suggestions, image suggestion/auto-tagging, readability/tone check, product-to-article matching, translation stub, freshness alerts (discontinued products, stale prices), AI-generated FAQ section, trending-topic suggestions from search/chatbot query gaps.
  - Accept: generator endpoints return deterministic stub output offline; a freshness alert flags an article embedding a deactivated product.
  - Cloudflare: inference via **Workers AI** through **AI Gateway** when enabled (env-keyed); deterministic stubs otherwise (phase 11).
- [ ] **4.17 Content taxonomy (Articles 6)** — article category/tag managers, per-article assignment, featured/pinned ordering, content collections (multi-article series), cross-linking between related articles, article↔category↔product taxonomy mapping.
  - Accept: reordering featured articles changes homepage order; deleting a category with articles is blocked/relocated (parity with task 3.5).
- [ ] **4.18 Moderation & publishing workflow (Articles 8)** — approval queue for vendor/external submissions (hand-off point for task 6.22), approve/reject with feedback, content policy & style-guide enforcement, plagiarism/duplicate check stub, comment moderation (approve/hide/delete/block user), flagged-content review, bulk actions (publish/unpublish/archive), full status machine (draft → in review → scheduled → published → archived), broken-link/outdated-product reference checker.
  - Accept: a vendor submission cannot reach published state without approval; rejection returns feedback to the submitter; a moderated comment disappears publicly.

## Tests

- New: `tests/admin_finance.test.ts` (tax, returns, coupons, gift cards), `tests/admin_programs.test.ts` (loyalty, affiliate, AI config), `tests/admin_content.test.ts` (reviews, content, banners, support, articles: templates / editor / taxonomy / moderation).
- Run: `npm run test` green before phase 05.

## Deviations

_(record skipped/deferred spec items here)_

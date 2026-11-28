# Phase 11 — Cloudflare Platform (Infrastructure & Deployment)

**Goal / DoD:** the platform runs on the architecture defined in `rules/cloudflare_architecture.md` — Workers/Pages hosting (Nuxt on Cloudflare via the Nitro `cloudflare_pages` preset), Hyperdrive+Postgres data path, R2/KV/Durable Objects/Queues/Vectorize/AI wired through the app, security stack (WAF/Turnstile/API Shield) enforced, Zero Trust for internal access, observability + audit pipeline live — while local dev and `npm run test` keep working **without** any Cloudflare bindings.

**Dependencies:** phases 01–10 complete (application features exist to deploy); reference doc read.

**Spec coverage:** none (0 numbered sections) — infrastructure only. Cloudflare services woven into spec phases appear there as sub-bullets; **this phase owns the bindings, config, and platform services themselves**.

> **Checkpoint duty:** after every task you touch here, update `checkpoint.json` in the same turn — add new files/routes to `created`/`api`, update `phases` for this phase, record issues in `knownGaps`, refresh `nextUp`.

## Existing code inventory

- `wrangler.toml`: does not exist yet — to be created in task 11.1 with the Worker/Pages config and bindings from 11.2–11.8 (no Hyperdrive/R2/Vectorize/Queues/DO/Analytics Engine bindings until then; secrets come from Wrangler/Secrets Store, never committed).
- Root `package.json`: does not exist yet (legacy React/Express apps in `Admin/`, `Frontend/`, `Backend/` have their own) — created in task 11.1 with the scripts from `00_master_index.md`; **no D1 references may be introduced** (the platform uses Hyperdrive + PostgreSQL).
- App: Nuxt 3 + Prisma (SQLite dev/tests); no R2/KV/DO usage; env-keyed settings in `nuxt.config.ts` `runtimeConfig`.

## Rules for this phase

- **Never break local dev/tests:** every integration is env-keyed (`CLOUDFLARE_*` flags); absent bindings → stub fallbacks; `npm run test` must pass with zero network calls.
- **Hyperdrive, not D1** (decision table in the reference doc). D1 references are removed, not kept.
- All secrets come from Wrangler secrets / Secrets Store — never committed values (replace placeholder `JWT_SECRET`/session secret values).
- **Workflows over hand-rolled orchestration:** long-running multi-step business logic (payout approval, complex order routing) uses **Cloudflare Workflows**, not manual Queues+DO coordination (task 11.15).
- **Hyperdrive cache discipline:** two bindings — a cached one for ordinary reads and a **cache-disabled** binding for every read-after-write flow (cart, inventory, balances); rule codified in task 11.18.

## Tasks

- [ ] **11.1 Reconcile repository config** — create/repair the root `package.json` (valid JSON; keep wrangler/typescript deps; **no D1 migrate script** — schema is managed by `npx prisma migrate deploy`; point seed at `scripts/seed_grocery.ts`); create `wrangler.toml` with the bindings from 11.2–11.8; set the Worker entry / Pages preset to the Nitro-generated output implementing the chosen strategy (11.3).
  - Accept: `npx wrangler deploy --dry-run` succeeds; npm scripts parse; **no D1 references remain**.
- [ ] **11.2 Data layer: Hyperdrive + PostgreSQL (prod)** — create Hyperdrive config → Postgres (connection limits per plan), bind to Worker/origin; **private DB via Cloudflare Tunnel (no public IP)**; use the existing Prisma client through the pool — connection string (`DIRECT_URL`) change only, no query changes; opt-in per-query cache with TTL and **never cache a read in the same flow as its write**; SQLite stays for dev/tests via per-env `DATABASE_URL`.
  - Accept: staging query round-trip through Hyperdrive works; dev/test still use SQLite; strategy decision recorded at the top of this file if it differs from the doc.
- [ ] **11.3 Compute strategy + Pages** — document & implement the chosen Nuxt-on-Cloudflare strategy (Nitro `cloudflare_pages` preset with SSR edge functions vs static `nuxt generate` export + separate API Worker), then deploy the app's portal interfaces (storefront, admin, vendor, courier, affiliate) to **Cloudflare Pages**.
  - Accept: staging URL serves home/shop/product pages; API reachable; strategy recorded in this file's header.
- [ ] **11.4 Workers KV** — real namespace ids for `SESSION_KV` (session/token caching alongside the Nuxt session cookie) and `CACHE_KV` (config/API response cache); TTLs; invalidation hook for admin settings (phase 05, task 5.8).
  - Accept: settings change invalidates KV-cached config within TTL; local tests use an in-memory stub.
- [ ] **11.5 R2 object storage** — bucket + S3-compatible client; migrate media paths: product images (admin 3.4, vendor 6.5), avatars, POD photos (courier 7.8), affiliate creatives (8.4); public-bucket URL or signed URLs; local-disk fallback in dev.
  - Accept: upload stores in R2 when configured, on-disk otherwise; existing tests unchanged.

- [ ] **11.6 Durable Objects** — DO classes: `ChatSession` (chatbot conversation state, phase 02), `LiveTracking` (order/courier location, tasks 7.8/7.21), and multi-step task coordination (assignment-offer expiry alarms, task 7.5).
  - Accept: chat context survives a multi-turn test; tracking DO returns latest ping; absent in dev → in-memory/DB fallback.
- [ ] **11.7 Queues** — producers/consumers: order confirmations (notifier, task 5.1), affiliate payout batches (4.7 / 8.9 / 9.19), bulk image indexing (5.11), webhook deliveries (5.10); retries + dead-letter handling.
  - Accept: publishing an order-confirmation message results in exactly one notifier dispatch; a failing message lands in the DLQ after N retries.
  - Update: **multi-step flows (payout approval, complex order routing) move to Cloudflare Workflows** — see task 11.15; Queues remain for simple fan-out jobs (confirmations, indexing, webhooks).
- [ ] **11.8 Analytics Engine** — dataset for per-tenant usage (requests, AI tokens, storage, orders) feeding usage-based billing (super admin 9.4) and admin reports (5.5); write API + query binding.
  - Accept: seeded usage produces per-tenant rows queryable by the billing report.
- [ ] **11.9 Security stack** — enable WAF managed rules, always-on DDoS, Bot Management on login endpoints, **API Shield** (schema validation + mTLS for `/api/vendor`, `/api/courier`, `/api/affiliate`), granular per-path rate limits (e.g. max 4 failed logins/minute), and issue Turnstile keys wired to the auth/checkout helpers from task 1.8.
  - Accept: ruleset active on staging; malformed-schema request rejected; Turnstile test-key flow verified and documented.
- [ ] **11.10 Zero Trust** — **Cloudflare Access** apps: super-admin console (SSO + 2FA + device posture; 6-role policy mapping) and sensitive vendor operations; **Cloudflare Tunnel** runbook for origin/DB (no public IP); **WARP** enrollment + posture profiles for courier devices (task 7.23).
  - Accept: unauthenticated request to the super-admin console redirects to Access login; Tunnel + WARP runbooks documented in this file.
- [ ] **11.11 Secrets & certificates** — move AI-provider/payment/API keys to Wrangler Secrets + **Secrets Store**; **Advanced Certificate Manager** with PCI-DSS cipher suites; **Universal SSL** for apex + tenant subdomains; purge placeholder secrets from `wrangler.toml`.
  - Accept: no secret values in git (grep check); TLS/cipher posture documented.
- [ ] **11.12 Logging, audit & compliance** — enable Cloudflare **Audit Logs** (18-month retention) for account/permission/config changes (complements the app-level `AuditLog` from task 1.4 and admin 5.12); **Logpush** → R2/external SIEM; saved **Log Explorer** queries for fraud investigations; review **Security Analytics Dashboard**; record compliance notes (FedRAMP High/GovRAMP Moderate, post-quantum crypto).
  - Accept: Logpush job delivering to an R2 prefix; at least one saved Log Explorer query; retention documented here.
> **Numbering note:** there is no task 11.13 — the original "final platform verification" was renumbered to **11.21** when tasks 11.14–11.20 (performance addendum) were inserted.

- [ ] **11.14 AI provider bindings** — add `ai = { binding = "AI" }` (Workers AI) to `wrangler.toml` and consume it from the chatbot / description-generation / semantic-search paths (tasks 2.6, 4.8–4.10); configure AI Gateway routing rules + provider keys in the dashboard (keys stored via Secrets Store); document the model choice per feature.
  - Accept: a Workers AI model call works from staging; the AI Gateway route is visible with usage flowing; dev fallback (heuristic handlers) unchanged.
- [ ] **11.15 Cloudflare Workflows (durable multi-step processes)** — replace manual Queues+DO orchestration for long-running business logic: affiliate payout approval flow (tasks 4.7 / 8.9 / 9.19), complex order routing, returns→refund chains; each step gets built-in durability and retries; Queues (task 11.7) stay for simple fan-out.
  - Accept: the payout workflow survives an injected step failure and resumes without duplicate transfers; per-step state observable.
- [ ] **11.16 Outbound email (Email Workers)** — Cloudflare has no native "send email" product: build a Worker that calls a third-party provider API (**SendGrid** or **MailChannels**) for transactional mail (order confirmations, password resets — via the notifier from task 5.1); Email Routing only handles inbound; provider key in Secrets Store; **dev/test writes to an outbox table instead of sending**.
  - Accept: a password-reset email sends via the provider in staging; local tests hit the outbox stub with zero network.
- [ ] **11.17 Media services: Stream + Images** — **Cloudflare Stream** for vendor product/review videos (transcoding + delivery); **Cloudflare Images** for automatic resizing/thumbnail generation on product galleries (integrated with the R2 media paths from task 11.5); size/transform variants documented.
  - Accept: an uploaded video is playable via its Stream URL; gallery thumbnails served at defined widths.

- [ ] **11.18 Hard-limit design policies** — codify the platform's limitation rules (reference doc PART 2):
  - **DO sharding:** `ChatSession` and `LiveTracking` Durable Objects are sharded across many instances (key = hash of session/order id) to stay under the ~1,000 req/s single-instance soft limit.
  - **Hyperdrive cache invalidation rule:** cache-safe = catalog/content/report reads; **always bypass the cache** (cache-disabled binding or short `max_age`) for post-write reads — cart, inventory, balances, payouts, order status.
  - **Vectorize:** chunk batch upserts to ≤500 vectors/call; `returnMetadata:"all"` implies topK ≤ 20, otherwise use `"indexed"` metadata (64-byte string limit).
  - Accept: sharding key scheme documented + tested; a single cache-bypass helper enforces the Hyperdrive rule; the Vectorize writer chunks correctly in test.
- [ ] **11.19 Cost & quota monitoring** — track and alert on: R2 Class A/B operations (high-traffic image serving), Hyperdrive query count (Free = 100,000/day → move to Paid before launch), Secrets Store beta cap (100 secrets/account — namespace keys carefully; never one secret per tenant), D1 write-cost note (moot — D1 not used); surface in the Analytics Engine dashboard (11.8) and admin report (5.5).
  - Accept: quota dashboard shows current usage vs plan limits; an alert is configured near the Hyperdrive daily cap.
- [ ] **11.20 Nuxt/Nitro performance suite (hybrid model)** — Nuxt (Nitro) remains the core, so apply the PART 3 strategy:
  - **Concurrency:** Nitro runs on an async event loop — no worker-process tuning needed; keep server handlers non-blocking (await I/O, never block the loop with CPU-heavy work — offload to `nitro/tasks`/queues); scale horizontally on Pages/Workers rather than vertically on one Node process.
  - **DB latency/efficiency:** point Prisma at Hyperdrive in prod (via `DIRECT_URL`) + set the connection pool size (`connection_limit` in the datasource URL) below Hyperdrive's per-plan limit to avoid pool timeouts.
  - **Bandwidth/bundles:** Nitro built-in compression (Brotli/Gzip + ETag/304), Vite code-splitting/minification of `store.css`/`store.js` into hashed bundles, static assets served via **CDN** (Pages/Cloudflare asset delivery) instead of the server.
  - **Application caching:** Nitro route caching (`defineCachedEventHandler` with KV/memory storage) for slow non-dynamic routes (reports 5.5, dashboard 3.3).
  - Accept: a 100-connection concurrency smoke stays stable; responses carry `content-encoding` + ETag; pages load 1–2 bundle files instead of many; a slow report is served from cache on its second hit.
- [ ] **11.21 Final platform verification** — staging deploy (`wrangler deploy` + Pages), then smoke checklist: pages load, API responds, KV read/write, Hyperdrive query (cached **and** cache-disabled bindings), R2 upload, sharded DO handshake, queue message round-trip, Workflows step, AI Gateway passthrough, email outbox/provider, CDN-served assets; finally full `npm run test`.
  - Accept: smoke checklist completed in this file; `npm run test` green.

## Tests

- New: `tests/feature_flags.test.ts` — Cloudflare env-keys off → all stubs active, no network. Unit-test the fallback logic (KV/R2/DO in-memory doubles).
- Platform/network checks are staging smoke items (11.21), **not** `npm run test`.
- Final gate: `npm run test` green **and** `wrangler deploy --dry-run` succeeds.

## Deviations

_(record strategy choices, skipped services, and any doc-vs-reality differences here)_

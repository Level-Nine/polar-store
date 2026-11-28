# Store Front — Multi-Vendor E-Commerce Marketplace (Monorepo)

A multi-vendor (B2C + B2B wholesale) e-commerce platform with an affiliate program and AI-powered search/chatbot, built as a **monorepo of 7 projects**: **one shared backend API** + **six portal frontends** (customer, vendor, courier, affiliate, admin, super_admin), targeting a **Cloudflare-fronted** deployment (Workers, Pages, Hyperdrive + PostgreSQL).

> **📖 Building this project? Start at [`rules/agent/start_here.md`](rules/agent/start_here.md)** — the entry point to the full execution plan (11 phases, 182 spec sections).

## Architecture

```
 browser ──►  6 Nuxt portal apps (one per role, pure frontends)
              customer :3001 · vendor :3002 · courier :3003
              affiliate :3004 · admin :3005 · super_admin :3006
                    │  each proxies /api/** (same-origin — no CORS,
                    ▼   session cookies flow through unchanged)
              server/ — ONE shared Nitro API server :4000
              auth · RBAC (requireRole) · catalog · cart · orders ·
              payments · admin/vendor/courier/affiliate/super-admin…
                    │
                    ▼
              packages/database — ONE Prisma schema
              SQLite (dev) / Postgres (prod) + seed scripts
```

- **One backend** (`server/`) — all JSON APIs, one session cookie (`sf_session`), one role system. Portal apps are pure frontends.
- **One database** (`packages/database`) — the six roles (`customer`, `vendor`, `courier`, `affiliate`, `admin`, `super_admin`) live in one `User`/`Role`/`UserRole` model; only the backend and seed scripts touch Prisma.
- **Shared code without duplication** — `packages/ui` (design system + components) and `packages/shared` (`useAuth`, utils) are consumed as source by every app via Nuxt config paths.

## Features by portal

| App (port) | Role | Contents |
|---|---|---|
| `apps/customer` :3001 | `customer` | Storefront — catalog, search, cart, checkout, orders, wishlist, reviews, loyalty, gift cards, wholesale, AI chatbot (phases 01–02 ✅ built) |
| `apps/vendor` :3002 | `vendor` | Shop-owner portal — scaffold + login (features: phase 06) |
| `apps/courier` :3003 | `courier` | Delivery app — scaffold + login (features: phase 07) |
| `apps/affiliate` :3004 | `affiliate` | Links, conversions, commissions — scaffold + login (features: phase 08) |
| `apps/admin` :3005 | `admin` (or `super_admin`) | Admin panel — working login + dashboard (features: phases 03–05) |
| `apps/super_admin` :3006 | `super_admin` | Platform control plane — scaffold + login (features: phase 09) |

The complete feature list lives in [`rules/complete_features.txt`](rules/complete_features.txt) (182 numbered sections across 8 parts).

## Tech stack

| Layer | Choice |
|---|---|
| Portal apps | Nuxt 3 (Vue 3, TypeScript) — pure frontends, `/api` proxied |
| Shared backend | Standalone Nitro server (`nitropack`) — file-based `api/` + `middleware/` |
| ORM / migrations | Prisma 6 + Prisma Migrate (schema in `packages/database`) |
| Auth | Session cookie + JWT + bcrypt, role-based access control (`requireRole`) |
| Monorepo | npm workspaces (`server`, `packages/*`, `apps/*`) |
| Database (dev/test) | SQLite (`packages/database/prisma/dev.db`), any Prisma URL in prod |
| Tests | Vitest — auto-boots API :4445 + customer app :4444 (`tests/global-setup.ts`) |
| Target infra | Cloudflare (Workers, Pages, Hyperdrive, R2, KV…) — see [`rules/cloudflare_architecture.md`](rules/cloudflare_architecture.md) |

## Quick start

```bash
# 1. Install dependencies (Node 20.12+; workspaces link automatically)
npm install

# 2. Configure environment (Windows: copy .env.example .env)
cp .env

# 3. (Optional) Seed TEST data — creates schema + throwaway grocery fixtures
npm run seed:grocery

# 4. Run EVERYTHING — API :4000 + all six portals :3001–:3006
npm run dev             # Ctrl+C stops all seven

# …or run pieces individually:
npm run dev:server      # shared API       :4000
npm run dev:customer    # storefront       :3001
npm run dev:vendor      # vendor portal    :3002
npm run dev:courier     # courier app      :3003
npm run dev:affiliate   # affiliate portal :3004
npm run dev:admin       # admin panel      :3005
npm run dev:super_admin # super admin      :3006

# 5. Run the test suite (auto-boots its own API :4445 + customer :4444)
npm test
```

> **⚠️ Seed data is TEST data — never the main data.** `packages/database/scripts/seed_grocery.ts` creates throwaway fixtures for local development, automated tests, and demos only. Real data enters through live usage (registrations, orders) and the admin CSV import.

Test account defaults from
 --- test_ users --- test_customer_users=customer_user
test_customer_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU
test_vendor_users=vendor_users
test_vendor_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU
test_courier_users=courier_users
test_courier_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU
test_affiliate_users=affiliate_users 
test_affiliate_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU 
test_admin_users=admin_users 
test_admin_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU
test_super_admin_users=super_admin_users
test_super_admin_users_password=tyQt0N7vi7nFTBYf2ISOIAaiU
exists only when the test seed has been run. To try a protected portal, register via the customer app first, then grant the portal role in the DB — portal login pages reject accounts without the required role.

## Project structure

```
store_front/
├── server/               # ★ THE shared backend — standalone Nitro API (:4000)
│   ├── api/              #   all endpoints (auth, cart, orders, products, …)
│   ├── middleware/       #   session guard (JWT cookie → event.context.auth)
│   ├── utils/            #   security (requireRole), db, pricing, audit, …
│   ├── nitro.config.ts   #   port 4000 + runtimeConfig (secrets from root .env)
│   └── package.json      #   @store/server
├── apps/
│   ├── customer/         # Nuxt storefront (:3001) — app/pages/, layouts/, public/
│   ├── vendor/           # Nuxt vendor portal (:3002)
│   ├── courier/          # Nuxt courier app (:3003)
│   ├── affiliate/        # Nuxt affiliate portal (:3004)
│   ├── admin/            # Nuxt admin panel (:3005)
│   └── super_admin/      # Nuxt super-admin portal (:3006)
├── packages/
│   ├── database/         # Prisma schema, migrations, dev.db, seed scripts
│   ├── ui/               # store.css design system + shared Vue components
│   └── shared/           # useAuth, money/time/validation utils, authGuard factory
├── scripts/
│   └── dev.mjs           # `npm run dev` — loads .env, spawns all 7 projects
├── tests/                # Vitest suite (API :4445 + customer app :4444)
├── rules/                # 📚 specification & planning (start at agent/start_here.md)
├── .env                  # single env source (JWT_SECRET, DATABASE_URL, …)
└── package.json          # npm workspaces root + all orchestration scripts
```

## How the apps talk to the backend

Each app's `nuxt.config.ts` contains:

```ts
routeRules: { '/api/**': { proxy: `${API_BASE}/api/**` } } // API_BASE=http://localhost:4000
```

so every `$fetch('/api/…')` call in page code works **unchanged and same-origin** — no CORS, session cookies flow through the proxy. In production put the API behind the same domain (path routing) or switch to `SameSite=None; Secure` cookies for multi-domain setups.

## API overview

JSON APIs live under `/api` on the shared server (see `GET /api` for the live index):

- `/api/auth` — register, login, logout, sessions, password reset, email verification, admin login
- `/api` — departments, categories, brands, stores, products, search suggest
- `/api/cart/*`, `/api/orders`, `/api/checkout/*` — cart & checkout
- `/api/wishlist/*`, `/api/products/:slug/reviews` — wishlist & reviews
- `/api/notifications`, `/api/support/tickets`, `/api/chat` — engagement
- `/api/admin/*` — admin endpoints (`requireRole('admin')`) — grows in phases 03–05; `vendor/`, `courier/`, `affiliate/`, `super-admin/` groups follow in their phases

## Documentation map

| Document | Purpose |
|---|---|
| [`rules/agent/start_here.md`](rules/agent/start_here.md) | **Entry point** — how to build this project |
| [`rules/agent/00_master_index.md`](rules/agent/00_master_index.md) | Execution plan: 11 phases, conventions, Definition of Done |
| [`rules/complete_features.txt`](rules/complete_features.txt) | Complete feature specification (182 sections) |
| [`rules/cloudflare_architecture.md`](rules/cloudflare_architecture.md) | Cloudflare + Hyperdrive architecture & performance strategy |

> **Path note:** the phase files in `rules/agent/` were written against the pre-split monolith. Read `app/server/...` as `server/...`, `app/pages/...` as `apps/customer/app/pages/...`, portal pages as `apps/<portal>/app/pages/...`, and `prisma/...` as `packages/database/prisma/...`.

## Status & known issues

- **Restructured 2026-10-15:** split the Nuxt monolith into this 7-project monorepo (1 shared API + 6 portal apps). The client storefront (phases 01–02) migrated intact; vendor/courier/affiliate/super_admin portals are scaffolds awaiting their feature phases (06–09); the admin portal was rebuilt with a working login + dashboard (features: phases 03–05 — the old stub pages illegally imported server-side code and were removed).
- Feature **spec and build plan** are unchanged — implementation continues phase-by-phase per [`rules/agent/00_master_index.md`](rules/agent/00_master_index.md) (foundation → client → admin → vendor → courier → affiliate → super admin → polish → Cloudflare platform). Portal feature endpoints land in `server/api/<portal>/` of the shared backend.
- `checkpoint.json` records the restructure; its `created.*` inventory still lists pre-split paths (`app/...`) — see `project.layout.note` for the mapping.

---

## License

This project is licensed under the [MIT License](LICENSE.md).

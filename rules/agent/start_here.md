# 🚀 START HERE — Agent Entry Point

**Project:** `store_front` — multi-vendor e-commerce marketplace (**Nuxt 3 + Prisma**; grocery rows come from **test seed fixtures**, not main data), targeting a Cloudflare-fronted deployment.

This is the **single entry point** for an AI agent (or developer) asked to build this project. Read this file first, then follow the path it points to.

> **⚡ Read `checkpoint.json` (project root) before touching any code.** It is the maintained snapshot of *everything that exists* — phases + statuses, all created files, the API route list, decisions, known gaps, and `nextUp`. Use it instead of re-reading/scanning the whole project, and update it whenever you change the project (see the rules below).

---

## The source documents

| Document | What it is | When you need it |
|---|---|---|
| `checkpoint.json` | **Cached project state**: everything created (files, API routes, models), phase statuses, decisions, known gaps, next step | **First, always** — read it instead of re-scanning the repo; update it after every change |
| `rules/agent/00_master_index.md` | The execution plan: phases, conventions, commands, Definition of Done, 182-section coverage table | **Read this next** — and keep open the whole time |
| `rules/complete_features.txt` | Full feature spec: 182 sections in 8 parts (Super Admin, Admin, Vendor, Client, Courier, Affiliate, UI/UX, Articles & Content) | Every phase — its *Spec Coverage* line tells you exactly which sections to read |
| `rules/perfomance0001–0004.md` | Chrome DevTools performance chat exports (historical logs from the legacy server) | Reference only — raw data, not part of the plan |
| `rules/cloudflare_architecture.md` | Infrastructure architecture (PART 1 core stack, PART 2 advanced limits & costs, PART 3 Nuxt/Nitro performance strategy) | Phase 11, plus any Cloudflare sub-bullet you encounter |

## Your first actions

1. Read `checkpoint.json` **first** — it tells you the current phase statuses, what code exists and where, and what's next, without scanning the repo.
2. Read `rules/agent/00_master_index.md` **fully** — conventions, commands, Definition of Done, execution order.
3. Read `rules/complete_features.txt` → PART IV (Client) sections 1–35 (the core product), then skim the other seven parts (incl. PART VII UI/UX and PART VIII Articles & Content).
4. Spot-check only the files you are about to change (use `checkpoint.json` → `created` as your map): `nuxt.config.ts`, `app/`, `app/server/api/`, `prisma/schema.prisma`, `vitest.config.ts`. Do **not** re-read the whole project.
5. Open `rules/agent/01_foundation.md` and execute its tasks **in order**.
6. When a phase is Done (all tasks `- [x]`, full `npm run test` green), set its Status to ☑ in the master index table **and** in `checkpoint.json` → `phases`, refresh `nextUp`, then proceed to the next phase file.

## The rules (non-negotiable)

- **Checkpoint or it didn't happen:** `checkpoint.json` (project root) is the project's memory. **Read it before starting any task; update it in the same turn as any project change** — new/changed/deleted files → `created`/`retired`, new endpoints → `api`, completed tasks & phase status → `phases` (mirroring the master index Status column), new problems → `knownGaps`, then refresh `nextUp`, `updatedAt` and `updatedBy`. An agent that changes code but leaves `checkpoint.json` stale has not finished the task.
- **Order:** phases 01 → 11 exactly as listed in the master index. Never start phase N+1 until phase N is Done.
- **Spec is law:** implement what each phase's Spec Coverage sections say; cite items as `Part.section.item` (e.g. `Admin 8.3`, `UI 6.14`, `Articles 4.4`). Numbering restarts per part; there is no Client section 31.
- **Extend, don't duplicate:** auth, catalog, cart, orders, wishlists, reviews, support, notifications, content and chat scaffolding already exist — reuse `server/utils/` services (`pricing`, `order`, `cart`, `serializers`) and `app/utils/`.
- **Tests gate everything:** every task needs test coverage; `npm run test` (Vitest) is green before a phase closes; anything skipped goes under that phase's `## Deviations` with a reason — never silently dropped.
- **Graceful degradation:** all Cloudflare integrations are env-keyed — local dev and tests must run with **no bindings and no network calls**.
- **No secrets in git** — placeholder values in `wrangler.toml` are reconciled by task 11.1.
- **Seed data is test data** — `scripts/seed_grocery.ts` creates throwaway fixtures for dev/tests/demos only; it must **never** be treated as the main/production dataset (real data = live usage + admin CSV import, task 5.11).

## Commands (from project root)

| Purpose | Command |
|---|---|
| Test suite (primary gate) | `npm run test` (Vitest) |
| Dev server | `npm run dev` → http://localhost:3000 |
| Schema migration | `npx prisma migrate dev -m "..."` (dev), `npx prisma migrate deploy` (prod) |
| Test/fixture data (dev only — **not main data**) | `npm run seed:grocery` (`scripts/seed_grocery.ts`) |

## Progress tracking

The authoritative status lives in the **Status column of the execution table in `00_master_index.md`** — update it there when a phase completes (do not track status in this file). `checkpoint.json` → `phases` must mirror that column after every change.

## Repo state on day one (known issues — expected, do not be surprised)

> **Superseded:** the *current*, verified list of repo issues lives in `checkpoint.json` → `knownGaps` (e.g. the `tests/` folder does not exist, the Nitro server dir is `app/server` not `server/`, and the legacy `Admin/`/`Frontend/`/`data.txt` items no longer exist). Prefer the checkpoint over the historical notes below.

- 1 duplicate spec file sits at the project root (`data.txt` — an old client-features export); the canonical set lives in `rules\` (including `rules\complete_features.txt`).
- There is no root `package.json`, `nuxt.config.ts` or `wrangler.toml` yet — legacy React/Express apps live in `Admin/`, `Frontend/`, `Backend/`, `Courier/`, `SuperAdmin/`; the Nuxt app is scaffolded in phase 01 and `wrangler.toml` is created in task 11.1. Leave the legacy folders alone (they are reference material only).
- Spec quirk: the Client part skips section 31 (30 → 32) — preserved intentionally everywhere.
- Chat scaffolding exists as helper code but **zero Nitro routes**; the `content`, `notifications`, `reviews`, `support`, `chat` route groups are not yet wired into the `/api` index — fixed in phase 01.

---

**→ Next file: `rules/agent/00_master_index.md`**

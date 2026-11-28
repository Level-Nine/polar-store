/**
 * tests/global-setup.ts — boots the split stack for the whole Vitest run:
 *
 *   • API server (standalone Nitro, @store/server) on API_TEST_PORT (4445)
 *     — endpoint tests hit it directly via API_TEST_BASE_URL.
 *   • customer app (Nuxt, @store/customer) on NUXT_TEST_PORT (4444)
 *     — page/HTML tests hit it; its /api proxy forwards to the API server.
 *
 * Seeds the shared SQLite DB first (idempotent — safe on every run).
 * Reuses already-running servers when the base URLs are reachable.
 * Offline by design: no network calls, no Cloudflare bindings (see start_here.md).
 */
import { spawn, type ChildProcess } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const API_PORT = process.env.API_TEST_PORT || '4445'
const PAGE_PORT = process.env.NUXT_TEST_PORT || '4444'
const API_URL = process.env.API_TEST_BASE_URL || `http://localhost:${API_PORT}`
const PAGE_URL = process.env.NUXT_TEST_BASE_URL || `http://localhost:${PAGE_PORT}`

const isWin = process.platform === 'win32'
const children: ChildProcess[] = []

function apiReachable(): Promise<boolean> {
  return fetch(API_URL + '/api', { signal: AbortSignal.timeout(2000) })
    .then(r => r.ok)
    .catch(() => false)
}

function pageReachable(): Promise<boolean> {
  return fetch(PAGE_URL + '/', { signal: AbortSignal.timeout(2000) })
    .then(r => r.status < 500)
    .catch(() => false)
}

function killTree(child: ChildProcess) {
  if (child.exitCode !== null) return
  try {
    // On Windows the CLI is a shell wrapper — kill the whole tree.
    if (isWin) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'])
    else child.kill('SIGTERM')
  } catch { /* already gone */ }
}

export default async function globalSetup(): Promise<() => Promise<void>> {
  // 1. Seed the shared test DB (idempotent — safe on every run).
  const { PrismaClient } = await import('@prisma/client')
  const { seedGrocery } = await import('../packages/database/scripts/seed_grocery')
  const prisma = new PrismaClient()
  try {
    await seedGrocery(prisma)
  } finally {
    await prisma.$disconnect()
  }

  // 2. Expose both base URLs to every test file.
  process.env.API_TEST_BASE_URL = API_URL
  process.env.NUXT_TEST_BASE_URL = PAGE_URL

  // 3. API server (Nitro) — endpoint tests hit it directly.
  if (await apiReachable()) {
    console.log(`✓ reusing API server at ${API_URL}`)
  } else {
    children.push(
      spawn(
        process.execPath,
        [
          path.join(ROOT, 'node_modules', 'nitropack', 'dist', 'cli', 'index.mjs'),
          'dev',
          '--port', API_PORT,
          '--dir', path.join(ROOT, 'server')
        ],
        { cwd: ROOT, stdio: 'ignore', env: { ...process.env } }
      )
    )
    const deadline = Date.now() + 120_000
    while (Date.now() < deadline && !(await apiReachable())) await sleep(500)
    if (!(await apiReachable())) {
      for (const c of children) killTree(c)
      throw new Error(`API server did not become ready at ${API_URL} in 120s`)
    }
  }

  // 4. Customer app (Nuxt) — page tests hit it; /api proxies to the API server.
  if (await pageReachable()) {
    console.log(`✓ reusing customer app at ${PAGE_URL}`)
  } else {
    children.push(
      spawn(
        process.execPath,
        [path.join(ROOT, 'node_modules', 'nuxt', 'bin', 'nuxt.mjs'), 'dev', '--port', PAGE_PORT],
        {
          cwd: path.join(ROOT, 'apps', 'customer'),
          stdio: 'ignore',
          // The app proxies /api/** to the API server (see its nuxt.config.ts).
          env: { ...process.env, API_BASE_URL: API_URL }
        }
      )
    )
    const deadline = Date.now() + 200_000
    while (Date.now() < deadline && !(await pageReachable())) await sleep(500)
    if (!(await pageReachable())) {
      for (const c of children) killTree(c)
      throw new Error(`Customer app did not become ready at ${PAGE_URL} in 200s`)
    }
  }

  return async function teardown() {
    for (const c of children) killTree(c)
  }
}

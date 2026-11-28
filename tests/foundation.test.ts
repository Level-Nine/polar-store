/**
 * tests/foundation.test.ts — phase 01 acceptance:
 * route-group reachability, RBAC 403/200, audit-log write, chat wiring,
 * design tokens / theme attributes, nav shell markup.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { client, type TestClient } from './helpers'

const api = (globalThis as any).testApi as { client: typeof client }

describe('foundation (phase 01)', () => {
  let anon: TestClient

  beforeAll(() => {
    anon = api.client()
  })

  describe('route groups (task 1.1)', () => {
    it('GET /api lists every registered route group', async () => {
      const res = await anon.get('/api')
      expect(res.status).toBe(200)
      const names = res.data.groups.map((g: any) => g.name)
      for (const group of ['auth', 'catalog', 'cart', 'orders', 'wishlists', 'reviews', 'content', 'notifications', 'support', 'chat', 'admin']) {
        expect(names).toContain(group)
      }
    })

    it('public content endpoints are reachable', async () => {
      for (const path of ['/api/articles', '/api/faq', '/api/products', '/api/departments', '/api/categories', '/api/brands', '/api/stores']) {
        const res = await anon.get(path)
        expect(res.status, `${path} -> ${res.status}`).toBe(200)
      }
    })

    it('notifications require a session (401 for anonymous)', async () => {
      const res = await anon.get('/api/notifications')
      expect(res.status).toBe(401)
    })
  })

  describe('auth (tasks 1.1/1.2 prerequisites)', () => {
    it('registers, logs in, and answers /api/auth/me with a session cookie', async () => {
      const c = api.client()
      const { email, password } = await c.registerUser('foundation')
      expect(email).toBeTruthy()

      const me = await c.get('/api/auth/me')
      expect(me.status).toBe(200)
      expect(me.data.user.email).toBe(email)

      const out = await c.post('/api/auth/logout')
      expect(out.status).toBe(200)

      const login = await c.login(email, password)
      expect(login.status).toBe(200)
      expect(login.data.user.email).toBe(email)
    })

    it('writes a LoginEvent on successful login', async () => {
      const { PrismaClient } = await import('@prisma/client')
      const prisma = new PrismaClient()
      try {
        const c = api.client()
        const { email, password } = await c.registerUser('loginev')
        await c.post('/api/auth/logout')
        await c.login(email, password)
        const ev = await prisma.loginEvent.findFirst({ where: { email, success: true } })
        expect(ev).not.toBeNull()
      } finally {
        await prisma.$disconnect()
      }
    })
  })

  describe('RBAC (task 1.3)', () => {
    it('admin ping: 401 anonymous, 403 customer, 200 admin', async () => {
      const anonRes = await anon.get('/api/admin/ping')
      expect(anonRes.status).toBe(401)

      const customer = api.client()
      const { user, password } = await customer.registerUser('cust')
      const custRes = await customer.get('/api/admin/ping')
      expect(custRes.status).toBe(403)

      // Grant the admin role directly, then re-login so the fresh JWT carries it.
      const { PrismaClient } = await import('@prisma/client')
      const prisma = new PrismaClient()
      try {
        const role = await prisma.role.upsert({
          where: { name: 'admin' },
          update: {},
          create: { name: 'admin', description: 'Store administrator' }
        })
        await prisma.userRole.upsert({
          where: { user_id_role_id: { user_id: user.id, role_id: role.id } },
          update: {},
          create: { user_id: user.id, role_id: role.id }
        })
      } finally {
        await prisma.$disconnect()
      }

      await customer.post('/api/auth/logout')
      const login = await customer.login(user.email, password)
      expect(login.status).toBe(200)

      const adminRes = await customer.get('/api/admin/ping')
      expect(adminRes.status).toBe(200)
      expect(adminRes.data.roles).toContain('admin')
    })
  })

  describe('audit log (task 1.4)', () => {
    it('logAudit() writes an entry that can be queried back', async () => {
      const { logAudit } = await import('../server/utils/audit')
      const { prisma } = await import('../server/utils/db')
      const action = `test.${Math.random().toString(36).slice(2, 10)}`
      await logAudit({ action, actorEmail: 'foundation@test.local', entityType: 'Test' })
      const row = await prisma.auditLog.findFirst({ where: { action } })
      expect(row).not.toBeNull()
      expect(row!.actor_email).toBe('foundation@test.local')
    })
  })

  describe('chat API (task 1.2)', () => {
    it('anonymous chat gets a structured reply and a session id', async () => {
      const c = api.client()
      const res = await c.post('/api/chat/message', { message: 'hello' })
      expect(res.status).toBe(200)
      expect(res.data.reply).toBeTruthy()
      expect(res.data.session_id).toBeTruthy()
    })

    it('authenticated "add 2 <product> to cart" mutates the cart', async () => {
      const c = api.client()
      await c.registerUser('chatter')
      const res = await c.post('/api/chat/message', { message: 'add 2 organic bananas to my cart' })
      expect(res.status).toBe(200)
      expect(res.data.intent).toMatch(/^cart\.add/)
      const cart = await c.get('/api/cart')
      expect(cart.status).toBe(200)
      const items = cart.data.items ?? cart.data.cart?.items ?? []
      expect(items.length).toBeGreaterThan(0)
      expect(items.some((i: any) => /bananas/i.test(i.title ?? i.product?.title ?? ''))).toBe(true)
    })

    it('persists thread history for GET /api/chat', async () => {
      const c = api.client()
      await c.post('/api/chat/message', { message: 'hello there' })
      const history = await c.get('/api/chat')
      expect(history.status).toBe(200)
      expect(history.data.messages.length).toBeGreaterThanOrEqual(2)
    })
  })

  describe('design system (tasks 1.9–1.11)', () => {
    it('store.css defines design tokens, glass, dark mode and reduced motion', async () => {
      const { readFileSync } = await import('node:fs')
      const css = readFileSync(new URL('../packages/ui/assets/css/store.css', import.meta.url), 'utf8')
      expect(css).toMatch(/--\w[\w-]*\s*:/) // CSS custom properties
      expect(css).toContain('.glass')
      expect(css).toContain('data-theme')
      expect(css).toContain('prefers-reduced-motion')
      expect(css).toContain('prefers-color-scheme')
    })

    it('default layout renders the nav shell (search, bell, cart, bottom tab bar)', async () => {
      const res = await fetch(process.env.NUXT_TEST_BASE_URL + '/')
      expect(res.status).toBe(200)
      const html = await res.text()
      expect(html).toContain('bottom-tabbar')
      expect(html.toLowerCase()).toContain('notification')
    })
  })
})

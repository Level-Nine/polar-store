import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'
import { createError, deleteCookie, getCookie, setCookie, type H3Event } from 'h3'
import { prisma } from './db'
import { DEFAULT_ROLES } from '../../packages/database/src/roles'

/** Resolve a client IP, honoring proxy headers only when explicitly trusted. */
export function isTrustedProxy(remoteAddress: string | null | undefined): boolean {
  const raw = process.env.TRUSTED_PROXY_IPS ?? ''
  const entries = raw.split(/[,\s]+).map(s => s.trim()).filter(Boolean)
  if (!remoteAddress) return false
  if (entries.length === 0) {
    // Default: loopback only (local dev / same-host reverse proxy).
    return /^(::1|127\.0\.0\.[0-9]+|::ffff:127\.0\.0\.[0-9]+)$/.test(remoteAddress)
  }
  return entries.some(e => e === remoteAddress || e === '*')
}

/**
 * Best-effort client IP for logging/rate limiting. Spoofable when the request
 * does not come through a trusted proxy — never use for hard allowlists.
 */
export function clientIp(event: H3Event): string | null {
  const remote = event.node.req.socket.remoteAddress ?? null
  if (!isTrustedProxy(remote)) return remote
  return (
    (event.node.req.headers['cf-connecting-ip'] as string)?.trim() ||
    (event.node.req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    remote
  )
}

export const SESSION_COOKIE = 'sf_session'
export const REFRESH_COOKIE = 'sf_refresh'
export const GUEST_COOKIE = 'sf_guest'
export const CHAT_COOKIE = 'sf_chat'

// Roles are bootstrap data owned by the database package (shared with seeds).
export { DEFAULT_ROLES }

// ---------------------------------------------------------------------------
// Passwords (bcrypt)
// ---------------------------------------------------------------------------

export const hashPassword = (password: string) => bcrypt.hash(password, 10)
export const verifyPassword = (password: string, hash: string) => bcrypt.compare(password, hash)

// ---------------------------------------------------------------------------
// JWT — HMAC-SHA256, no external dependency
// ---------------------------------------------------------------------------

export interface SessionPayload {
  sub: string
  email: string
  roles: string[]
  iat: number
  exp: number
}

export interface SessionConfig {
  secret: string
  accessTtl: number
  refreshTtl: number
}

const b64u = (input: string | Buffer) => Buffer.from(input).toString('base64url')

export function signJwt(payload: Record<string, unknown>, secret: string, ttlSeconds: number): string {
  const now = Math.floor(Date.now() / 1000)
  const header = b64u(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64u(JSON.stringify({ ...payload, iat: now, exp: now + ttlSeconds }))
  const sig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${sig}`
}

export function verifyJwt(token: string, secret: string): SessionPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, body, sig] = parts
    const expected = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url')
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload
    if (typeof payload.exp !== 'number' || payload.exp < Math.floor(Date.now() / 1000)) return null
    if (!payload.sub || !Array.isArray(payload.roles)) return null
    return payload
  } catch {
    return null
  }
}

export const sha256 = (value: string) => crypto.createHash('sha256').update(value).digest('hex')

// ---------------------------------------------------------------------------
// Password reset / email verification tokens (Client 1.3, 1.x)
// ---------------------------------------------------------------------------

export type ResetPurpose = 'reset' | 'verify_email'

/** Create a single-use token; returns the raw value (only ever shown once). */
export async function issueResetToken(
  userId: string,
  purpose: ResetPurpose,
  ttlSeconds = 3600
): Promise<string> {
  const raw = crypto.randomBytes(32).toString('base64url')
  await prisma.passwordResetToken.create({
    data: {
      user_id: userId,
      token_hash: sha256(raw),
      purpose,
      expires_at: new Date(Date.now() + ttlSeconds * 1000)
    }
  })
  return raw
}

/**
 * Validate + consume a token (single-use, purpose-bound, not expired).
 * Returns the user id on success, null on any failure.
 */
export async function consumeResetToken(raw: string, purpose: ResetPurpose): Promise<string | null> {
  if (!raw) return null
  const row = await prisma.passwordResetToken.findUnique({ where: { token_hash: sha256(raw) } })
  if (!row || row.purpose !== purpose || row.used_at || row.expires_at < new Date()) return null
  await prisma.passwordResetToken.update({ where: { id: row.id }, data: { used_at: new Date() } })
  return row.user_id
}

// ---------------------------------------------------------------------------
// Session cookies
// ---------------------------------------------------------------------------

export async function issueSession(
  event: H3Event,
  user: { id: string; email: string },
  roles: string[],
  cfg: SessionConfig
): Promise<void> {
  const access = signJwt({ sub: user.id, email: user.email, roles }, cfg.secret, cfg.accessTtl)
  const refreshRaw = crypto.randomBytes(32).toString('base64url')
  await prisma.refreshToken.create({
    data: {
      user_id: user.id,
      token_hash: sha256(refreshRaw),
      expires_at: new Date(Date.now() + cfg.refreshTtl * 1000),
      ip: clientIp(event),
      user_agent: (event.node.req.headers['user-agent'] as string) ?? null
    }
  })
  const secure = process.env.NODE_ENV === 'production'
  setCookie(event, SESSION_COOKIE, access, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: cfg.accessTtl, secure })
  setCookie(event, REFRESH_COOKIE, refreshRaw, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: cfg.refreshTtl, secure })
}

export function clearAuthSession(event: H3Event): void {
  deleteCookie(event, SESSION_COOKIE, { path: '/' })
  deleteCookie(event, REFRESH_COOKIE, { path: '/' })
}

export function getSessionPayload(event: H3Event, secret: string): SessionPayload | null {
  const token = getCookie(event, SESSION_COOKIE)
  if (!token) return null
  return verifyJwt(token, secret)
}

// ---------------------------------------------------------------------------
// RBAC
// ---------------------------------------------------------------------------

export interface AuthContext {
  userId: string
  email: string
  roles: string[]
}

export function getAuth(event: H3Event): AuthContext | null {
  return (event.context.auth as AuthContext | undefined) ?? null
}

export function requireUser(event: H3Event): AuthContext {
  const auth = getAuth(event)
  if (!auth) throw createError({ statusCode: 401, statusMessage: 'Authentication required', message: 'Authentication required' })
  return auth
}

/**
 * Handler wrapper guard: requireRole('admin')(event, handler)
 * → 401 when anonymous, 403 when authenticated without the role.
 */
export function requireRole(...allowed: string[]) {
  return async <T>(event: H3Event, handler: () => T | Promise<T>): Promise<T> => {
    const auth = getAuth(event)
    if (!auth) throw createError({ statusCode: 401, statusMessage: 'Authentication required', message: 'Authentication required' })
    if (allowed.length > 0 && !allowed.some(r => auth.roles.includes(r))) {
      throw createError({ statusCode: 403, statusMessage: 'Forbidden', message: 'Forbidden' })
    }
    return await handler()
  }
}

export function hasRole(auth: AuthContext | null | undefined, role: string): boolean {
  return !!auth && auth.roles.includes(role)
}

export function roleNames(user: { userRoles?: { role: { name: string } }[] }): string[] {
  return (user.userRoles ?? []).map(ur => ur.role.name)
}

/** Idempotently create the six default roles. */
export async function ensureRoles(): Promise<void> {
  for (const role of DEFAULT_ROLES) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: { name: role.name, description: role.description }
    })
  }
}

/** Grant a role to a user (no-op when already held). */
export async function grantRole(userId: string, roleName: string): Promise<void> {
  const role = await prisma.role.upsert({
    where: { name: roleName },
    update: {},
    create: { name: roleName, description: roleName }
  })
  const existing = await prisma.userRole.findUnique({
    where: { user_id_role_id: { user_id: userId, role_id: role.id } }
  })
  if (!existing) {
    await prisma.userRole.create({ data: { user_id: userId, role_id: role.id } })
  }
}

// ---------------------------------------------------------------------------
// Cloudflare Turnstile (task 1.8 — env-keyed, offline when disabled)
// ---------------------------------------------------------------------------

export interface TurnstileResult {
  ok: boolean
  skipped?: boolean
  reason?: string
}

export async function verifyTurnstile(
  token?: string | null,
  opts: { enabled?: boolean; secretKey?: string } = {}
): Promise<TurnstileResult> {
  const enabled = opts.enabled ?? process.env.TURNSTILE_ENABLED === 'true'
  const secretKey = opts.secretKey ?? process.env.TURNSTILE_SECRET_KEY ?? ''
  if (!enabled) return { ok: true, skipped: true }
  if (!token) return { ok: false, reason: 'missing_token' }
  if (!secretKey) return { ok: false, reason: 'missing_secret' }
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: secretKey, response: token })
    })
    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] }
    return { ok: !!data.success, reason: data['error-codes']?.[0] }
  } catch {
    return { ok: false, reason: 'network_error' }
  }
}


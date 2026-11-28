import { getSessionPayload, REFRESH_COOKIE, sha256 } from '../utils/security'
import { prisma } from '../utils/db'
import { getCookie } from 'h3'

/**
 * Cross-cutting auth guard: parses the session cookie on every request and
 * exposes `event.context.auth` = { userId, email, roles } when valid.
 * A present-but-revoked/expired refresh token means the device was signed
 * out (session revoke, password reset) — auth is then refused even though
 * the access JWT itself is still cryptographically valid.
 * Route-level role checks use requireRole(...) from server/utils/security.
 */
export default defineEventHandler(async event => {
  const config = useRuntimeConfig(event)
  const payload = getSessionPayload(event, config.jwtSecret)
  if (!payload) return

  const raw = getCookie(event, REFRESH_COOKIE)
  if (raw) {
    const row = await prisma.refreshToken.findUnique({ where: { token_hash: sha256(raw) } })
    if (!row || row.revoked_at || row.expires_at < new Date()) return
  }

  event.context.auth = {
    userId: payload.sub,
    email: payload.email,
    roles: payload.roles
  }
})

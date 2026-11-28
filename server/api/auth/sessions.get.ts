/**
 * GET /api/auth/sessions (Client 1.7) — the caller's active devices
 * (refresh tokens that are neither expired nor revoked). The session
 * presented with this request is flagged `current`.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const currentRaw = getCookie(event, REFRESH_COOKIE)
  const currentHash = currentRaw ? sha256(currentRaw) : null
  const rows = await prisma.refreshToken.findMany({
    where: { user_id: auth.userId, revoked_at: null, expires_at: { gt: new Date() } },
    orderBy: { created_at: 'desc' },
    take: 50
  })
  return {
    items: rows.map(r => ({
      id: r.id,
      ip: r.ip,
      user_agent: r.user_agent,
      created_at: r.created_at,
      expires_at: r.expires_at,
      current: currentHash !== null && r.token_hash === currentHash
    }))
  }
})
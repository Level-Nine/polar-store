/**
 * DELETE /api/auth/sessions/:id (Client 1.7) — revoke one of your sessions.
 * Revoking the current one clears your own cookies too.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')
  const row = await prisma.refreshToken.findUnique({ where: { id: id ?? '' } })
  if (!row || row.user_id !== auth.userId) throw notFound('Session not found')
  if (!row.revoked_at) {
    await prisma.refreshToken.update({ where: { id: row.id }, data: { revoked_at: new Date() } })
  }
  const currentRaw = getCookie(event, REFRESH_COOKIE)
  if (currentRaw && row.token_hash === sha256(currentRaw)) clearAuthSession(event)
  return { ok: true }
})
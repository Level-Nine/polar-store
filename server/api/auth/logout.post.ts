export default defineEventHandler(async event => {
  // Revoke the presented refresh token (best-effort)
  const raw = getCookie(event, REFRESH_COOKIE)
  if (raw) {
    await prisma.refreshToken.updateMany({
      where: { token_hash: sha256(raw), revoked_at: null },
      data: { revoked_at: new Date() }
    })
  }
  clearAuthSession(event)
  return { ok: true }
})

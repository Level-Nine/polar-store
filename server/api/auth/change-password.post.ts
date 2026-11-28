/**
 * POST /api/auth/change-password (Client 1 via Client 2.5)
 * Requires the current password; revokes every other session.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const current = String(body?.current_password ?? body?.currentPassword ?? '')
  const next = String(body?.new_password ?? body?.newPassword ?? body?.password ?? '')
  if (next.length < 8) throw badRequest('Password must be at least 8 characters')

  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user) throw unauthorized('Account no longer exists')
  if (!(await verifyPassword(current, user.password_hash))) throw badRequest('Current password is incorrect')

  await prisma.user.update({ where: { id: user.id }, data: { password_hash: await hashPassword(next) } })
  // Keep the current session alive, revoke the rest.
  const currentRaw = getCookie(event, REFRESH_COOKIE)
  await prisma.refreshToken.updateMany({
    where: {
      user_id: user.id,
      revoked_at: null,
      ...(currentRaw ? { token_hash: { not: sha256(currentRaw) } } : {})
    },
    data: { revoked_at: new Date() }
  })
  await logAudit({ action: 'auth.password_change', actorId: user.id, entityType: 'User', entityId: user.id })
  return { ok: true, message: 'Password changed.' }
})
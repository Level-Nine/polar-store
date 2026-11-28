/**
 * POST /api/auth/reset-password (Client 1.3)
 * Consumes a single-use token and sets the new password; all other
 * sessions (refresh tokens) for the account are revoked.
 */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const token = String(body?.token ?? '')
  const password = String(body?.password ?? '')
  if (password.length < 8) throw badRequest('Password must be at least 8 characters')

  const userId = await consumeResetToken(token, 'reset')
  if (!userId) throw badRequest('This reset link is invalid or has expired')

  await prisma.user.update({
    where: { id: userId },
    data: { password_hash: await hashPassword(password) }
  })
  // Kill every existing session — a password reset should sign out all devices.
  await prisma.refreshToken.updateMany({
    where: { user_id: userId, revoked_at: null },
    data: { revoked_at: new Date() }
  })
  await logAudit({ action: 'auth.password_reset', actorId: userId, entityType: 'User', entityId: userId })
  await clearAuthSession(event)
  return { ok: true, message: 'Password updated — please sign in again.' }
})
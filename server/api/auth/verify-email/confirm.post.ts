/**
 * POST /api/auth/verify-email/confirm (Client 1.x) — consume the token
 * and stamp `email_verified_at`.
 */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const token = String(body?.token ?? '')
  const userId = await consumeResetToken(token, 'verify_email')
  if (!userId) throw badRequest('This verification link is invalid or has expired')

  await prisma.user.update({ where: { id: userId }, data: { email_verified_at: new Date() } })
  return { ok: true, message: 'Email verified.' }
})
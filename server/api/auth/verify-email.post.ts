/**
 * POST /api/auth/verify-email (Client 1.x) — request an email-verification
 * token. Same anti-enumeration contract as forgot-password; the token is
 * echoed as `dev_token` outside production (mail provider lands in phase 11).
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user) throw unauthorized('Account no longer exists')
  if (user.email_verified_at) return { ok: true, message: 'Email already verified.' }

  const token = await issueResetToken(user.id, 'verify_email', 24 * 3600)
  await notify({
    userId: user.id,
    type: 'auth',
    title: 'Verify your email address',
    body: 'Confirm your address to finish setting up your account.',
    data: { purpose: 'verify_email', token },
    channel: 'email'
  })
  const isProd = process.env.NODE_ENV === 'production'
  return { ok: true, message: 'Verification link sent.', ...(isProd ? {} : { dev_token: token }) }
})
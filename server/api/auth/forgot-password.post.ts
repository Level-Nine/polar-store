/**
 * POST /api/auth/forgot-password (Client 1.3)
 * Always answers 200 (no account enumeration). When the account exists a
 * single-use token is created, delivered through the notification outbox
 * stub, and — outside production — echoed back as `dev_token` so local
 * flows and tests can complete without a mail provider.
 */
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const email = String(body?.email ?? '').trim().toLowerCase()
  if (!email) throw badRequest('Email is required')

  const user = await prisma.user.findUnique({ where: { email } })
  if (user && user.status === 'active') {
    const token = await issueResetToken(user.id, 'reset', 3600)
    await notify({
      userId: user.id,
      type: 'auth',
      title: 'Password reset requested',
      body: 'Use the secure link below to choose a new password. It expires in 1 hour.',
      data: { purpose: 'reset', token },
      channel: 'email'
    })
    const isProd = process.env.NODE_ENV === 'production'
    return { ok: true, message: 'If that email exists, a reset link is on its way.', ...(isProd ? {} : { dev_token: token }) }
  }
  return { ok: true, message: 'If that email exists, a reset link is on its way.' }
})
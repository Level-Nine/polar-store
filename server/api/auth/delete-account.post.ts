import { randomBytes } from 'node:crypto'

/**
 * POST /api/auth/delete-account (Client 1.6) — account deletion request.
 * Requires password confirmation; anonymizes the profile (keeps order
 * records for accounting), revokes every session, and audits the action.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const password = String(body?.password ?? '')
  if (!password) throw badRequest('Password confirmation is required')

  const user = await prisma.user.findUnique({ where: { id: auth.userId } })
  if (!user) throw unauthorized('Account no longer exists')
  if (!(await verifyPassword(password, user.password_hash))) throw badRequest('Password is incorrect')

  const anonymizedEmail = `deleted+${user.id}@deleted.invalid`
  await prisma.user.update({
    where: { id: user.id },
    data: {
      status: 'deleted',
      email: anonymizedEmail,
      name: null,
      phone: null,
      avatar_url: null,
      password_hash: await hashPassword(randomBytes(32).toString('base64url'))
    }
  })
  await prisma.refreshToken.updateMany({
    where: { user_id: user.id, revoked_at: null },
    data: { revoked_at: new Date() }
  })
  await logAudit({
    action: 'auth.account_deleted',
    actorId: user.id,
    actorEmail: user.email,
    entityType: 'User',
    entityId: user.id
  })
  await clearAuthSession(event)
  return { ok: true, message: 'Your account has been deleted.' }
})
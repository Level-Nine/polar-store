/**
 * GET /api/auth/login-history (Client 1.8) — the caller's recent sign-in
 * attempts (success + failure) from the LoginEvent ledger.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const page = parsePage(getQuery(event))
  const where = { user_id: auth.userId }
  const [total, rows] = await Promise.all([
    prisma.loginEvent.count({ where }),
    prisma.loginEvent.findMany({
      where,
      orderBy: { created_at: 'desc' },
      skip: page.skip,
      take: page.take
    })
  ])
  return pageEnvelope(
    rows.map(r => ({
      id: r.id,
      email: r.email,
      success: r.success,
      ip: r.ip,
      user_agent: r.user_agent,
      created_at: r.created_at
    })),
    total,
    page
  )
})
export default defineEventHandler(async event => {
  const body = await readBody(event)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')

  // Bot check — env-keyed; skipped (ok) unless TURNSTILE_ENABLED=true (task 1.8).
  const config = useRuntimeConfig(event)
  const turnstile = await verifyTurnstile(body?.turnstile_token, {
    enabled: config.turnstileEnabled,
    secretKey: config.turnstileSecretKey
  })
  if (!turnstile.ok) throw badRequest('Bot check failed — please try again.')

  const user = await prisma.user.findUnique({
    where: { email },
    include: { userRoles: { include: { role: true } } }
  })

  const ip =
    (event.node.req.headers['cf-connecting-ip'] as string) ||
    (event.node.req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    event.node.req.socket.remoteAddress ||
    null
  const userAgent = (event.node.req.headers['user-agent'] as string) ?? null

  const ok = !!user && (await verifyPassword(password, user.password_hash))
  if (!ok || user.status !== 'active') {
    await prisma.loginEvent.create({
      data: { user_id: user?.id ?? null, email, success: false, ip, user_agent: userAgent }
    })
    throw unauthorized('Invalid email or password')
  }

  const roles = roleNames(user)
  // Platform owners must complete the dedicated high-security login flow
  // (password + TOTP) before any authenticated session is issued.
  if (roles.includes('super_admin')) {
    await prisma.loginEvent.create({ data: { user_id: user.id, email, success: false, ip, user_agent: userAgent } })
    throw forbidden('Super-admin accounts must sign in through the protected platform login')
  }
  // Store suspension blocks vendor sessions without disabling a vendor who
  // legitimately owns another active tenant.
  if (roles.includes('vendor')) {
    const activeStoreCount = await prisma.store.count({
      where: { owner_id: user.id, status: { in: ['active', 'trial'] } }
    })
    if (!activeStoreCount) {
      await prisma.loginEvent.create({ data: { user_id: user.id, email, success: false, ip, user_agent: userAgent } })
      throw unauthorized('No active store is associated with this vendor account')
    }
  }
  await prisma.loginEvent.create({ data: { user_id: user.id, email, success: true, ip, user_agent: userAgent } })
  await issueSession(event, user, roles, {
    secret: config.jwtSecret,
    accessTtl: config.jwtAccessTtl,
    refreshTtl: config.jwtRefreshTtl
  })

  return { user: serializeUser(user, roles) }
})

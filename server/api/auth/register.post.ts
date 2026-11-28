const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default defineEventHandler(async event => {
  const body = await readBody(event)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')
  const name = body?.name ? String(body.name).trim() : null

  if (!EMAIL_RE.test(email)) throw badRequest('Invalid email address')
  if (password.length < 8) throw badRequest('Password must be at least 8 characters')

  // Bot check — env-keyed; skipped (ok) unless TURNSTILE_ENABLED=true (task 1.8).
  const config = useRuntimeConfig(event)
  const turnstile = await verifyTurnstile(body?.turnstile_token, {
    enabled: config.turnstileEnabled,
    secretKey: config.turnstileSecretKey
  })
  if (!turnstile.ok) throw badRequest('Bot check failed — please try again.')

  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) throw conflict('An account with this email already exists')

  // Roles exist before first grant (best-effort per plan)
  await ensureRoles()
  const user = await prisma.user.create({
    data: { email, password_hash: await hashPassword(password), name }
  })
  // Registration grants `customer` — best-effort so signup never blocks on RBAC
  try {
    await grantRole(user.id, 'customer')
  } catch {
    /* best-effort */
  }

  const fresh = await prisma.user.findUnique({
    where: { id: user.id },
    include: { userRoles: { include: { role: true } } }
  })
  const roles = roleNames(fresh!)
  await issueSession(event, fresh!, roles, {
    secret: config.jwtSecret,
    accessTtl: config.jwtAccessTtl,
    refreshTtl: config.jwtRefreshTtl
  })

  return { user: serializeUser(fresh, roles) }
})

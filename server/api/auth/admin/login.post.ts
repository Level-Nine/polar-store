/**
 * POST /api/auth/admin/login — admin-only sign in with a mandatory TOTP step.
 * First-time admins receive a one-time authenticator secret and must verify
 * a code before any session is issued.
 */
import { clientIp, logAudit } from '../../../utils/audit'
import {
  decryptTotpSecret,
  encryptTotpSecret,
  ipMatchesAllowlist,
  isPasswordExpired,
  newTotpSecret,
  parseAdminIpAllowlist,
  totpUri,
  verifyTotp
} from '../../../utils/admin-security'

export default defineEventHandler(async event => {
  const body = await readBody(event)
  const email = String(body?.email ?? '').trim().toLowerCase()
  const password = String(body?.password ?? '')
  const code = String(body?.code ?? body?.totp_code ?? '').trim()
  if (!email || !password) throw badRequest('Email and password are required')

  const config = useRuntimeConfig(event)
  const turnstile = await verifyTurnstile(body?.turnstile_token, {
    enabled: config.turnstileEnabled,
    secretKey: config.turnstileSecretKey
  })
  if (!turnstile.ok) throw badRequest('Bot check failed — please try again.')

  // Cloudflare Worker requests expose Bot Management metadata on the trusted
  // request context. Never accept a score from a user-controlled header.
  const thresholdText = process.env.CLOUDFLARE_BOT_SCORE_THRESHOLD
  if (thresholdText) {
    const score = (event.context as any).cloudflare?.request?.cf?.botManagement?.score
    const threshold = Number(thresholdText)
    if (!Number.isFinite(threshold) || typeof score !== 'number' || score < threshold) {
      throw createError({ statusCode: 403, statusMessage: 'Admin login blocked by bot protection' })
    }
  }

  const ip = clientIp(event)
  const userAgent = (event.node.req.headers['user-agent'] as string) ?? null
  const configuredAllowlist = await prisma.platformSetting.findUnique({ where: { key: 'admin_ip_allowlist' } })
  if (!ipMatchesAllowlist(ip, parseAdminIpAllowlist(configuredAllowlist?.value))) {
    await prisma.loginEvent.create({ data: { user_id: null, email, success: false, ip, user_agent: userAgent } })
    throw createError({ statusCode: 403, statusMessage: 'Admin access is not allowed from this network' })
  }

  const recentFailures = await prisma.loginEvent.count({
    where: { email, success: false, created_at: { gte: new Date(Date.now() - 30 * 60 * 1000) } }
  })
  if (recentFailures >= 5) {
    throw createError({ statusCode: 429, statusMessage: 'Account temporarily locked — too many failed attempts' })
  }

  const user = await prisma.user.findUnique({
    where: { email },
    include: { userRoles: { include: { role: true } } }
  })
  const roles = user ? roleNames(user) : []
  const isAdmin = roles.includes('admin') || roles.includes('super_admin')
  const validPassword = !!user && (await verifyPassword(password, user.password_hash))
  const fail = async (statusCode: number, message: string): Promise<never> => {
    await prisma.loginEvent.create({
      data: { user_id: user?.id ?? null, email, success: false, ip, user_agent: userAgent }
    })
    throw createError({ statusCode, statusMessage: message })
  }

  if (!user || user.status !== 'active' || !isAdmin || !validPassword) {
    return fail(401, 'Invalid credentials or insufficient role')
  }
  if (isPasswordExpired(user.password_changed_at)) {
    return { password_expired: true, message: 'Your password has expired. Reset it before signing in.' }
  }

  const wasEnrolled = user.totp_enabled && !!user.totp_secret
  let secret: string
  let createdSecret = false
  if (wasEnrolled) {
    secret = decryptTotpSecret(user.totp_secret!, config.jwtSecret)
  } else if (user.totp_secret) {
    secret = decryptTotpSecret(user.totp_secret, config.jwtSecret)
  } else {
    secret = newTotpSecret()
    createdSecret = true
    await prisma.user.update({
      where: { id: user.id },
      data: { totp_secret: encryptTotpSecret(secret, config.jwtSecret) }
    })
  }

  if (!code) {
    if (wasEnrolled) return { requires_2fa: true }
    return {
      requires_2fa_setup: true,
      secret: createdSecret ? secret : undefined,
      otpauth_url: createdSecret ? totpUri(user.email, secret) : undefined
    }
  }
  if (!verifyTotp(secret, code)) return fail(401, 'Invalid two-factor authentication code')

  if (!wasEnrolled) {
    await prisma.user.update({ where: { id: user.id }, data: { totp_enabled: true } })
    await logAudit({
      action: 'admin.security.2fa_enabled',
      actorId: user.id,
      actorEmail: user.email,
      entityType: 'User',
      entityId: user.id,
      ip,
      userAgent
    })
  }

  const sessionSetting = await prisma.platformSetting.findUnique({ where: { key: 'admin_session_timeout_minutes' } })
  const configuredMinutes = Number(sessionSetting?.value ?? 30)
  const timeoutSeconds = Math.round(Math.min(720, Math.max(5, Number.isFinite(configuredMinutes) ? configuredMinutes : 30)) * 60)
  await prisma.loginEvent.create({ data: { user_id: user.id, email, success: true, ip, user_agent: userAgent } })
  await issueSession(event, user, roles, {
    secret: config.jwtSecret,
    accessTtl: Math.min(config.jwtAccessTtl, timeoutSeconds),
    refreshTtl: Math.min(config.jwtRefreshTtl, timeoutSeconds)
  })
  return { user: serializeUser(user, roles), requires_2fa: false }
})

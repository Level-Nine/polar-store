/**
 * GET /api/auth/social/:provider (Client 1.2) — social login stub.
 * Google / Facebook / Apple OAuth wiring lands when a provider + secrets
 * exist (phase 11); until then the endpoint reports availability honestly
 * so the client can disable the buttons.
 */
const PROVIDERS = new Set(['google', 'facebook', 'apple'])

export default defineEventHandler(async event => {
  const provider = (getRouterParam(event, 'provider') ?? '').toLowerCase()
  if (!PROVIDERS.has(provider)) throw notFound(`Unknown provider "${provider}"`)
  throw createError({
    statusCode: 501,
    statusMessage: 'Not implemented',
    message: `Social login via ${provider} is not configured yet (OAuth arrives with the Cloudflare phase).`
  })
})
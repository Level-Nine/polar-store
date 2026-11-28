import { defineNitroConfig } from 'nitropack'
import { fileURLToPath } from 'node:url'

// Dev convenience: load the workspace-root .env before the config below reads
// it. Values already present in the environment always win; a missing file is
// fine (the root dev runner and test harness also inject env explicitly).
try {
  process.loadEnvFile?.(fileURLToPath(new URL('../.env', import.meta.url)))
} catch { /* no root .env or pre-20.12 Node — rely on the shell / dev runner */ }

const bool = (v: string | undefined) => v === 'true' || v === '1'

export default defineNitroConfig({
  compatibilityDate: '2025-06-01',
  // Handlers are scanned from ./api (→ /api/*), ./routes (→ /*) and
  // ./middleware (global guards) — the same layout Nuxt used, so every
  // endpoint moved over unchanged.
  runtimeConfig: {
    jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
    jwtAccessTtl: Number(process.env.JWT_ACCESS_TTL || 3600),
    jwtRefreshTtl: Number(process.env.JWT_REFRESH_TTL || 2592000),

    // Cloudflare integrations — env-keyed, default OFF (graceful degradation)
    cloudflareEnabled: bool(process.env.CLOUDFLARE_ENABLED),
    cloudflare: {
      kvRestUrl: process.env.CLOUDFLARE_KV_REST_URL || '',
      kvNamespaceId: process.env.CLOUDFLARE_KV_NAMESPACE_ID || '',
      r2Endpoint: process.env.CLOUDFLARE_R2_ENDPOINT || '',
      r2Bucket: process.env.CLOUDFLARE_R2_BUCKET || '',
      aiGatewayUrl: process.env.CLOUDFLARE_AI_GATEWAY_URL || ''
    },

    // Turnstile — disabled by default so local tests never hit the network
    turnstileEnabled: bool(process.env.TURNSTILE_ENABLED),
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',

    public: {
      turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '',
      cloudflareEnabled: bool(process.env.CLOUDFLARE_ENABLED),
      defaultCurrency: process.env.NUXT_PUBLIC_DEFAULT_CURRENCY || 'USD',
      defaultLocale: process.env.NUXT_PUBLIC_DEFAULT_LOCALE || 'en'
    }
  }
})

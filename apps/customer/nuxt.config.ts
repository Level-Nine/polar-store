import { fileURLToPath } from 'node:url'

const pkg = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const bool = (v: string | undefined, d = false) =>
  v === undefined || v === '' ? d : v === 'true' || v === '1'

// Single shared backend — proxied same-origin so `$fetch('/api/…')` calls,
// session cookies and CORS all behave exactly as they did in the monolith.
const API_BASE = process.env.API_BASE_URL || 'http://localhost:4000'

export default defineNuxtConfig({
  srcDir: 'app/',
  compatibilityDate: '2025-06-01',
  devtools: { enabled: false },
  ssr: true,
  css: [pkg('../../packages/ui/assets/css/store.css')],
  typescript: { strict: false, typeCheck: false },

  // Shared workspace code, consumed as source (no build step):
  components: [{ path: pkg('../../packages/ui/components'), prefix: '' }],
  imports: {
    dirs: [pkg('../../packages/shared/composables'), pkg('../../packages/shared/utils')]
  },

  // Proxy every API call to the one shared Nitro backend.
  routeRules: {
    '/api/**': { proxy: `${API_BASE}/api/**` }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Store Front — Multi-Vendor Marketplace',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Multi-vendor e-commerce marketplace with wholesale, affiliate program and AI search.' }
      ],
      link: [{ rel: 'manifest', href: '/manifest.webmanifest' }]
    }
  },

  runtimeConfig: {
    public: {
      turnstileSiteKey: process.env.TURNSTILE_SITE_KEY || '',
      cloudflareEnabled: bool(process.env.CLOUDFLARE_ENABLED),
      defaultCurrency: process.env.NUXT_PUBLIC_DEFAULT_CURRENCY || 'USD',
      defaultLocale: process.env.NUXT_PUBLIC_DEFAULT_LOCALE || 'en'
    }
  },

  vite: {
    build: { cssCodeSplit: false }
  }
})

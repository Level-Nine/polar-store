import { fileURLToPath } from 'node:url'

const pkg = (p: string) => fileURLToPath(new URL(p, import.meta.url))
const bool = (v: string | undefined, d = false) =>
  v === undefined || v === '' ? d : v === 'true' || v === '1'

const API_BASE = process.env.API_BASE_URL || 'http://localhost:4000'

export default defineNuxtConfig({
  srcDir: 'app/',
  compatibilityDate: '2025-06-01',
  devtools: { enabled: false },
  ssr: true,
  css: [pkg('../../packages/ui/assets/css/store.css')],
  typescript: { strict: false, typeCheck: false },

  components: [{ path: pkg('../../packages/ui/components'), prefix: '' }],
  imports: {
    dirs: [pkg('../../packages/shared/composables'), pkg('../../packages/shared/utils')]
  },

  routeRules: {
    '/api/**': { proxy: `${API_BASE}/api/**` }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      title: 'Admin Panel — Store Front',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Store administration — products, orders, promotions and reports.' }
      ]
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

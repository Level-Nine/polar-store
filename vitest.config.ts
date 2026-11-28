import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    exclude: ['node_modules/**', '.nuxt/**', '.output/**'],
    environment: 'node',
    globalSetup: ['tests/global-setup.ts'],
    setupFiles: ['tests/setup.ts'],
    // One shared dev server + one SQLite DB — run test files sequentially
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 240_000,
    teardownTimeout: 30_000,
    pool: 'forks'
  }
})

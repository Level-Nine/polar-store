/**
 * tests/setup.ts — per-test-file environment (vitest.config.ts → setupFiles).
 * Exposes shared HTTP helpers so every test file talks to the one dev server
 * started by tests/global-setup.ts.
 */
import { installTestApi, type TestApi } from './helpers'

declare global {
  // eslint-disable-next-line no-var
  var testApi: TestApi
}

installTestApi()

export {}

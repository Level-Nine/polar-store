/**
 * tests/helpers.ts — tiny cookie-aware HTTP client for endpoint tests.
 *
 * Every helper talks to the shared dev server from tests/global-setup.ts
 * (process.env.NUXT_TEST_BASE_URL). Cookies (session + chat + guest) are kept
 * per client instance so tests can exercise full auth flows.
 */
// Endpoint tests talk to the standalone API server directly.
// (Servers bind `localhost` — often IPv6 ::1 on Windows — use `localhost`, not 127.0.0.1.)
export const API_URL = process.env.API_TEST_BASE_URL || `http://localhost:${process.env.API_TEST_PORT || '4445'}`
export const BASE_URL = API_URL
// Page/HTML tests talk to the customer app (its /api proxy forwards to the API server).
export const PAGE_URL = process.env.NUXT_TEST_BASE_URL || `http://localhost:${process.env.NUXT_TEST_PORT || '4444'}`

export interface ApiResponse<T = any> {
  status: number
  ok: boolean
  data: T
  headers: Headers
}

export class TestClient {
  private cookies = new Map<string, string>()

  cookieHeader(): string {
    return [...this.cookies.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
  }

  setCookieFrom(headers: Headers): void {
    const raw = typeof (headers as any).getSetCookie === 'function'
      ? (headers as any).getSetCookie() as string[]
      : (headers.get('set-cookie') ? [headers.get('set-cookie')!] : [])
    for (const line of raw) {
      const [pair] = line.split(';')
      const eq = pair.indexOf('=')
      if (eq < 0) continue
      const name = pair.slice(0, eq).trim()
      const value = pair.slice(eq + 1).trim()
      if (value === '' || /Max-Age=0/i.test(line)) this.cookies.delete(name)
      else this.cookies.set(name, value)
    }
  }

  async request<T = any>(
    method: string,
    path: string,
    opts: { body?: unknown; headers?: Record<string, string>; redirect?: RequestRedirect } = {}
  ): Promise<ApiResponse<T>> {
    const headers: Record<string, string> = { accept: 'application/json', ...opts.headers }
    const cookie = this.cookieHeader()
    if (cookie) headers.cookie = cookie
    let body: string | undefined
    if (opts.body !== undefined) {
      headers['content-type'] = headers['content-type'] ?? 'application/json'
      body = typeof opts.body === 'string' ? opts.body : JSON.stringify(opts.body)
    }
    const res = await fetch(BASE_URL + path, {
      method,
      headers,
      body,
      redirect: opts.redirect ?? 'manual'
    })
    this.setCookieFrom(res.headers)

    const text = await res.text()
    let data: any = text
    const ct = res.headers.get('content-type') ?? ''
    if (ct.includes('application/json') && text) {
      try { data = JSON.parse(text) } catch { /* keep text */ }
    }
    return { status: res.status, ok: res.ok, data, headers: res.headers }
  }

  get<T = any>(path: string, headers?: Record<string, string>) {
    return this.request<T>('GET', path, { headers })
  }
  post<T = any>(path: string, body?: unknown, headers?: Record<string, string>) {
    return this.request<T>('POST', path, { body, headers })
  }
  patch<T = any>(path: string, body?: unknown, headers?: Record<string, string>) {
    return this.request<T>('PATCH', path, { body, headers })
  }
  put<T = any>(path: string, body?: unknown, headers?: Record<string, string>) {
    return this.request<T>('PUT', path, { body, headers })
  }
  delete<T = any>(path: string, headers?: Record<string, string>) {
    return this.request<T>('DELETE', path, { headers })
  }

  /** Register a fresh user and return { user, email, password } (unique per call). */
  async registerUser(prefix = 'user') {
    const email = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`
    const password = 'Test1234!'
    const res = await this.post('/api/auth/register', { email, password, name: `${prefix} test` })
    if (!res.ok) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.data)}`)
    return { user: res.data.user, email, password }
  }

  /** Log in with explicit credentials (returns the API response). */
  login(email: string, password: string) {
    return this.post('/api/auth/login', { email, password })
  }
}

export function client(): TestClient {
  return new TestClient()
}

/** Unique entity name helper — keeps parallel-ish tests collision-free. */
export const uniq = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

export interface TestApi {
  client: typeof client
  TestClient: typeof TestClient
  BASE_URL: string
  uniq: typeof uniq
}

export function installTestApi(): void {
  const api: TestApi = { client, TestClient, BASE_URL, uniq }
  ;(globalThis as any).testApi = api
}

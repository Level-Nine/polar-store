export interface SessionUser {
  id: string
  email: string
  name?: string | null
  avatar_url?: string | null
  account_type?: string
  roles?: string[]
  [key: string]: any
}

/**
 * Session state shared across pages — fetches /api/auth/me once per app load
 * and exposes login/logout helpers that keep the state in sync.
 */
export function useAuth() {
  const user = useState<SessionUser | null>('auth-user', () => null)
  const loaded = useState<boolean>('auth-loaded', () => false)

  async function ensureLoaded(force = false): Promise<SessionUser | null> {
    if (loaded.value && !force) return user.value
    try {
      const res = await $fetch<{ user: SessionUser }>('/api/auth/me')
      user.value = res.user
    } catch {
      user.value = null
    }
    loaded.value = true
    return user.value
  }

  async function login(email: string, password: string) {
    const res = await $fetch<{ user: SessionUser }>('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    })
    user.value = res.user
    loaded.value = true
    return res.user
  }

  async function register(payload: { email: string; password: string; name?: string }) {
    const res = await $fetch<{ user: SessionUser }>('/api/auth/register', {
      method: 'POST',
      body: payload
    })
    user.value = res.user
    loaded.value = true
    return res.user
  }

  async function logout() {
    try {
      await $fetch('/api/auth/logout', { method: 'POST' })
    } finally {
      user.value = null
      loaded.value = true
    }
  }

  const isLoggedIn = computed(() => !!user.value)

  return { user, loaded, isLoggedIn, ensureLoaded, login, register, logout }
}

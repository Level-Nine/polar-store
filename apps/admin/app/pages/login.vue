<template>
  <div class="page-backdrop portal-login">
    <form class="glass login-card" @submit.prevent="submit">
      <h1>Admin Panel</h1>
      <p class="muted">Sign in with an administrator account.</p>
      <p v-if="forbidden" class="forbidden" role="alert">{{ forbidden }}</p>

      <label for="email">Email</label>
      <input
        id="email"
        v-model="email"
        type="email"
        required
        autocomplete="username"
        placeholder="you@example.com"
      >

      <label for="password">Password</label>
      <input
        id="password"
        v-model="password"
        type="password"
        required
        autocomplete="current-password"
        placeholder="••••••••"
      >

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" :disabled="busy">{{ busy ? 'Signing in…' : 'Sign in' }}</button>
    </form>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { login } = useAuth()

// Same rule the API uses for admin access: admin OR super_admin.
const REQUIRED_ROLES = ['admin', 'super_admin']
const email = ref('')
const password = ref('')
const busy = ref(false)
const error = ref('')

const forbidden = computed(() =>
  route.query.forbidden
    ? `Your account doesn't have access to this portal (required role: ${String(route.query.forbidden)}).`
    : ''
)

async function submit() {
  busy.value = true
  error.value = ''
  try {
    const u = await login(email.value, password.value)
    const roles = u?.roles ?? []
    if (!REQUIRED_ROLES.some(r => roles.includes(r))) {
      error.value = 'This account does not have admin access (needs: admin or super_admin).'
      return
    }
    const next = String(route.query.next || '/')
    await router.push(next.startsWith('/') ? next : '/')
  } catch (e: any) {
    error.value = e?.data?.message || e?.statusMessage || 'Sign in failed — check your credentials.'
  } finally {
    busy.value = false
  }
}
</script>

<style scoped>
.portal-login {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 1.5rem;
}
.login-card {
  width: min(420px, 100%);
  display: grid;
  gap: 0.75rem;
  padding: 1.75rem;
  border-radius: 18px;
}
.login-card h1 {
  margin: 0 0 0.25rem;
}
.login-card label {
  font-size: 0.85rem;
  font-weight: 600;
}
.login-card input {
  width: 100%;
  padding: 0.65rem 0.8rem;
  border-radius: 10px;
  border: 1px solid var(--border, rgba(128, 128, 128, 0.45));
  background: transparent;
  color: inherit;
  font: inherit;
}
.login-card button {
  margin-top: 0.5rem;
  padding: 0.7rem;
  border-radius: 10px;
  border: 0;
  font-weight: 700;
  cursor: pointer;
  background: var(--accent, #4f7cff);
  color: #fff;
}
.login-card button:disabled {
  opacity: 0.6;
  cursor: wait;
}
.error {
  color: #d33;
  font-size: 0.9rem;
  margin: 0;
}
.forbidden {
  color: #b76e00;
  font-size: 0.9rem;
  margin: 0;
}
.muted {
  opacity: 0.75;
  margin: 0;
}
</style>

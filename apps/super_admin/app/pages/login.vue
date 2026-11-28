<template>
  <div class="page-backdrop portal-login">
    <form class="glass login-card" @submit.prevent="submit">
      <h1>Super Admin Portal</h1>
      <p class="muted">Protected platform access requires an authenticator code.</p>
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
        :disabled="twoFactorPending"
      >

      <section v-if="setupSecret" class="setup-box">
        <strong>Set up your authenticator</strong>
        <p>Save this secret in your authenticator app, then enter the generated 6-digit code below. Keep this secret private.</p>
        <code>{{ setupSecret }}</code>
        <a v-if="setupUri" :href="setupUri">Open authenticator setup link</a>
      </section>
      <label v-if="twoFactorPending" for="code">Authenticator code</label>
      <input
        v-if="twoFactorPending"
        id="code"
        v-model="code"
        inputmode="numeric"
        autocomplete="one-time-code"
        pattern="[0-9]{6}"
        maxlength="6"
        required
        placeholder="6-digit code"
      >

      <p v-if="error" class="error" role="alert">{{ error }}</p>
      <button type="submit" :disabled="busy">{{ busy ? 'Verifying…' : twoFactorPending ? 'Verify and sign in' : 'Continue' }}</button>
    </form>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { ensureLoaded, logout } = useAuth()

const REQUIRED_ROLES = ['super_admin']
const email = ref('')
const password = ref('')
const code = ref('')
const twoFactorPending = ref(false)
const setupSecret = ref('')
const setupUri = ref('')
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
    const result = await $fetch<any>('/api/auth/admin/login', {
      method: 'POST',
      body: { email: email.value, password: password.value, ...(twoFactorPending.value ? { code: code.value } : {}) }
    })
    if (result.requires_2fa_setup) {
      setupSecret.value = result.secret || ''
      setupUri.value = result.otpauth_url || ''
      twoFactorPending.value = true
      error.value = ''
      return
    }
    if (result.requires_2fa) {
      twoFactorPending.value = true
      error.value = ''
      return
    }
    if (result.password_expired) {
      error.value = result.message || 'Password expired. Reset it before signing in.'
      return
    }
    const u = await ensureLoaded(true)
    const roles = u?.roles ?? []
    if (!REQUIRED_ROLES.some(r => roles.includes(r))) {
      await logout()
      error.value = `This account does not have super_admin portal access (needs: ${REQUIRED_ROLES.join(', ')}).`
      return
    }
    const next = String(route.query.next || '/')
    await router.push(next.startsWith('/') ? next : '/')
  } catch (e: any) {
    error.value = e?.data?.message || e?.statusMessage || 'Sign in failed — check your credentials and authenticator code.'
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
.setup-box {
  display: grid;
  gap: .45rem;
  padding: .8rem;
  border: 1px solid var(--border, rgba(128, 128, 128, .45));
  border-radius: 10px;
  font-size: .88rem;
}
.setup-box p { margin: 0; opacity: .8; }
.setup-box code { overflow-wrap: anywhere; font-weight: 700; }
.setup-box a { color: var(--accent, #4f7cff); }
.muted {
  opacity: 0.75;
  margin: 0;
}
</style>

<template>
  <div class="enter" style="max-width: 440px; margin: 0 auto">
    <h1 class="page-title">Sign in</h1>
    <form class="list-card glass" novalidate @submit.prevent="submit">
      <div class="field">
        <label for="email">Email or username</label>
        <input id="email" v-model="email" type="text" autocomplete="email" required :aria-invalid="!!error" placeholder="you@example.com or customer_user">
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" v-model="password" type="password" autocomplete="current-password" required :aria-invalid="!!error">
      </div>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="button primary" type="submit" style="width: 100%" :disabled="busy">
        {{ busy ? 'Signing in…' : 'Sign in' }}
      </button>
      <p style="margin-top: var(--s-3); font-size: var(--fs-sm)">
        No account? <NuxtLink :to="`/register${next ? `?next=${next}` : ''}`">Create one</NuxtLink>
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { login } = useAuth()

const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const next = computed(() => String(route.query.next ?? '/account'))

async function submit() {
  error.value = ''
  if (!isValidIdentifier(email.value)) {
    error.value = 'Enter a valid email address or username.'
    return
  }
  busy.value = true
  try {
    await login(email.value, password.value)
    await router.push(next.value)
  } catch (err: any) {
    error.value = err?.data?.message ?? 'Sign in failed.'
  } finally {
    busy.value = false
  }
}

useSeoMeta({ title: 'Sign in — Store Front' })
</script>

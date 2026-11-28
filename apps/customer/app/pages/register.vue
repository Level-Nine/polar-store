<template>
  <div class="enter" style="max-width: 440px; margin: 0 auto">
    <h1 class="page-title">Create your account</h1>
    <form class="list-card glass" novalidate @submit.prevent="submit">
      <div class="field">
        <label for="name">Full name</label>
        <input id="name" v-model="name" type="text" autocomplete="name" placeholder="Jane Shopper">
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="email" type="email" autocomplete="email" required :aria-invalid="!!emailError">
        <p v-if="emailError" class="field-error">{{ emailError }}</p>
      </div>
      <div class="field">
        <label for="password">Password</label>
        <input id="password" v-model="password" type="password" autocomplete="new-password" required :aria-invalid="!!passwordError">
        <p v-if="passwordError" class="field-error">{{ passwordError }}</p>
      </div>
      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="button primary" type="submit" style="width: 100%" :disabled="busy">
        {{ busy ? 'Creating…' : 'Create account' }}
      </button>
      <p style="margin-top: var(--s-3); font-size: var(--fs-sm)">
        Already registered? <NuxtLink :to="`/login${next ? `?next=${next}` : ''}`">Sign in</NuxtLink>
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const { register } = useAuth()

const name = ref('')
const email = ref('')
const password = ref('')
const error = ref('')
const busy = ref(false)
const next = computed(() => String(route.query.next ?? '/account'))

const emailError = computed(() => (email.value && !isValidEmail(email.value) ? 'Enter a valid email address.' : ''))
const passwordError = computed(() => {
  if (!password.value) return ''
  const issues = passwordIssues(password.value)
  return issues.map(i => i.message).join(' ')
})

async function submit() {
  error.value = ''
  if (!isValidEmail(email.value) || passwordIssues(password.value).length) {
    error.value = 'Fix the highlighted fields.'
    return
  }
  busy.value = true
  try {
    await register({ email: email.value, password: password.value, name: name.value || undefined })
    await router.push(next.value)
  } catch (err: any) {
    error.value = err?.data?.message ?? 'Registration failed.'
  } finally {
    busy.value = false
  }
}

useSeoMeta({ title: 'Create account — Store Front' })
</script>

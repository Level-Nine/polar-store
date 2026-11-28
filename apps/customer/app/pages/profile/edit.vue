<template>
  <div class="enter">
    <NuxtLink to="/profile" class="button back">← Back to profile</NuxtLink>
    <h1 class="page-title">Edit profile</h1>

    <form class="list-card glass" novalidate @submit.prevent="save">
      <div class="field">
        <label for="name">Full name</label>
        <input id="name" v-model="form.name" type="text" autocomplete="name" />
      </div>
      <div class="field">
        <label for="email">Email</label>
        <input id="email" v-model="form.email" type="email" autocomplete="email" :readonly="true" />
        <p v-if="user.email_verified_at" class="hint">Verified ✓</p>
        <p v-else class="hint">Not verified</p>
      </div>
      <div class="field">
        <label for="phone">Phone</label>
        <input id="phone" v-model="form.phone" type="tel" autocomplete="tel" />
      </div>
      <div class="field">
        <label for="avatar">Avatar URL</label>
        <input id="avatar" v-model="form.avatar_url" type="url" autocomplete="url" placeholder="https://..." />
      </div>

      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="button primary" type="submit" :disabled="busy">{{ busy ? 'Saving…' : 'Save changes' }}</button>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user, refresh } = useAuth()
const error = ref('')
const busy = ref(false)
const form = reactive({ name: '', email: '', phone: '', avatar_url: '' })

watch(
  () => user.value,
  (u) => {
    if (u) {
      form.name = u.name || ''
      form.email = u.email || ''
      form.phone = u.phone || ''
      form.avatar_url = u.avatar_url || ''
    }
  },
  { immediate: true }
)

async function save() {
  error.value = ''
  busy.value = true
  try {
    await $fetch('/api/auth/profile', {
      method: 'PATCH',
      body: {
        name: form.name,
        phone: form.phone,
        avatar_url: form.avatar_url
      }
    })
    await refresh()
  } catch (err: any) {
    error.value = err?.data?.message ?? 'Could not save changes.'
  } finally {
    busy.value = false
  }
}

useSeoMeta({ title: 'Edit profile — Store Front' })
</script>

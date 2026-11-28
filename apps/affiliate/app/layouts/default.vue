<template>
  <DashboardShell
    portal-name="Affiliate"
    role="affiliate"
    :user-name="firstName"
    :groups="nav"
    @sign-out="signOut"
  >
    <slot />
  </DashboardShell>
</template>

<script setup lang="ts">
const { user, ensureLoaded, logout } = useAuth()
const firstName = computed(() => (user.value?.name || user.value?.email || '').split(' ')[0])
const nav = [{ label: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: '⌂' }] }]

async function signOut() {
  await logout()
  await navigateTo('/login')
}

onMounted(() => {
  ensureLoaded()
})
</script>

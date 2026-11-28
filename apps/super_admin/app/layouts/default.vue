<template>
  <DashboardShell
    portal-name="Super Admin"
    role="super_admin"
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
const nav = [
  { label: 'Platform', items: [
    { to: '/', label: 'Overview', icon: '⌂' },
    { to: '/tenants', label: 'Tenants', icon: '🏬' },
    { to: '/plans', label: 'Plans & billing', icon: '💳' },
    { to: '/operations', label: 'Operations', icon: '🧭' }
  ] },
  { label: 'Governance', items: [
    { to: '/audit', label: 'Audit log', icon: '🧾' },
    { to: '/settings', label: 'Global settings', icon: '⚙️' }
  ] }
]

async function signOut() {
  await logout()
  await navigateTo('/login')
}

onMounted(() => {
  ensureLoaded()
})
</script>

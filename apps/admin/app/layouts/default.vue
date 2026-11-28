<template>
  <DashboardShell
    portal-name="Admin"
    role="admin"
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

interface NavItem { to: string; label: string; icon?: string }
interface NavGroup { label: string; items: NavItem[] }

const nav: NavGroup[] = [
  { label: 'Overview', items: [
    { to: '/', label: 'Dashboard', icon: '⌂' },
    { to: '/analytics', label: 'Analytics', icon: '▥' },
    { to: '/reports', label: 'Reports', icon: '▤' }
  ] },
  { label: 'Catalog', items: [
    { to: '/products', label: 'Products', icon: '▣' },
    { to: '/catalog', label: 'Categories & brands', icon: '◇' },
    { to: '/pricing', label: 'Wholesale pricing', icon: '＄' },
    { to: '/inventory', label: 'Inventory', icon: '▦' },
    { to: '/digital', label: 'Digital products', icon: '▧' }
  ] },
  { label: 'Orders', items: [
    { to: '/orders', label: 'Orders', icon: '▤' },
    { to: '/returns', label: 'Returns', icon: '↶' },
    { to: '/quotes', label: 'Wholesale quotes', icon: '▱' },
    { to: '/payments', label: 'Payments', icon: '＄' },
    { to: '/shipping', label: 'Shipping & slots', icon: '⇢' }
  ] },
  { label: 'Customers', items: [
    { to: '/customers', label: 'Customers', icon: '♙' },
    { to: '/wholesale', label: 'Wholesale buyers', icon: '♧' },
    { to: '/reviews', label: 'Reviews', icon: '☆' }
  ] },
  { label: 'Marketing', items: [
    { to: '/coupons', label: 'Coupons', icon: '％' },
    { to: '/banners', label: 'Banners', icon: '▱' },
    { to: '/loyalty', label: 'Loyalty', icon: '♡' },
    { to: '/gift-cards', label: 'Gift cards', icon: '▣' },
    { to: '/affiliates', label: 'Affiliates', icon: '♧' },
    { to: '/ai', label: 'AI & search', icon: '✧' }
  ] },
  { label: 'Content', items: [
    { to: '/content', label: 'Articles', icon: '▤' },
    { to: '/support', label: 'Support tickets', icon: '◌' },
    { to: '/notifications', label: 'Notifications', icon: '♧' }
  ] },
  { label: 'Settings', items: [
    { to: '/settings', label: 'Store settings', icon: '⚙' },
    { to: '/theme', label: 'Theme & appearance', icon: '◐' },
    { to: '/seo', label: 'SEO & marketing', icon: '⌕' },
    { to: '/localization', label: 'Localization', icon: '◎' },
    { to: '/integrations', label: 'Integrations & API', icon: '⌘' },
    { to: '/import-export', label: 'Import / export', icon: '⇅' },
    { to: '/retention', label: 'Retention flows', icon: '↗' },
    { to: '/security', label: 'Security & audit', icon: '◇' },
    { to: '/maintenance', label: 'Maintenance', icon: '⚒' },
    { to: '/staff', label: 'Staff & roles', icon: '♙' }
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

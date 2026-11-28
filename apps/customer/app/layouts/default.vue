<template>
  <div class="page-backdrop">
    <header class="site-header glass">
      <NuxtLink to="/" class="brand">Store<span>Front</span></NuxtLink>

      <form class="header-search" role="search" @submit.prevent="goSearch">
        <label class="sr-only" for="global-search">Search products</label>
        <input
          id="global-search"
          v-model="q"
          type="search"
          placeholder="Search products, brands, articles…"
          autocomplete="off"
        >
      </form>

      <nav class="header-actions" aria-label="Quick actions">
        <NuxtLink to="/compare" class="header-btn" title="Compare products">
          <span aria-hidden="true">⇄</span>
          <span class="desktop-only">Compare</span>
        </NuxtLink>
        <NuxtLink to="/wishlist" class="header-btn" title="Saved items">
          <span aria-hidden="true">♡</span>
          <span class="desktop-only">Saved</span>
        </NuxtLink>
        <NuxtLink
          id="notifications-bell"
          to="/account"
          class="header-btn"
          title="Notifications"
          aria-label="Notifications"
        >
          <span aria-hidden="true">🔔</span>
          <span id="bell-badge" class="badge" :class="{ hidden: unread < 1 }">{{ unread > 99 ? '99+' : unread }}</span>
        </NuxtLink>
        <NuxtLink to="/cart" class="header-btn" title="Shopping bag" aria-label="Shopping bag">
          <span aria-hidden="true">🛒</span>
          <span id="cart-count" class="badge" :class="{ hidden: cartCount < 1 }">{{ cartCount }}</span>
        </NuxtLink>
        <NuxtLink v-if="!user" to="/login" class="header-btn">Sign in</NuxtLink>
        <NuxtLink v-else to="/account" class="header-btn">
          <span aria-hidden="true">👤</span>
          <span class="desktop-only">{{ firstName }}</span>
        </NuxtLink>
        <ThemeToggle />
      </nav>
    </header>

    <div class="shell">
      <aside class="side-nav desktop-only" aria-label="Sections">
        <nav class="nav-card glass">
          <NuxtLink to="/">🏠 Home</NuxtLink>
          <NuxtLink to="/shop">🛍 Shop</NuxtLink>
          <NuxtLink to="/cart">🛒 Bag</NuxtLink>
          <NuxtLink to="/wishlist">♡ Saved</NuxtLink>
          <NuxtLink to="/orders">📦 Orders</NuxtLink>
          <NuxtLink to="/compare">⇄ Compare</NuxtLink>
          <NuxtLink to="/articles">📰 Articles</NuxtLink>
          <NuxtLink to="/account">👤 Account</NuxtLink>
          <NuxtLink to="/dev/kit">🎨 Style guide</NuxtLink>
        </nav>
      </aside>

      <main class="page-main">
        <slot />
      </main>
    </div>

    <nav class="bottom-tabbar" aria-label="Primary">
      <NuxtLink to="/shop">🛍<span>Shop</span></NuxtLink>
      <NuxtLink to="/cart">🛒<span>Bag</span></NuxtLink>
      <NuxtLink to="/wishlist">♡<span>Saved</span></NuxtLink>
      <NuxtLink to="/account">👤<span>Account</span></NuxtLink>
    </nav>

    <FabButton to="/shop" label="Start shopping" icon="+" />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()

const q = ref(String(route.query.q ?? ''))
const { user, ensureLoaded } = useAuth()
const { count: cartCount, refresh: refreshCart } = useCart()
const unread = useState<number>('unread-notifications', () => 0)

const firstName = computed(() => (user.value?.name || user.value?.email || '').split(' ')[0])

function goSearch() {
  router.push({ path: '/shop', query: q.value ? { q: q.value } : {} })
}

async function refreshBell() {
  if (!user.value) {
    unread.value = 0
    return
  }
  try {
    const res = await $fetch<{ unread_count: number }>('/api/notifications')
    unread.value = res.unread_count ?? 0
  } catch {
    /* notifications are optional chrome */
  }
}

onMounted(async () => {
  await ensureLoaded()
  await Promise.all([refreshCart(), refreshBell()])
  // keep badges fresh when returning to the tab
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      refreshCart()
      refreshBell()
    }
  })
})
</script>

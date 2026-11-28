<template>
  <div class="dashboard-shell" :class="{ 'dashboard-shell--nav-open': menuOpen }">
    <button
      v-if="menuOpen"
      class="dashboard-sidebar-backdrop"
      type="button"
      aria-label="Close navigation"
      @click="menuOpen = false"
    />

    <aside class="dashboard-sidebar" aria-label="Dashboard navigation">
      <NuxtLink class="dashboard-brand" to="/" @click="menuOpen = false">
        <span class="dashboard-brand-mark" aria-hidden="true">S</span>
        <span class="dashboard-brand-copy">
          <strong>StoreFront</strong>
          <small>{{ portalName }}</small>
        </span>
      </NuxtLink>

      <div class="dashboard-sidebar-label">Workspace</div>
      <nav class="dashboard-nav">
        <section v-for="group in visibleGroups" :key="group.label" class="dashboard-nav-group">
          <h2>{{ group.label }}</h2>
          <NuxtLink
            v-for="item in group.items"
            :key="item.to"
            :to="item.to"
            class="dashboard-nav-link"
            :class="{ 'is-active': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            @click="menuOpen = false"
          >
            <span class="dashboard-nav-icon" aria-hidden="true">{{ item.icon || '•' }}</span>
            <span>{{ item.label }}</span>
          </NuxtLink>
        </section>
        <p v-if="!visibleGroups.length" class="dashboard-nav-empty">No matching sections</p>
      </nav>

      <div class="dashboard-sidebar-footer">
        <span class="dashboard-status-dot" aria-hidden="true" />
        <span>Workspace active</span>
      </div>
    </aside>

    <div class="dashboard-workspace">
      <header class="dashboard-topbar">
        <div class="dashboard-topbar-leading">
          <button
            class="dashboard-menu-toggle"
            type="button"
            :aria-expanded="menuOpen"
            aria-label="Toggle navigation"
            @click="menuOpen = !menuOpen"
          >
            <span aria-hidden="true">☰</span>
          </button>
          <div class="dashboard-breadcrumb">
            <span>{{ portalName }}</span>
            <span aria-hidden="true">/</span>
            <strong>{{ currentTitle }}</strong>
          </div>
        </div>

        <div class="dashboard-topbar-actions">
          <label class="dashboard-nav-search">
            <span aria-hidden="true">⌕</span>
            <input v-model="navQuery" type="search" aria-label="Filter navigation" placeholder="Find a section…" >
            <kbd>/</kbd>
          </label>
          <ThemeToggle />
          <div class="dashboard-account">
            <span class="dashboard-avatar" aria-hidden="true">{{ initials }}</span>
            <span class="dashboard-account-copy">
              <strong>{{ userName || 'Workspace' }}</strong>
              <small>{{ portalName }}</small>
            </span>
          </div>
          <NuxtLink v-if="!userName" to="/login" class="dashboard-signout">Sign in</NuxtLink>
          <button v-else class="dashboard-signout" type="button" @click="$emit('sign-out')">Sign out</button>
        </div>
      </header>

      <main class="dashboard-page-content">
        <slot />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
interface DashboardNavItem {
  to: string
  label: string
  icon?: string
}

interface DashboardNavGroup {
  label: string
  items: DashboardNavItem[]
}

const props = defineProps<{
  portalName: string
  role: string
  userName?: string
  groups: DashboardNavGroup[]
}>()

defineEmits<{
  (event: 'sign-out'): void
}>()

const route = useRoute()
const menuOpen = ref(false)
const navQuery = ref('')

const visibleGroups = computed(() => {
  const query = navQuery.value.trim().toLowerCase()
  if (!query) return props.groups
  return props.groups
    .map(group => ({
      ...group,
      items: group.items.filter(item => item.label.toLowerCase().includes(query))
    }))
    .filter(group => group.items.length > 0)
})

const currentTitle = computed(() => {
  const links = props.groups.flatMap(group => group.items)
  const current = links.find(item => isActive(item.to))
  return current?.label || 'Dashboard'
})

const initials = computed(() => {
  const name = props.userName?.trim()
  if (!name) return props.portalName.slice(0, 1).toUpperCase()
  return name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
})

function isActive(path: string) {
  return path === '/'
    ? route.path === '/'
    : route.path === path || route.path.startsWith(`${path}/`)
}

onMounted(() => {
  document.body.dataset.role = props.role
})
</script>

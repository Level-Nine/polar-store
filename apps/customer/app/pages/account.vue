<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Account</p>
    <h1 class="page-title">Account</h1>

    <div v-if="user" class="stat-grid" style="margin-bottom: var(--s-5)">
      <StatCard label="Signed in as" :value="user.name || user.email" :hint="user.roles?.join(', ') || 'customer'" />
      <StatCard label="Orders" :value="String(orderCount)" hint="lifetime" />
      <StatCard label="Unread alerts" :value="String(unread)" tone="warning" />
    </div>

    <div class="card-grid" style="margin-bottom: var(--s-5)">
      <ActionCard title="Profile & addresses" subtitle="Manage your details" icon="🪪" to="/profile" />
      <ActionCard title="Orders" subtitle="Track and reorder" icon="📦" to="/orders" />
      <ActionCard title="Notifications" subtitle="Updates & alerts" icon="🔔" to="#notifications" />
      <ActionCard title="Support" subtitle="Open a ticket" icon="💬" to="/account/support" />
    </div>

    <section id="notifications" class="list-card glass" style="margin-bottom: var(--s-4)">
      <div class="list-head">
        <h2 class="list-title">Notifications</h2>
        <button v-if="unread" class="button small" type="button" @click="markAllRead">Mark all read</button>
      </div>
      <ul v-if="notifications.length" class="list">
        <li v-for="n in notifications" :key="n.id" class="list-row">
          <span class="list-main">
            <span class="list-item-title" :style="{ opacity: n.read ? 0.6 : 1 }">{{ n.title }}</span>
            <span class="list-item-sub">{{ n.body }} · {{ timeAgo(n.created_at) }}</span>
          </span>
          <StatusPill v-if="!n.read" status="pending" label="New" />
        </li>
      </ul>
      <p v-else class="empty-inline">No notifications yet.</p>
    </section>

    <button class="button danger" type="button" @click="signOut">Sign out</button>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user, logout, ensureLoaded } = useAuth()
const router = useRouter()

const notifications = ref<any[]>([])
const unread = ref(0)
const orderCount = ref(0)

async function load() {
  await ensureLoaded(true)
  const [notifRes, orderRes] = await Promise.all([
    $fetch<{ items: any[]; unread_count: number }>('/api/notifications').catch(() => null),
    $fetch<{ total: number }>('/api/orders').catch(() => null)
  ])
  if (notifRes) {
    notifications.value = notifRes.items
    unread.value = notifRes.unread_count
  }
  if (orderRes) orderCount.value = orderRes.total
}

async function markAllRead() {
  await $fetch('/api/notifications/read-all', { method: 'POST' })
  await load()
}

async function signOut() {
  await logout()
  await router.push('/')
}

onMounted(load)
useSeoMeta({ title: 'Account — Store Front' })
</script>

<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Orders</p>
    <h1 class="page-title">Your orders</h1>

    <div v-if="pending" aria-busy="true"><SkeletonBlock v-for="n in 3" :key="n" shape="text" /></div>

    <div v-else-if="orders.length" class="list-card glass">
      <ul class="list">
        <li v-for="order in orders" :key="order.id" class="list-row">
          <span class="list-main">
            <span class="list-item-title">{{ order.number }}</span>
            <span class="list-item-sub">
              {{ formatDate(order.placed_at) }} · {{ order.items.length }} item{{ order.items.length === 1 ? '' : 's' }}
            </span>
          </span>
          <StatusPill :status="order.status" />
          <span class="list-trailing">{{ formatMoney(order.total, order.currency) }}</span>
          <button
            v-if="order.status === 'pending' || order.status === 'confirmed'"
            class="button small danger"
            type="button"
            @click="cancel(order)"
          >
            Cancel
          </button>
        </li>
      </ul>
    </div>

    <EmptyState
      v-else
      title="No orders yet"
      message="When you place an order it shows up here with live status."
      icon="📦"
      to="/shop"
      action-label="Start shopping"
    />

    <p v-if="message" class="notice" role="status">{{ message }}</p>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const orders = ref<any[]>([])
const pending = ref(true)
const message = ref('')

async function load() {
  const res = await $fetch<{ items: any[] }>('/api/orders')
  orders.value = res.items
}

async function cancel(order: any) {
  message.value = ''
  try {
    await $fetch(`/api/orders/${order.id}/cancel`, { method: 'POST' })
    await load()
    message.value = `Order ${order.number} cancelled.`
  } catch (err: any) {
    message.value = err?.data?.message ?? 'Could not cancel.'
  }
}

onMounted(async () => {
  try {
    await load()
  } finally {
    pending.value = false
  }
})

useSeoMeta({ title: 'Orders — Store Front' })
</script>

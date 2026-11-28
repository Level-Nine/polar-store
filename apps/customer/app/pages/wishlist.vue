<template>
  <div class="enter">
    <h1 class="page-title">Saved items</h1>

    <div v-if="pending" aria-busy="true"><SkeletonBlock shape="card" /></div>

    <div v-else-if="items.length" class="card-grid">
      <div v-for="entry in items" :key="entry.id" style="display: flex; flex-direction: column; gap: var(--s-2)">
        <ProductCard :product="entry.product" />
        <button class="button small danger" type="button" @click="remove(entry.product.id)">Remove</button>
      </div>
    </div>

    <EmptyState
      v-else
      title="Nothing saved yet"
      message="Tap ♡ on any product to keep it here."
      icon="♡"
      to="/shop"
      action-label="Browse products"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const items = ref<any[]>([])
const pending = ref(true)

async function load() {
  const res = await $fetch<{ items: any[] }>('/api/wishlist')
  items.value = res.items
}

async function remove(productId: string) {
  await $fetch(`/api/wishlist/${productId}`, { method: 'DELETE' })
  await load()
}

onMounted(async () => {
  try {
    await load()
  } finally {
    pending.value = false
  }
})

useSeoMeta({ title: 'Saved — Store Front' })
</script>

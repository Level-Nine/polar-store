<template>
  <div class="enter">
    <h1 class="page-title">Compare products</h1>
    <p style="color: var(--c-text-2)">Side-by-side comparison of up to 4 products (saved locally).</p>

    <div v-if="products.length" style="overflow-x: auto">
      <table class="compare-table">
        <caption class="sr-only">Product comparison table</caption>
        <thead>
          <tr>
            <th scope="col">Attribute</th>
            <th v-for="p in products" :key="p.id" scope="col">{{ p.title }}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Price</th>
            <td v-for="p in products" :key="p.id">{{ formatMoney(p.price, p.currency) }}</td>
          </tr>
          <tr>
            <th scope="row">Brand</th>
            <td v-for="p in products" :key="p.id">{{ p.brand?.name || '—' }}</td>
          </tr>
          <tr>
            <th scope="row">Rating</th>
            <td v-for="p in products" :key="p.id">{{ p.rating_avg.toFixed(1) }} ({{ p.rating_count }})</td>
          </tr>
          <tr>
            <th scope="row">Stock</th>
            <td v-for="p in products" :key="p.id">{{ p.in_stock ? `${p.stock} in stock` : 'Out of stock' }}</td>
          </tr>
          <tr>
            <th scope="row">Actions</th>
            <td v-for="p in products" :key="p.id">
              <NuxtLink class="button small" :to="`/product/${p.slug}`">View</NuxtLink>
            </td>
          </tr>
        </tbody>
      </table>
      <button class="button small ghost" type="button" style="margin-top: var(--s-3)" @click="clear">Clear comparison</button>
    </div>

    <EmptyState
      v-else
      title="Nothing to compare"
      message="Open a product and tap ⇄ Compare — you can compare up to 4."
      icon="⇄"
      to="/shop"
      action-label="Browse products"
    />
  </div>
</template>

<script setup lang="ts">
const products = ref<any[]>([])

function clear() {
  localStorage.removeItem('sf_compare')
  products.value = []
}

onMounted(async () => {
  const ids: string[] = JSON.parse(localStorage.getItem('sf_compare') ?? '[]')
  if (!ids.length) return
  // ids are product ids — resolve via the list endpoint by id filter is not available,
  // so fetch each product through the catalog search of the store list once.
  const all = await $fetch<{ items: any[] }>('/api/products', { query: { perPage: 50 } }).catch(() => null)
  const byId = new Map((all?.items ?? []).map((p: any) => [p.id, p]))
  products.value = ids.map(id => byId.get(id)).filter(Boolean)
})

useSeoMeta({ title: 'Compare — Store Front' })
</script>

<style scoped>
.compare-table {
  width: 100%;
  border-collapse: collapse;
  background: var(--c-surface-solid);
  border: 1px solid var(--c-border);
  border-radius: var(--r-md);
}

.compare-table th,
.compare-table td {
  padding: var(--s-3);
  border-bottom: 1px solid var(--c-border);
  text-align: left;
}

.compare-table thead th {
  font-family: var(--serif);
  background: var(--c-bg-2);
}
</style>

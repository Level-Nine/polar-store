<template>
  <section class="admin-inventory">
    <h2>Inventory Management</h2>
    <p>Stock levels, low-stock alerts, and adjustments (Admin 6).</p>

    <div class="toolbar">
      <button @click="showAdjust = true">➕ Adjust Stock</button>
      <input v-model="search" placeholder="Search by product..." />
    </div>

    <div v-if="showAdjust" class="form-overlay">
      <div class="form-card">
        <h3>Stock Adjustment</h3>
        <form @submit.prevent="adjustStock">
          <input v-model="adjForm.product_id" placeholder="Product ID" required />
          <input v-model.number="adjForm.quantity" type="number" placeholder="Quantity (negative to reduce)" required />
          <input v-model="adjForm.reason" placeholder="Reason" required />
          <div class="form-actions">
            <button type="submit">Apply</button>
            <button @click="showAdjust = false" type="button">Cancel</button>
          </div>
        </form>
      </div>
    </div>

    <div class="low-stock-alert" v-if="lowStock.length">
      <h3>⚠️ Low Stock Alerts</h3>
      <ul>
        <li v-for="item in lowStock" :key="item.id">
          {{ item.title }} — {{ item.stock }} in stock (threshold: {{ item.threshold }})
        </li>
      </ul>
    </div>

    <table class="data-table">
      <thead>
        <tr><th>Product</th><th>SKU</th><th>Stock</th><th>Threshold</th></tr>
      </thead>
      <tbody>
        <tr v-for="item in inventory" :key="item.id">
          <td>{{ item.title }}</td>
          <td>{{ item.sku }}</td>
          <td :class="{ 'low': item.stock < item.threshold }">{{ item.stock }}</td>
          <td>{{ item.threshold }}</td>
        </tr>
      </tbody>
    </table>
  </section>
</template>

<script setup>
const search = ref('')
const showAdjust = ref(false)
const adjForm = ref({ product_id: '', quantity: 0, reason: '' })

const { data: inventory, refresh: refreshInventory } = await useAsyncData('inventory', () =>
  $fetch('/api/admin/inventory')
)

const lowStock = computed(() =>
  inventory.value?.filter(item => item.stock < item.threshold) || []
)

const adjustStock = async () => {
  await $fetch('/api/admin/inventory/adjust', { method: 'POST', body: adjForm.value })
  showAdjust.value = false
  adjForm.value = { product_id: '', quantity: 0, reason: '' }
  await refreshInventory()
}
</script>

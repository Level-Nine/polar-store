<template>
  <section class="admin-orders">
    <h2>Order Management</h2>
    <p>View, filter, and update orders (Admin 8).</p>

    <div class="toolbar">
      <select v-model="filter.status">
        <option value="">All Statuses</option>
        <option value="pending">Pending</option>
        <option value="paid">Paid</option>
        <option value="shipped">Shipped</option>
        <option value="delivered">Delivered</option>
        <option value="cancelled">Cancelled</option>
      </select>
      <input v-model="search" placeholder="Search by order number..." />
    </div>

    <table class="data-table">
      <thead>
        <tr>
          <th>Order #</th><th>Customer</th><th>Total</th><th>Status</th><th>Fulfillment</th><th>Actions</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="order in filteredOrders" :key="order.id">
          <td>{{ order.number }}</td>
          <td>{{ order.user?.name || order.user?.email }}</td>
          <td>${{ order.total }}</td>
          <td>
            <select v-model="order.status" @change="updateOrderStatus(order)">
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="shipped">Shipped</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </td>
          <td>{{ order.fulfillment }}</td>
          <td>
            <button @click="viewOrder(order)">👁️</button>
            <button v-if="order.fulfillment === 'shipping'" @click="assignCourier(order)">📦</button>
          </td>
        </tr>
      </tbody>
    </table>

    <div v-if="selectedOrder" class="order-detail">
      <h3>Order {{ selectedOrder.number }} — Details</h3>
      <ul>
        <li v-for="item in selectedOrder.items" :key="item.id">
          {{ item.product?.title }} — {{ item.quantity }} × ${{ item.price }}
        </li>
      </ul>
      <button @click="selectedOrder = null">Close</button>
    </div>
  </section>
</template>

<script setup>
const search = ref('')
const filter = ref({ status: '' })
const selectedOrder = ref(null)

const { data: orders, refresh: refreshOrders } = await useAsyncData('orders', () =>
  $fetch('/api/admin/orders')
)

const filteredOrders = computed(() => {
  let result = orders.value || []
  if (filter.value.status) {
    result = result.filter(o => o.status === filter.value.status)
  }
  return result
})

const updateOrderStatus = async (order) => {
  await $fetch(`/api/admin/orders/${order.id}/status`, {
    method: 'POST',
    body: { status: order.status }
  })
  await refreshOrders()
}

const viewOrder = (order) => {
  selectedOrder.value = order
}

const assignCourier = async (order) => {
  const courierId = prompt('Enter courier user ID:')
  if (courierId) {
    await $fetch(`/api/admin/orders/${order.id}/assign-courier`, {
      method: 'POST',
      body: { courier_id: courierId }
    })
  }
}
</script>

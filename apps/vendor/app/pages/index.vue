<template>
  <portal-dashboard
    title="Vendor Portal"
    subtitle="Manage products, orders, and payouts"
    portal-icon="🏪"
    :stat-cards="statCards"
  >
    <template #content>
      <div class="dashboard-grid">
        <div class="widget-card glass">
          <h3>Products</h3>
          <p class="widget-sub">Your catalog and inventory status</p>
          <ul class="product-list">
            <li v-for="p in products" :key="p.id">
              <div class="prod-info">
                <NuxtLink :to="`/products/${p.id}`">{{ p.name }}</NuxtLink>
                <span class="prod-stock">{{ p.stock }} in stock</span>
              </div>
              <span class="prod-status" :class="p.status">{{ p.status }}</span>
            </li>
          </ul>
        </div>

        <div class="widget-card glass">
          <h3>Orders & Payouts</h3>
          <p class="widget-sub">Recent orders and pending payouts</p>
          <ul class="order-list">
            <li v-for="o in vendorOrders" :key="o.id">
              <div class="order-info">
                <NuxtLink :to="`/orders/${o.id}`">{{ o.number }}</NuxtLink>
                <span class="order-customer">{{ o.customer }}</span>
              </div>
              <span class="order-total">${{ o.total }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="widget-card glass widget-wide">
        <h3>Payout Summary</h3>
        <div class="payout-grid">
          <div class="payout-item">
            <span class="payout-label">Available Balance</span>
            <span class="payout-value">${{ availableBalance.toFixed(2) }}</span>
          </div>
          <div class="payout-item">
            <span class="payout-label">Pending Payout</span>
            <span class="payout-value warning">${{ pendingPayout.toFixed(2) }}</span>
          </div>
          <div class="payout-item">
            <span class="payout-label">Last Payout</span>
            <span class="payout-value">${{ lastPayout.toFixed(2) }}</span>
          </div>
        </div>
      </div>
    </template>
  </portal-dashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user } = useAuth()

const statCards = ref([
  { label: 'Active Products', value: user?.active_products || 47, icon: '📦', change: 5, trend: 'up' },
  { label: 'Pending Orders', value: user?.pending_orders || 8, icon: '📋', change: -2, trend: 'down' },
  { label: 'Revenue (30d)', value: '$' + (user?.revenue_30d || 12450).toLocaleString(), icon: '💰', change: 18.5, trend: 'up' }
])

const products = ref([
  { id: 'P-101', name: 'Wireless Headphones Pro', stock: 142, status: 'active' },
  { id: 'P-102', name: 'USB-C Hub 7-in-1', stock: 8, status: 'low_stock' },
  { id: 'P-103', name: 'Mechanical Keyboard RGB', stock: 0, status: 'out_of_stock' },
  { id: 'P-104', name: 'Ergonomic Mouse Vertical', stock: 67, status: 'active' },
])

const vendorOrders = ref([
  { id: 'ORD-5001', number: 'ORD-5001', customer: 'John Smith', total: 299.99 },
  { id: 'ORD-5002', number: 'ORD-5002', customer: 'Sarah Chen', total: 149.50 },
  { id: 'ORD-5003', number: 'ORD-5003', customer: 'Mike Johnson', total: 89.99 },
])

const availableBalance = ref(3420.50)
const pendingPayout = ref(1250.00)
const lastPayout = ref(2180.75)
</script>

<style scoped>
.dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: var(--s-4); padding: 0 var(--s-4) var(--s-4); }
.widget-card { border-radius: var(--r-lg); padding: var(--s-4); display: flex; flex-direction: column; gap: var(--s-2); }
.widget-card h3 { font-size: var(--fs-lg); font-weight: 600; }
.widget-sub { font-size: var(--fs-sm); color: var(--c-text-3); margin-bottom: var(--s-2); }
.widget-wide { margin: 0 var(--s-4) var(--s-4); }
.product-list, .order-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.product-list li, .order-list li { display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); padding: var(--s-2) var(--s-3); border-radius: var(--r-sm); background: var(--c-surface-solid); }
.product-list li:hover, .order-list li:hover { background: var(--c-accent-soft); }
.prod-info, .order-info { display: flex; flex-direction: column; gap: 2px; }
.prod-stock { font-size: var(--fs-xs); color: var(--c-text-3); }
.prod-stock:has(+ .prod-status.out_of_stock) { color: var(--c-danger); }
.prod-status, .prod-status { font-size: var(--fs-xs); font-weight: 600; padding: 2px var(--s-2); border-radius: var(--r-pill); }
.prod-status.active { background: rgba(23,166,115,0.15); color: var(--c-success); }
.prod-status.low_stock { background: rgba(217,148,0,0.15); color: var(--c-warning); }
.prod-status.out_of_stock { background: rgba(229,72,77,0.15); color: var(--c-danger); }
.order-customer { font-size: var(--fs-xs); color: var(--c-text-3); }
.order-total { font-weight: 600; }
.payout-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: var(--s-4); margin-top: var(--s-4); padding-top: var(--s-4); border-top: 1px solid var(--c-border); }
.payout-item { display: flex; flex-direction: column; gap: var(--s-1); }
.payout-label { font-size: var(--fs-sm); color: var(--c-text-3); }
.payout-value { font-size: var(--fs-xl); font-weight: 700; }
.payout-value.warning { color: var(--c-warning); }
</style>

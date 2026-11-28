<template>
  <portal-dashboard
    title="Courier Portal"
    subtitle="Manage shipments, routes, and delivery performance"
    portal-icon="🚚"
    :stat-cards="statCards"
  >
    <template #content>
      <div class="dashboard-grid">
        <div class="widget-card glass">
          <h3>Active Shipments</h3>
          <p class="widget-sub">Currently in transit and pending pickup</p>
          <ul class="shipment-list">
            <li v-for="s in activeShipments" :key="s.id">
              <div class="ship-info">
                <NuxtLink :to="`/shipments/${s.id}`">{{ s.tracking }}</NuxtLink>
                <span class="ship-route">{{ s.from }} → {{ s.to }}</span>
              </div>
              <span class="ship-status" :class="s.status">{{ s.status }}</span>
            </li>
          </ul>
        </div>

        <div class="widget-card glass">
          <h3>Performance</h3>
          <p class="widget-sub">This week's delivery metrics</p>
          <ul class="metric-list">
            <li v-for="m in metrics" :key="m.label">
              <span class="metric-label">{{ m.label }}</span>
              <span class="metric-value">{{ m.value }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="widget-card glass widget-wide">
        <h3>Recent Deliveries</h3>
        <ul class="recent-list">
          <li v-for="d in recentDeliveries" :key="d.id">
            <div class="ref-info">
              <NuxtLink :to="`/shipments/${d.id}`">{{ d.tracking }}</NuxtLink>
              <span class="ref-amount">{{ d.delivered_at }}</span>
            </div>
            <span class="ref-date">{{ d.status }}</span>
          </li>
        </ul>
      </div>
    </template>
  </portal-dashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { user } = useAuth()

const statCards = ref([
  { label: 'Active', value: user?.active_shipments || 3, icon: '📦', change: 15, trend: 'up' },
  { label: 'Delivered Today', value: user?.delivered_today || 12, icon: '✅', change: 8, trend: 'up' },
  { label: 'On Time Rate', value: (user?.on_time_rate || 98) + '%', icon: '📊' }
])

const activeShipments = ref([
  { id: 'SHP-1001', tracking: '1Z999AA10123456784', from: 'Warehouse A', to: 'Customer - NYC', status: 'in_transit' },
  { id: 'SHP-1002', tracking: '1Z999AA10123456785', from: 'Warehouse B', to: 'Customer - LA', status: 'out_for_delivery' },
  { id: 'SHP-1003', tracking: '1Z999AA10123456786', from: 'Warehouse A', to: 'Customer - CHI', status: 'picked_up' },
])

const metrics = ref([
  { label: 'Avg Delivery', value: '2.3 days' },
  { label: 'On-time Rate', value: '98.5%' },
  { label: 'Exceptions', value: '3 this week' },
])

const recentDeliveries = ref([
  { id: 'SHP-1000', tracking: '1Z999AA10123456780', delivered_at: '2025-01-15 14:30', status: 'Delivered' },
  { id: 'SHP-0999', tracking: '1Z999AA10123456779', delivered_at: '2025-01-15 11:15', status: 'Delivered' },
  { id: 'SHP-0998', tracking: '1Z999AA10123456778', delivered_at: '2025-01-14 16:45', status: 'Delivered' },
])
</script>

<style scoped>
.dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: var(--s-4); padding: 0 var(--s-4) var(--s-4); }
.widget-card { border-radius: var(--r-lg); padding: var(--s-4); display: flex; flex-direction: column; gap: var(--s-2); }
.widget-card h3 { font-size: var(--fs-lg); font-weight: 600; }
.widget-sub { font-size: var(--fs-sm); color: var(--c-text-3); margin-bottom: var(--s-2); }
.widget-wide { margin: 0 var(--s-4) var(--s-4); }
.shipment-list, .metric-list, .recent-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.shipment-list li { display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); padding: var(--s-2) var(--s-3); border-radius: var(--r-sm); background: var(--c-surface-solid); }
.shipment-list li:hover { background: var(--c-accent-soft); }
.ship-info { display: flex; flex-direction: column; gap: 2px; }
.ship-route { font-size: var(--fs-xs); color: var(--c-text-3); }
.ship-status { font-size: var(--fs-xs); font-weight: 600; padding: 2px var(--s-2); border-radius: var(--r-pill); }
.ship-status.in_transit { background: var(--c-accent-soft); color: var(--c-accent); }
.ship-status.out_for_delivery { background: rgba(59,130,246,0.15); color: #3b82f6; }
.ship-status.picked_up { background: rgba(217,148,0,0.15); color: var(--c-warning); }
.ship-status.delivered { background: rgba(23,166,115,0.15); color: var(--c-success); }
.metric-list li { display: flex; justify-content: space-between; padding: var(--s-2) 0; border-bottom: 1px solid var(--c-border); }
.metric-list li:last-child { border-bottom: none; }
.metric-label { color: var(--c-text-2); }
.metric-value { font-weight: 600; }
.ref-info { display: flex; flex-direction: column; gap: 2px; }
.ref-amount { font-size: var(--fs-xs); color: var(--c-text-3); }
.ref-date { font-size: var(--fs-xs); color: var(--c-text-3); }
</style>

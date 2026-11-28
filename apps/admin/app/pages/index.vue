<template>
  <section class="admin-analytics">
    <h2>📊 Dashboard</h2>
    <p>Overview — metrics, charts, and key actions.</p>

    <!-- Top Stats Row -->
    <div class="dash-stats">
      <div class="stat-card glass">
        <span class="stat-icon">💰</span>
        <span class="stat-label">Revenue</span>
        <span class="stat-value">${{ revenueStr }}</span>
        <span class="stat-hint">{{ rangeText }} · AOV ${{ aovStr }}</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-icon">📦</span>
        <span class="stat-label">Orders</span>
        <span class="stat-value">{{ orders }}</span>
        <span class="stat-hint">{{ rangeText }} days</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-icon">👥</span>
        <span class="stat-label">New Customers</span>
        <span class="stat-value">{{ customers }}</span>
        <span class="stat-hint">{{ conversionLabel }}</span>
      </div>
      <div class="stat-card glass">
        <span class="stat-icon">⚶</span>
        <span class="stat-label">Low Stock</span>
        <span class="stat-value">{{ lowStock }}</span>
        <span class="stat-hint"><NuxtLink :to="`/inventory`">Review inventory ›</NuxtLink></span>
      </div>
    </div>

    <!-- Sales Trend Chart -->
    <div class="dash-chart-section glass">
      <h3>📈 Sales trend</h3>
      <div class="dash-bars" role="img" aria-label="Daily revenue chart">
        <div
          v-for="(point, i) in chart"
          :key="i"
          class="dash-bar"
          :style="{ height: `${point.pct}%` }"
          :title="`${point.date}: $${point.revenue} · ${point.orders} orders`"
        />
      </div>
      <div class="dash-chart-caption">
        <span>{{ chart[0]?.date }}</span>
        <span>peak ${{ money(peakRevenue) }}</span>
        <span>{{ chart[chart.length - 1]?.date }}</span>
      </div>
    </div>

    <!-- Side column -->
    <div class="dash-columns">
      <!-- Pending Actions Queue -->
      <section class="glass">
        <h3>⏳ Pending actions</h3>
        <ul class="dash-queue">
          <li>
            <NuxtLink :to="`/quotes`">{{ quotesPending }}</NuxtLink>
            <span v-if="quotesPending" class="status-pill warning">action needed</span>
          </li>
          <li>
            <NuxtLink :to="`/returns`">{{ returnsPending }}</NuxtLink>
            <span v-if="returnsPending" class="status-pill warning">action needed</span>
          </li>
          <li>
            <NuxtLink :to="`/affiliates`">{{ affiliatePending }}</NuxtLink>
            <span v-if="affiliatePending" class="status-pill warning">action needed</span>
          </li>
        </ul>
      </section>

      <!-- Recent Orders -->
      <section class="glass">
        <h3>🧾 Recent orders</h3>
        <table class="data-table">
          <thead>
            <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th></tr>
          </thead>
          <tbody>
            <tr v-for="o in recentOrders" :key="o.id">
              <td><NuxtLink :to="`/orders?q=${o.number}`">{{ o.number }}</NuxtLink></td>
              <td>{{ o.customer_email || '—' }}</td>
              <td>${{ money(o.total) }}</td>
              <td><StatusPill :status="o.status" :label="statusLabel(o.status)" /></td>
            </tr>
          </tbody>
        </table>
        <p style="margin-top: var(--s-2)"><NuxtLink :to="`/orders`">All orders ›</NuxtLink></p>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const days = ref(30)
const { data: dash, refresh: refreshDash } = await useAsyncData('admin-dashboard', () =>
  $fetch('/api/admin/dashboard', { query: { days: days.value } })
)

const revenueStr = computed(() => dash.value?.metrics ? `${(Number(dash.value.metrics.revenue) / 100).toFixed(2)}` : '--')
const orders = computed(() => dash.value?.metrics?.orders ?? 0)
const customers = computed(() => dash.value?.metrics?.customers ?? 0)
const lowStock = computed(() => dash.value?.low_stock_count ?? 0)
const aovStr = computed(() => (dash.value?.metrics?.avg_order_value ? `$${Number(dash.value.metrics.avg_order_value).toFixed(2)}` : '--'))
const rangeText = computed(() => `${days.value}d`)
const conversionLabel = computed(() => dash.value?.metrics?.conversion != null ? `${dash.value.metrics.conversion}%` : '')

const chart = computed(() => {
  const series = dash.value?.sales_series || []
  const peak = Math.max(1, ...series.map(p => Number(p.revenue)))
  return series.map(p => ({ ...p, pct: Math.round((Number(p.revenue) / peak) * 100) }))
})
const peakRevenue = computed(() => Math.max(0, ...((dash.value?.sales_series || []).map(p => Number(p.revenue)))))

const quotesPending = computed(() => dash.value?.pending_actions?.quotes ?? 0)
const returnsPending = computed(() => dash.value?.pending_actions?.returns ?? 0)
const affiliatePending = computed(() => dash.value?.pending_actions?.affiliate_applications ?? 0)

const statusLabelMap: Record<string, string> = {
  pending: 'Pending', paid: 'Paid', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled', processing: 'Processing', failed: 'Failed'
}
function statusLabel(s: string) { return statusLabelMap[s] || s || '' }

function money(v: any): string { return (Number(v) || 0).toFixed(2) }

const recentOrders = computed(() => dash.value?.recent_orders ?? [])
watch(days, async () => { await refreshDash() }, { immediate: true })
</script>

<style scoped>
.dash-stats { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: var(--s-4); }
.stat-card { display: flex; flex-direction: column; gap: var(--s-1); padding: var(--s-4); }
.stat-icon { font-size: var(--fs-md); line-height: 1; }
.stat-label { font-size: var(--fs-sm); color: var(--muted); }
.stat-value { font-size: var(--fs-xl); font-weight: 700; }
.stat-hint { font-size: var(--fs-xs); color: var(--muted); }
.dash-chart-section { margin-top: var(--s-4); padding: var(--s-4); }
.dash-bars { display: flex; align-items: flex-end; gap: 2px; height: 140px; padding-top: var(--s-2); }
.dash-bar {
  flex: 1; min-width: 2px;
  background: linear-gradient(to top, var(--accent), color-mix(in srgb, var(--accent) 50%, transparent));
  border-radius: 3px 3px 0 0; min-height: 2px;
}
.dash-chart-caption { display: flex; justify-content: space-between; font-size: 0.78rem; color: var(--muted); margin-top: var(--s-1); }
.dash-columns { display: grid; grid-template-columns: minmax(240px, 1fr) minmax(320px, 2fr); gap: var(--s-4); margin-top: var(--s-4); }
@media (max-width: 800px) { .dash-columns { grid-template-columns: 1fr; } }
.dash-queue { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-3); }
.dash-queue li { display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); }
@media (max-width: 720px) { .stat-label { font-size: 0.8rem; } }
</style>


<template>
  <client-only>
    <div v-if="loading" class="stats-grid">
      <SkeletonBlock v-for="n in 6" :key="n" class="stat-skeleton" />
    </div>

    <template v-else-if="stats">
      <div class="stats-grid">
        <StatCard
          label="Revenue"
          :value="'$' + (stats.gmv || 0).toFixed(2)"
          icon="💰"
          iconColor="success"
          :change="stats.gmv_change"
          :trend="stats.gmv_change ? 'up' : 'down'"
          hint="vs last period"
        />
        <StatCard
          label="Orders"
          :value="stats.orders || 0"
          icon="📦"
          iconColor="primary"
          :change="stats.orders_change"
          :trend="stats.orders_change ? 'up' : 'down'"
          hint="vs last period"
        />
        <StatCard
          label="Avg Order Value"
          :value="'$' + (stats.avg_order_value || 0).toFixed(2)"
          icon="💳"
          iconColor="info"
          :change="stats.aov_change"
          :trend="stats.aov_change ? 'up' : 'down'"
        />
        <StatCard
          label="Customers"
          :value="stats.users || 0"
          icon="👥"
          iconColor="warning"
          :change="stats.users_change"
          :trend="stats.users_change ? 'up' : 'down'"
        />
        <StatCard
          label="Conversion"
          :value="(stats.conversion_rate || 0) + '%'"
          icon="🎯"
          iconColor="danger"
        />
        <StatCard
          label="Tenants"
          :value="stats.tenants || 0"
          icon="🏢"
          iconColor="primary"
        />
      </div>

      <div class="chart-section glass">
        <h3>Sales trend</h3>
        <div class="bar-chart" role="img" aria-label="Daily revenue trend">
          <div
            v-for="(point, i) in salesSeries"
            :key="i"
            class="bar"
            :style="{ height: chartHeight(point.revenue) + '%' }"
            :title="`${point.date}: $${point.revenue.toFixed(2)} · ${point.orders} orders`"
          />
        </div>
      </div>

      <div class="chart-section glass" style="margin-top: var(--s-4)">
        <h3>Top categories by revenue</h3>
        <ul class="metric-list">
          <li v-for="c in topCategories" :key="c.id">
            <span class="metric-label">{{ c.name }}</span>
            <span class="metric-value">${{ c.revenue.toFixed(2) }}</span>
          </li>
        </ul>
      </div>
    </template>

    <p v-else-if="loadError" class="empty-state">Could not load analytics — {{ loadError }}</p>
  </client-only>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const loading = ref(true)
const loadError = ref('')
const dateRange = ref({ days: 30 })

const { data: stats, refresh: refreshStats } = await useAsyncData('analytics', () =>
  $fetch(`/api/super/analytics?days=${dateRange.value.days}`)
)

const salesSeries = computed(() => {
  const s = stats.value?.sales_series || []
  if (!s.length) return []
  const peak = Math.max(...s.map((p: any) => Number(p.revenue)))
  return s.map((p: any) => ({ ...p, pct: (Number(p.revenue) / peak) * 100 }))
})

const peakRevenue = computed(() => {
  const s = stats.value?.sales_series || []
  return Math.max(...s.map((p: any) => Number(p.revenue)), 0)
})

function chartHeight(rev: number): number {
  if (!peakRevenue.value) return 0
  return (rev / peakRevenue.value) * 100
}

const topCategories = computed(() => stats.value?.top_categories || [])

onMounted(() => { loading.value = false })
</script>

<style scoped>
.admin-analytics { padding: var(--s-4); max-width: 1200px; margin: 0 auto; }
.date-range { margin: var(--s-4) 0; display: flex; align-items: center; gap: var(--s-2); }
.date-range label { font-size: var(--fs-sm); color: var(--c-text-3); }
.date-range select { padding: 4px 10px; border-radius: var(--r-sm); border: 1px solid var(--c-border); background: var(--c-surface-solid); }
.stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: var(--s-4); margin-top: var(--s-4); }
.stat-card { padding: var(--s-4); border-radius: var(--r-lg); display: flex; flex-direction: column; gap: var(--s-1); }
.stat-skeleton { height: 120px; border-radius: var(--r-lg); }
.chart-section { padding: var(--s-4); margin-top: var(--s-4); }
.chart-section h3 { font-size: var(--fs-md); font-weight: 600; margin-bottom: var(--s-3); }
.bar-chart { display: flex; align-items: flex-end; gap: 2px; height: 160px; padding-top: var(--s-2); }
.bar {
  flex: 1; min-width: 2px; min-height: 2px;
  background: linear-gradient(to top, var(--accent), color-mix(in srgb, var(--accent) 50%, transparent));
  border-radius: 3px 3px 0 0;
}
.metric-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.metric-label { color: var(--c-text-2); }
.metric-value { font-weight: 600; }
</style>

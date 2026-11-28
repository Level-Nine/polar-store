<template>
  <portal-dashboard
    title="Affiliate Portal"
    subtitle="Track referrals, commissions, and performance"
    portal-icon="🤝"
    :stat-cards="statCards"
  >
    <template #content>
      <div class="dashboard-grid">
        <div class="widget-card glass">
          <h3>Referral Links</h3>
          <p class="widget-sub">Your unique affiliate links and performance</p>
          <ul class="referral-list">
            <li v-for="link in referralLinks" :key="link.id">
              <NuxtLink :to="link.url">{{ link.short_url }}</NuxtLink>
              <span class="ref-clicks">{{ link.clicks }} clicks</span>
            </li>
          </ul>
        </div>

        <div class="widget-card glass">
          <h3>Commission Overview</h3>
          <p class="widget-sub">Commission breakdown by status</p>
          <ul class="commission-list">
            <li v-for="row in commissionRows" :key="row.label">
              <span class="commission-label">{{ row.label }}</span>
              <span class="commission-bar-track">
                <span class="commission-bar" :style="{ width: row.pct + '%' }" />
              </span>
              <span class="commission-value">${{ row.value }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="widget-card glass widget-wide">
        <h3>Recent Referrals</h3>
        <ul class="recent-list">
          <li v-for="ref in recentReferrals" :key="ref.id">
            <div class="ref-info">
              <NuxtLink :to="`/customer/${ref.customer_id}`">{{ ref.customer_name }}</NuxtLink>
              <span class="ref-amount">${{ ref.commission.toFixed(2) }}</span>
            </div>
            <span class="ref-date">{{ ref.date }}</span>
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
  { label: 'Earnings', value: '$' + (user?.commission_earned || 0).toFixed(2), icon: '💰', change: 12.5, trend: 'up' },
  { label: 'Referrals', value: (user?.referred_count || 0), icon: '👥', change: 8, trend: 'up' },
  { label: 'Commission Rate', value: (user?.commission_rate || 0) + '%', icon: '📊' }
])

const referralLinks = ref([
  { id: 1, url: '/affiliate/link-1', short_url: 'sh./admincn/abc123', status: 'active', clicks: 128 },
  { id: 2, url: '/affiliate/link-2', short_url: 'sh./admincn/def456', status: 'pending', clicks: 45 },
  { id: 3, url: '/affiliate/link-3', short_url: 'sh.admin.cn/ghi789', status: 'active', clicks: 234 },
])

const recentReferrals = ref([
  { id: 1, customer_name: 'John Doe', customer_id: 'c-101', commission: 45.50, date: '2025-01-15' },
  { id: 2, customer_name: 'Jane Smith', customer_id: 'c-102', commission: 32.25, date: '2025-01-14' },
  { id: 3, customer_name: 'Bob Wilson', customer_id: 'c-103', commission: 18.90, date: '2025-01-13' },
])

const commissionRows = ref([
  { label: 'Pending', value: '$' + (user?.commission_pending || 0).toFixed(2), pct: 45 },
  { label: 'Paid', value: '$' + (user?.commission_paid || 0).toFixed(2), pct: 40 },
  { label: 'Rolling 30d', value: '$' + (user?.commission_rolling || 0).toFixed(2), pct: 15 },
])
</script>

<style scoped>
.dashboard-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: var(--s-4); padding: 0 var(--s-4) var(--s-4); }
.widget-card { border-radius: var(--r-lg); padding: var(--s-4); display: flex; flex-direction: column; gap: var(--s-2); }
.widget-card h3 { font-size: var(--fs-lg); font-weight: 600; }
.widget-sub { font-size: var(--fs-sm); color: var(--c-text-3); margin-bottom: var(--s-2); }
.widget-wide { margin: 0 var(--s-4) var(--s-4); }
.referral-list, .commission-list, .recent-list { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--s-2); }
.referral-list li, .recent-list li { display: flex; justify-content: space-between; align-items: center; gap: var(--s-2); padding: var(--s-2) var(--s-3); border-radius: var(--r-sm); background: var(--c-surface-solid); }
.referral-list li:hover, .recent-list li:hover { background: var(--c-accent-soft); }
.ref-clicks { font-size: var(--fs-xs); color: var(--c-text-3); }
.commission-list li { display: grid; grid-template-columns: 90px 1fr 80px; align-items: center; gap: var(--s-3); }
.commission-label { font-size: var(--fs-sm); color: var(--c-text-2); }
.commission-bar-track { height: 6px; border-radius: var(--r-pill); background: var(--c-bg-2); overflow: hidden; }
.commission-bar { display: block; height: 100%; border-radius: var(--r-pill); background: var(--c-accent); }
.commission-value { font-size: var(--fs-sm); font-weight: 600; text-align: right; }
.ref-info { display: flex; flex-direction: column; gap: 2px; }
.ref-amount { font-size: var(--fs-sm); font-weight: 600; color: var(--c-success); }
.ref-date { font-size: var(--fs-xs); color: var(--c-text-3); }
</style>


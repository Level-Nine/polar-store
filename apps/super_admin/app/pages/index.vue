<template>
  <PortalDashboard
    title="Platform overview"
    subtitle="Live marketplace activity and platform health."
    portal-icon="🌐"
    :stat-cards="cards"
  >
    <template #content>
      <section v-if="error" class="panel notice error" role="alert">{{ error }}</section>
      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Platform activity</h2>
            <p>Marketplace metrics for the last {{ metrics?.range_days ?? 30 }} days.</p>
          </div>
          <button type="button" class="button secondary" :disabled="loading" @click="load">
            {{ loading ? 'Refreshing…' : 'Refresh' }}
          </button>
        </div>
        <div class="quick-links">
          <NuxtLink to="/tenants">Manage tenants <span>→</span></NuxtLink>
          <NuxtLink to="/plans">Subscription plans <span>→</span></NuxtLink>
          <NuxtLink to="/operations">Courier &amp; affiliate oversight <span>→</span></NuxtLink>
          <NuxtLink to="/audit">Platform audit log <span>→</span></NuxtLink>
          <NuxtLink to="/settings">Global settings <span>→</span></NuxtLink>
        </div>
      </section>

      <section class="panel">
        <div class="panel-heading">
          <div>
            <h2>Open support queue</h2>
            <p>Open and pending tickets across the marketplace.</p>
          </div>
          <NuxtLink class="text-link" to="/operations">View operations</NuxtLink>
        </div>
        <p v-if="!operations?.escalations?.length" class="muted">No open support tickets.</p>
        <div v-else class="table-wrap">
          <table>
            <thead><tr><th>Ticket</th><th>Customer</th><th>Priority</th><th>Updated</th></tr></thead>
            <tbody>
              <tr v-for="ticket in operations.escalations.slice(0, 6)" :key="ticket.id">
                <td><strong>{{ ticket.subject || 'Support ticket' }}</strong><small>{{ ticket.id }}</small></td>
                <td>{{ ticket.user?.name || ticket.user?.email || '—' }}</td>
                <td><StatusPill :status="ticket.priority || ticket.status" /></td>
                <td>{{ date(ticket.updated_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const metrics = ref<any>(null)
const operations = ref<any>(null)
const loading = ref(false)
const error = ref('')
const cards = computed(() => {
  const m = metrics.value || {}
  return [
    { label: 'Active tenants', value: m.active_tenants ?? '—', icon: '🏬', iconColor: 'primary' },
    { label: 'Monthly recurring revenue', value: money(m.mrr ?? 0), icon: '💳', iconColor: 'success', hint: 'Active platform plans' },
    { label: 'GMV', value: money(m.gmv ?? 0), icon: '📦', iconColor: 'info', hint: `${m.orders ?? 0} orders` },
    { label: 'Registered users', value: m.users ?? '—', icon: '👥', iconColor: 'warning' }
  ]
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [stats, queues] = await Promise.all([
      $fetch<any>('/api/super/analytics?days=30'),
      $fetch<any>('/api/super/operations')
    ])
    metrics.value = stats
    operations.value = queues
  } catch (e: any) {
    error.value = e?.data?.message || 'Unable to load platform metrics. Confirm your super-admin access and try again.'
  } finally {
    loading.value = false
  }
}

function money(minor: number) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format((minor || 0) / 100)
}
function date(value: string) {
  return value ? new Date(value).toLocaleString() : '—'
}
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); margin-bottom: 1rem; }
.panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; }
.panel-heading h2 { margin: 0; font-size: 1.1rem; }
.panel-heading p, .muted { color: var(--c-text-3); margin: .25rem 0 0; }
.quick-links { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: .75rem; }
.quick-links a { display: flex; justify-content: space-between; padding: 1rem; border-radius: var(--r-md); background: var(--c-surface-solid); text-decoration: none; font-weight: 600; }
.quick-links a:hover { background: var(--c-accent-soft); }
.quick-links span { color: var(--c-accent); }
.text-link { color: var(--c-accent); font-weight: 600; }
.button { border: 0; border-radius: var(--r-sm); padding: .65rem .9rem; font: inherit; cursor: pointer; }
.button.secondary { background: var(--c-surface-solid); color: inherit; }
.button:disabled { opacity: .6; }
.notice.error { color: var(--c-danger); }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; }
th, td { padding: .75rem .5rem; border-bottom: 1px solid var(--c-border); }
td small { display: block; color: var(--c-text-3); margin-top: .2rem; }
</style>

<template>
  <PortalDashboard title="Tenant management" subtitle="Review store tenants, platform status and assigned plans." portal-icon="🏬">
    <template #content>
      <section class="panel">
        <form class="filters" @submit.prevent="load">
          <input v-model="search" type="search" placeholder="Search tenant name or slug" aria-label="Search tenants">
          <select v-model="statusFilter" aria-label="Filter by status">
            <option value="">All statuses</option>
            <option v-for="status in statuses" :key="status" :value="status">{{ status }}</option>
          </select>
          <button class="button primary" :disabled="loading">{{ loading ? 'Loading…' : 'Search' }}</button>
        </form>
        <p v-if="message" class="message" :class="{ error: isError }" role="status">{{ message }}</p>
        <div v-if="error" class="message error" role="alert">{{ error }}</div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Store</th><th>Owner</th><th>Activity</th><th>Plan</th><th>Status</th><th>Controls</th></tr></thead>
            <tbody>
              <tr v-for="store in items" :key="store.id">
                <td><strong>{{ store.name }}</strong><small>{{ store.slug }} · {{ store.id }}</small></td>
                <td>{{ store.owner?.name || store.owner?.email || '—' }}<small>{{ store.owner?.email }}</small></td>
                <td>{{ store.product_count }} products · {{ store.order_count }} orders</td>
                <td>
                  <select :value="store.plan?.id || ''" :aria-label="`Plan for ${store.name}`" @change="assignPlan(store, ($event.target as HTMLSelectElement).value)">
                    <option value="">No plan</option>
                    <option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.name }} ({{ price(plan.price, plan.currency) }}/{{ plan.interval }})</option>
                  </select>
                </td>
                <td><StatusPill :status="store.status" /></td>
                <td class="actions">
                  <button v-if="store.status !== 'active'" class="button small" @click="setStatus(store, 'active')">Activate</button>
                  <button v-if="store.status !== 'suspended'" class="button small warning" @click="setStatus(store, 'suspended')">Suspend</button>
                  <button v-if="store.status !== 'terminated'" class="button small danger" @click="setStatus(store, 'terminated')">Terminate</button>
                </td>
              </tr>
              <tr v-if="!loading && !items.length"><td colspan="6" class="empty">No tenants match those filters.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pagination">
          <span>{{ total }} tenants · page {{ page }} of {{ totalPages }}</span>
          <div><button class="button" :disabled="page <= 1" @click="changePage(-1)">Previous</button><button class="button" :disabled="page >= totalPages" @click="changePage(1)">Next</button></div>
        </div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const statuses = ['active', 'pending', 'trial', 'suspended', 'terminated']
const items = ref<any[]>([])
const plans = ref<any[]>([])
const search = ref('')
const statusFilter = ref('')
const page = ref(1)
const total = ref(0)
const totalPages = ref(1)
const loading = ref(false)
const error = ref('')
const message = ref('')
const isError = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const query = new URLSearchParams({ page: String(page.value), perPage: '20' })
    if (search.value.trim()) query.set('q', search.value.trim())
    if (statusFilter.value) query.set('status', statusFilter.value)
    const [result, planResult] = await Promise.all([
      $fetch<any>(`/api/super/stores?${query}`),
      $fetch<any>('/api/super/plans')
    ])
    items.value = result.items
    total.value = result.total
    totalPages.value = result.totalPages
    plans.value = planResult.items.filter((plan: any) => plan.status === 'active')
  } catch (e: any) {
    error.value = e?.data?.message || 'Tenant list could not be loaded.'
  } finally {
    loading.value = false
  }
}
async function setStatus(store: any, status: string) {
  if (status === 'terminated' && !confirm(`Terminate ${store.name}? This revokes owner refresh sessions.`)) return
  await mutate(`/api/super/stores/${store.id}/status`, 'POST', { status }, `${store.name} is now ${status}.`)
}
async function assignPlan(store: any, plan_id: string) {
  await mutate(`/api/super/stores/${store.id}/plan`, 'PATCH', { plan_id: plan_id || null }, `Plan assignment updated for ${store.name}.`)
}
async function mutate(url: string, method: 'POST' | 'PATCH', body: unknown, success: string) {
  message.value = ''
  isError.value = false
  try {
    await $fetch(url, { method, body })
    message.value = success
    await load()
  } catch (e: any) {
    isError.value = true
    message.value = e?.data?.message || 'The tenant change could not be saved.'
  }
}
async function changePage(delta: number) {
  page.value += delta
  await load()
}
function price(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currency || 'USD' }).format((value || 0) / 100)
}
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); }
.filters { display: flex; flex-wrap: wrap; gap: .65rem; margin-bottom: 1rem; }
input, select { min-width: 150px; padding: .6rem .7rem; border-radius: var(--r-sm); border: 1px solid var(--c-border); color: inherit; background: var(--c-surface-solid); font: inherit; }
input[type=search] { flex: 1; min-width: 220px; }
.button { border: 1px solid var(--c-border); border-radius: var(--r-sm); padding: .6rem .8rem; color: inherit; background: var(--c-surface-solid); font: inherit; cursor: pointer; }
.button.primary { color: white; border-color: var(--c-accent); background: var(--c-accent); }
.button:disabled { opacity: .5; cursor: default; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; }
th, td { padding: .7rem .5rem; border-bottom: 1px solid var(--c-border); vertical-align: middle; }
td small { display: block; color: var(--c-text-3); margin-top: .2rem; }
.actions { display: flex; flex-wrap: wrap; gap: .35rem; min-width: 200px; }
.button.small { padding: .35rem .5rem; font-size: .8rem; }
.button.warning { color: var(--c-warning); }
.button.danger { color: var(--c-danger); }
.empty { text-align: center; color: var(--c-text-3); padding: 2rem; }
.pagination { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; color: var(--c-text-3); }
.pagination div { display: flex; gap: .5rem; }
.message { margin: .5rem 0 1rem; color: var(--c-success); }
.message.error { color: var(--c-danger); }
</style>

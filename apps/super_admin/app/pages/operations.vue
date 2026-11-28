<template>
  <PortalDashboard title="Marketplace operations" subtitle="Cross-tenant courier, affiliate and unresolved support oversight." portal-icon="🧭">
    <template #content>
      <p v-if="message" class="message" :class="{ error: isError }" role="status">{{ message }}</p>
      <section class="panel">
        <div class="panel-heading"><div><h2>Courier directory</h2><p>{{ couriers.length }} courier profiles</p></div><button class="button" @click="load">Refresh</button></div>
        <div class="table-wrap">
          <table><thead><tr><th>Courier / company</th><th>Vehicle</th><th>Coverage</th><th>Online</th><th>Status</th><th>Review</th></tr></thead>
            <tbody>
              <tr v-for="courier in couriers" :key="courier.id">
                <td><strong>{{ courier.company || courier.user?.name || 'Courier' }}</strong><small>{{ courier.user?.email }}</small></td>
                <td>{{ courier.vehicle_type }}<small>{{ courier.license_plate || '' }}</small></td>
                <td>{{ coverage(courier.service_areas) }}</td>
                <td>{{ courier.online ? 'Online' : 'Offline' }}</td>
                <td><StatusPill :status="courier.status" /></td>
                <td class="actions">
                  <button v-if="courier.status !== 'approved'" class="button small" @click="setStatus('couriers', courier, 'approved')">Approve</button>
                  <button v-if="courier.status !== 'inactive'" class="button small danger" @click="setStatus('couriers', courier, 'inactive')">Deactivate</button>
                </td>
              </tr>
              <tr v-if="!couriers.length"><td colspan="6" class="empty">No courier profiles found.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="panel">
        <div class="panel-heading"><div><h2>Affiliate registry</h2><p>{{ affiliates.length }} affiliate accounts</p></div></div>
        <div class="table-wrap">
          <table><thead><tr><th>Affiliate</th><th>Type</th><th>Clicks</th><th>Commissions</th><th>Status</th><th>Review</th></tr></thead>
            <tbody>
              <tr v-for="affiliate in affiliates" :key="affiliate.id">
                <td><strong>{{ affiliate.user?.name || 'Affiliate' }}</strong><small>{{ affiliate.user?.email }}</small></td>
                <td>{{ affiliate.account_type }}<small>{{ (affiliate.commission_rate * 100).toFixed(1) }}% commission</small></td>
                <td>{{ affiliate.click_count }}</td><td>{{ affiliate.commission_count }}</td>
                <td><StatusPill :status="affiliate.status" /></td>
                <td class="actions">
                  <button v-if="affiliate.status !== 'approved'" class="button small" @click="setStatus('affiliates', affiliate, 'approved')">Approve</button>
                  <button v-if="affiliate.status !== 'suspended'" class="button small danger" @click="setStatus('affiliates', affiliate, 'suspended')">Suspend</button>
                </td>
              </tr>
              <tr v-if="!affiliates.length"><td colspan="6" class="empty">No affiliate accounts found.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
      <section class="panel">
        <div class="panel-heading"><div><h2>Open support queue</h2><p>Cross-marketplace queue snapshot (ticket resolution remains in the ticket workflow).</p></div></div>
        <div class="table-wrap">
          <table><thead><tr><th>Ticket</th><th>Customer</th><th>Status</th><th>Opened</th><th>Updated</th></tr></thead>
            <tbody>
              <tr v-for="ticket in escalations" :key="ticket.id">
                <td><strong>{{ ticket.subject || 'Support ticket' }}</strong><small>{{ ticket.id }}</small></td>
                <td>{{ ticket.user?.name || ticket.user?.email || '—' }}</td>
                <td><StatusPill :status="ticket.status" /></td><td>{{ date(ticket.created_at) }}</td><td>{{ date(ticket.updated_at) }}</td>
              </tr>
              <tr v-if="!escalations.length"><td colspan="5" class="empty">No open tickets.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const couriers = ref<any[]>([])
const affiliates = ref<any[]>([])
const escalations = ref<any[]>([])
const message = ref('')
const isError = ref(false)
async function load() {
  try {
    const result = await $fetch<any>('/api/super/operations')
    couriers.value = result.couriers
    affiliates.value = result.affiliates
    escalations.value = result.escalations
  } catch (e: any) { notify(e?.data?.message || 'Operations data could not be loaded.', true) }
}
async function setStatus(kind: 'couriers' | 'affiliates', row: any, status: string) {
  try {
    await $fetch(`/api/super/${kind}/${row.id}/status`, { method: 'PATCH', body: { status } })
    notify(`${kind === 'couriers' ? 'Courier' : 'Affiliate'} status updated.`)
    await load()
  } catch (e: any) { notify(e?.data?.message || 'Status update failed.', true) }
}
function coverage(value: string) {
  try { const areas = JSON.parse(value || '[]'); return Array.isArray(areas) ? (areas.join(', ') || '—') : '—' } catch { return '—' }
}
function date(value: string) { return value ? new Date(value).toLocaleString() : '—' }
function notify(text: string, error = false) { message.value = text; isError.value = error }
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); margin-bottom: 1rem; }
.panel-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
.panel-heading h2 { margin: 0; }.panel-heading p { margin: .3rem 0 0; color: var(--c-text-3); }
.button { border: 1px solid var(--c-border); border-radius: var(--r-sm); padding: .55rem .75rem; color: inherit; background: var(--c-surface-solid); font: inherit; cursor: pointer; }
.button.small { padding: .35rem .5rem; font-size: .8rem; }.button.danger { color: var(--c-danger); }
.table-wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; text-align: left; }
th, td { padding: .7rem .5rem; border-bottom: 1px solid var(--c-border); vertical-align: middle; }
td small { display: block; color: var(--c-text-3); margin-top: .2rem; }.actions { display: flex; gap: .35rem; }
.empty { text-align: center; color: var(--c-text-3); padding: 1.5rem; }
.message { color: var(--c-success); margin: 0 0 1rem; }.message.error { color: var(--c-danger); }
</style>

<template>
  <PortalDashboard title="Platform audit log" subtitle="Search platform-wide privileged activity and tenant changes." portal-icon="🧾">
    <template #content>
      <section class="panel">
        <form class="filters" @submit.prevent="load">
          <input v-model="filters.action" placeholder="Action contains…" aria-label="Filter by action">
          <input v-model="filters.actor" placeholder="Actor email or ID" aria-label="Filter by actor">
          <input v-model="filters.entity_type" placeholder="Entity type" aria-label="Filter by entity type">
          <button class="button primary" :disabled="loading">{{ loading ? 'Searching…' : 'Search' }}</button>
        </form>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <div class="table-wrap">
          <table><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Entity</th><th>Change</th><th>IP</th></tr></thead>
            <tbody>
              <tr v-for="entry in items" :key="entry.id">
                <td>{{ date(entry.created_at) }}</td>
                <td>{{ entry.actor_email || entry.actor_id || 'System' }}</td>
                <td><code>{{ entry.action }}</code></td>
                <td>{{ entry.entity_type || '—' }}<small>{{ entry.entity_id || '' }}</small></td>
                <td><details><summary>View</summary><pre>{{ pretty(entry.before, entry.after) }}</pre></details></td>
                <td>{{ entry.ip || '—' }}</td>
              </tr>
              <tr v-if="!loading && !items.length"><td colspan="6" class="empty">No audit records match the filters.</td></tr>
            </tbody>
          </table>
        </div>
        <div class="pagination"><span>{{ total }} events · page {{ page }} of {{ totalPages }}</span><div><button class="button" :disabled="page <= 1" @click="changePage(-1)">Previous</button><button class="button" :disabled="page >= totalPages" @click="changePage(1)">Next</button></div></div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const filters = reactive({ action: '', actor: '', entity_type: '' })
const items = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const totalPages = ref(1)
const loading = ref(false)
const error = ref('')
async function load() {
  loading.value = true
  error.value = ''
  try {
    const query = new URLSearchParams({ page: String(page.value), perPage: '30' })
    for (const [key, value] of Object.entries(filters)) if (value.trim()) query.set(key, value.trim())
    const result = await $fetch<any>(`/api/super/audit?${query}`)
    items.value = result.items
    total.value = result.total
    totalPages.value = result.totalPages
  } catch (e: any) { error.value = e?.data?.message || 'Audit log could not be loaded.' }
  finally { loading.value = false }
}
async function changePage(delta: number) { page.value += delta; await load() }
function date(value: string) { return value ? new Date(value).toLocaleString() : '—' }
function pretty(before: string | null, after: string | null) {
  const parse = (value: string | null) => { try { return value ? JSON.parse(value) : null } catch { return value } }
  return JSON.stringify({ before: parse(before), after: parse(after) }, null, 2)
}
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); }
.filters { display: flex; flex-wrap: wrap; gap: .6rem; margin-bottom: 1rem; }
input { flex: 1; min-width: 160px; padding: .6rem .7rem; border-radius: var(--r-sm); border: 1px solid var(--c-border); color: inherit; background: var(--c-surface-solid); font: inherit; }
.button { border: 1px solid var(--c-border); border-radius: var(--r-sm); padding: .6rem .8rem; color: inherit; background: var(--c-surface-solid); font: inherit; cursor: pointer; }
.button.primary { color: white; border-color: var(--c-accent); background: var(--c-accent); }.button:disabled { opacity: .5; }
.table-wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; text-align: left; }
th, td { padding: .7rem .5rem; border-bottom: 1px solid var(--c-border); vertical-align: top; }
td small { display: block; color: var(--c-text-3); margin-top: .2rem; } code { overflow-wrap: anywhere; }
pre { max-width: 380px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .75rem; }
.empty { text-align: center; color: var(--c-text-3); padding: 2rem; }.error { color: var(--c-danger); }
.pagination { display: flex; justify-content: space-between; align-items: center; padding-top: 1rem; color: var(--c-text-3); }
.pagination div { display: flex; gap: .5rem; }
</style>

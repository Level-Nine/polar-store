<template>
  <PortalDashboard title="Subscription plans" subtitle="Configure platform tiers and their tenant limits." portal-icon="💳">
    <template #content>
      <section class="panel">
        <h2>Create a plan</h2>
        <form class="plan-form" @submit.prevent="createPlan">
          <label>Plan name<input v-model="form.name" required maxlength="80"></label>
          <label>Slug<input v-model="form.slug" required pattern="[a-z0-9]+(?:-[a-z0-9]+)*"></label>
          <label>Price (minor units)<input v-model.number="form.price" type="number" min="0" step="1" required></label>
          <label>Currency<input v-model="form.currency" maxlength="3" required></label>
          <label>Billing interval<select v-model="form.interval"><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>
          <label class="limits">Limits (JSON)<input v-model="form.limits" placeholder='{"products":100,"staff":5,"storage_gb":20,"ai_credits":1000}'></label>
          <button class="button primary" :disabled="busy">{{ busy ? 'Saving…' : 'Create plan' }}</button>
        </form>
        <p v-if="message" class="message" :class="{ error: isError }" role="status">{{ message }}</p>
      </section>
      <section class="panel">
        <div class="panel-heading"><div><h2>Plans</h2><p>Prices use minor currency units (for example 1200 = $12.00).</p></div><button class="button" @click="load">Refresh</button></div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Plan</th><th>Price</th><th>Tenant limit profile</th><th>Tenants</th><th>Status</th><th></th></tr></thead>
            <tbody>
              <tr v-for="plan in plans" :key="plan.id">
                <td><strong>{{ plan.name }}</strong><small>{{ plan.slug }}</small></td>
                <td>{{ formatPrice(plan) }} / {{ plan.interval }}</td>
                <td><code>{{ JSON.stringify(plan.limits) }}</code></td>
                <td>{{ plan.tenant_count }}</td>
                <td><StatusPill :status="plan.status" /></td>
                <td><button class="button small" :disabled="busy" @click="toggleStatus(plan)">{{ plan.status === 'active' ? 'Archive' : 'Reactivate' }}</button></td>
              </tr>
              <tr v-if="!plans.length"><td colspan="6" class="empty">No plans have been configured.</td></tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const plans = ref<any[]>([])
const form = reactive({ name: '', slug: '', price: 0, currency: 'USD', interval: 'monthly', limits: '{"products":100,"staff":5,"storage_gb":20,"ai_credits":1000}' })
const busy = ref(false)
const message = ref('')
const isError = ref(false)

async function load() {
  try {
    const result = await $fetch<any>('/api/super/plans')
    plans.value = result.items
  } catch (e: any) {
    notify(e?.data?.message || 'Plans could not be loaded.', true)
  }
}
async function createPlan() {
  busy.value = true
  try {
    const limits = JSON.parse(form.limits || '{}')
    await $fetch('/api/super/plans', {
      method: 'POST',
      body: { ...form, slug: form.slug.toLowerCase(), currency: form.currency.toUpperCase(), limits }
    })
    form.name = ''
    form.slug = ''
    notify('Plan created.')
    await load()
  } catch (e: any) {
    notify(e?.data?.message || (e instanceof SyntaxError ? 'Limits must be valid JSON.' : 'Plan could not be created.'), true)
  } finally {
    busy.value = false
  }
}
async function toggleStatus(plan: any) {
  busy.value = true
  try {
    await $fetch(`/api/super/plans/${plan.id}`, { method: 'PATCH', body: { status: plan.status === 'active' ? 'archived' : 'active' } })
    notify(`Plan ${plan.status === 'active' ? 'archived' : 'reactivated'}.`)
    await load()
  } catch (e: any) {
    notify(e?.data?.message || 'Plan could not be updated.', true)
  } finally {
    busy.value = false
  }
}
function notify(text: string, error = false) { message.value = text; isError.value = error }
function formatPrice(plan: any) {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: plan.currency || 'USD' }).format((plan.price || 0) / 100)
}
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); margin-bottom: 1rem; }
.panel h2 { margin: 0 0 .4rem; }
.panel-heading { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; gap: 1rem; }
.panel-heading p { color: var(--c-text-3); margin: .3rem 0 0; }
.plan-form { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: .8rem; align-items: end; }
label { display: grid; gap: .35rem; font-size: .9rem; font-weight: 600; }
input, select { padding: .6rem .7rem; border-radius: var(--r-sm); border: 1px solid var(--c-border); color: inherit; background: var(--c-surface-solid); font: inherit; min-width: 0; }
.limits { grid-column: span 2; }
.button { border: 1px solid var(--c-border); border-radius: var(--r-sm); padding: .6rem .8rem; color: inherit; background: var(--c-surface-solid); font: inherit; cursor: pointer; }
.button.primary { color: white; border-color: var(--c-accent); background: var(--c-accent); }
.button.small { padding: .4rem .6rem; }
.button:disabled { opacity: .6; }
.table-wrap { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; }
th, td { padding: .7rem .5rem; border-bottom: 1px solid var(--c-border); vertical-align: middle; }
td small { display: block; color: var(--c-text-3); margin-top: .2rem; }
code { white-space: pre-wrap; overflow-wrap: anywhere; }
.empty { text-align: center; color: var(--c-text-3); padding: 2rem; }
.message { margin: 1rem 0 0; color: var(--c-success); }
.message.error { color: var(--c-danger); }
</style>

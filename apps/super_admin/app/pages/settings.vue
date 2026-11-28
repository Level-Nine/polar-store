<template>
  <PortalDashboard title="Platform settings" subtitle="Manage non-secret defaults and global feature controls." portal-icon="⚙️">
    <template #content>
      <section class="panel">
        <div class="panel-heading">
          <div><h2>Global configuration</h2><p>Changes are recorded in the platform audit log. Provider secrets belong in the deployment secret manager.</p></div>
          <button class="button primary" :disabled="saving || loading" @click="save">{{ saving ? 'Saving…' : 'Save settings' }}</button>
        </div>
        <p v-if="message" class="message" :class="{ error: isError }" role="status">{{ message }}</p>
        <div class="settings-grid">
          <label>AI features
            <select v-model="form.ai_enabled"><option value="true">Enabled</option><option value="false">Disabled</option></select>
            <small>Flag only; connected AI routes must separately enforce this setting.</small>
          </label>
          <label>New signups
            <select v-model="form.signups_enabled"><option value="true">Open</option><option value="false">Closed</option></select>
          </label>
          <label>Platform maintenance mode
            <select v-model="form.maintenance_mode"><option value="false">Off</option><option value="true">On</option></select>
          </label>
          <label>Default currency<input v-model="form.default_currency" maxlength="3"></label>
          <label>Default language<input v-model="form.default_language" maxlength="16" placeholder="en"></label>
          <label class="wide">Announcement banner<input v-model="form.announcement_banner" maxlength="1000" placeholder="Optional message for store operators"></label>
          <label class="wide">Feature flags (JSON)<textarea v-model="form.feature_flags" rows="4" spellcheck="false"></textarea><small>Example: {"wholesale":true,"image_search":false}</small></label>
        </div>
      </section>
    </template>
  </PortalDashboard>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const form = reactive({
  ai_enabled: 'true',
  signups_enabled: 'true',
  maintenance_mode: 'false',
  default_currency: 'USD',
  default_language: 'en',
  announcement_banner: '',
  feature_flags: '{}'
})
const loading = ref(false)
const saving = ref(false)
const message = ref('')
const isError = ref(false)

async function load() {
  loading.value = true
  try {
    const result = await $fetch<any>('/api/super/settings')
    for (const key of Object.keys(form) as Array<keyof typeof form>) {
      if (result.settings[key] !== undefined) form[key] = result.settings[key]
    }
    if (form.feature_flags) {
      try { form.feature_flags = JSON.stringify(JSON.parse(form.feature_flags), null, 2) } catch { /* retain malformed value for correction */ }
    }
  } catch (e: any) {
    notify(e?.data?.message || 'Settings could not be loaded.', true)
  } finally {
    loading.value = false
  }
}
async function save() {
  saving.value = true
  try {
    const flags = JSON.parse(form.feature_flags || '{}')
    if (!flags || typeof flags !== 'object' || Array.isArray(flags)) throw new Error('Feature flags must be a JSON object.')
    await $fetch('/api/super/settings', {
      method: 'PUT',
      body: { values: { ...form, feature_flags: JSON.stringify(flags) } }
    })
    notify('Global settings saved.')
  } catch (e: any) {
    notify(e?.data?.message || e?.message || 'Settings could not be saved.', true)
  } finally {
    saving.value = false
  }
}
function notify(text: string, error = false) { message.value = text; isError.value = error }
onMounted(load)
</script>

<style scoped>
.panel { padding: 1.25rem; border: 1px solid var(--c-border); background: var(--c-surface); border-radius: var(--r-lg); }
.panel-heading { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; }
h2 { margin: 0; }
.panel-heading p, small { color: var(--c-text-3); }
.panel-heading p { margin: .35rem 0 0; max-width: 700px; }
.settings-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 1rem; }
label { display: grid; gap: .4rem; font-weight: 600; }
input, select, textarea { padding: .65rem .75rem; border-radius: var(--r-sm); border: 1px solid var(--c-border); color: inherit; background: var(--c-surface-solid); font: inherit; min-width: 0; }
textarea { resize: vertical; font-family: ui-monospace, monospace; }
.wide { grid-column: 1 / -1; }
.button { border: 1px solid var(--c-accent); border-radius: var(--r-sm); padding: .65rem .9rem; color: white; background: var(--c-accent); font: inherit; cursor: pointer; }
.button:disabled { opacity: .6; cursor: default; }
.message { color: var(--c-success); margin: 0 0 1rem; }
.message.error { color: var(--c-danger); }
</style>

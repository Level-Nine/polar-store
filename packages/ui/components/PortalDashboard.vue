<template>
  <section class="portal-dashboard">
    <header class="dashboard-heading">
      <div>
        <p class="dashboard-eyebrow">{{ portalName }}</p>
        <h1 class="dashboard-title">
          <span class="title-icon" aria-hidden="true">{{ portalIcon }}</span>
          {{ title }}
        </h1>
        <p v-if="subtitle" class="dashboard-subtitle">{{ subtitle }}</p>
      </div>
      <span class="dashboard-date">{{ today }}</span>
    </header>

    <div v-if="statCards?.length" class="dash-stats">
      <StatCard
        v-for="card in statCards"
        :key="card.label"
        :label="card.label"
        :value="card.value"
        :icon="card.icon"
        :iconColor="card.iconColor || 'primary'"
        :hint="card.hint"
        :change="card.change"
        :trend="card.trend"
      />
    </div>

    <div class="dashboard-widgets">
      <slot name="content"><slot /></slot>
    </div>
  </section>
</template>

<script setup lang="ts">
const props = withDefaults(defineProps<{
  title: string
  subtitle?: string
  portalIcon?: string
  statCards?: Array<{
    label: string
    value: string | number
    icon?: string
    iconColor?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
    hint?: string
    change?: number
    trend?: 'up' | 'down'
  }>
}>(), {
  portalIcon: '📊'
})

const portalName = computed(() => props.title.replace(/\s+(portal|panel).*$/i, '') || 'Overview')
const today = new Intl.DateTimeFormat('en', { dateStyle: 'long' }).format(new Date())
</script>

<style scoped>
.portal-dashboard { min-height: 60vh; display: flex; flex-direction: column; gap: var(--s-5); }
.dashboard-heading { display: flex; justify-content: space-between; align-items: flex-end; gap: var(--s-4); }
.dashboard-eyebrow { margin: 0 0 var(--s-1); color: var(--c-text-3); font-size: var(--fs-xs); font-weight: 700; letter-spacing: .12em; text-transform: uppercase; }
.dashboard-title {
  font-family: var(--sans);
  font-size: clamp(1.6rem, 3vw, 2rem);
  font-weight: 750;
  display: flex;
  align-items: center;
  gap: var(--s-2);
  margin: 0 0 var(--s-1);
  letter-spacing: -.04em;
}
.title-icon { font-size: var(--fs-xl); }
.dashboard-subtitle { margin: 0; color: var(--c-text-2); }
.dashboard-date { color: var(--c-text-3); font-size: var(--fs-sm); white-space: nowrap; }
.dash-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
  gap: var(--s-3);
}
.dashboard-widgets { min-width: 0; }
@media (max-width: 640px) {
  .dashboard-heading { align-items: flex-start; }
  .dashboard-date { display: none; }
}
</style>

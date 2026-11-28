<template>
  <article class="stat-card glass" :class="`tone-${tone}`">
    <div class="stat-header">
      <span class="stat-icon" v-if="icon" :class="iconColor">{{ icon }}</span>
    </div>
    <div class="stat-content">
      <span class="stat-label">{{ label }}</span>
      <span class="stat-value">{{ value }}</span>
      <span v-if="hint" class="stat-hint">{{ hint }}</span>
      <span v-if="change !== undefined && trend !== undefined" :class="['stat-change', trend]">
        <span class="change-icon">{{ trend === 'up' ? '▲' : '▼' }}</span>
        <span>{{ change }}%</span>
        <span class="change-label">vs last period</span>
      </span>
    </div>
  </article>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  value: string | number
  hint?: string
  icon?: string
  iconColor?: 'primary' | 'success' | 'warning' | 'danger' | 'info'
  change?: number
  trend?: 'up' | 'down'
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
}>(), {
  tone: 'default',
  iconColor: 'primary'
})
</script>

<style scoped>
.stat-card { display: flex; flex-direction: column; gap: var(--s-2); padding: var(--s-4); border-radius: var(--r-lg); transition: all var(--dur) var(--ease); }
.stat-header { display: flex; align-items: center; justify-content: space-between; }
.stat-icon { font-size: 1.5rem; padding: var(--s-2); border-radius: var(--r-sm); }
.stat-icon.primary { background: var(--c-accent-soft); color: var(--c-accent); }
.stat-icon.success { background: rgba(23, 166, 115, 0.15); color: var(--c-success); }
.stat-icon.warning { background: rgba(217, 148, 0, 0.15); color: var(--c-warning); }
.stat-icon.danger { background: rgba(229, 72, 77, 0.15); color: var(--c-danger); }
.stat-icon.info { background: rgba(59, 130, 246, 0.15); color: var(--c-info); }
.stat-content { display: flex; flex-direction: column; gap: var(--s-1); }
.stat-label { font-size: var(--fs-sm); color: var(--c-text-3); font-weight: 500; }
.stat-value { font-size: var(--fs-2xl); font-weight: 700; color: var(--c-text); line-height: 1.2; }
.stat-hint { font-size: var(--fs-xs); color: var(--c-text-3); }
.stat-change { display: inline-flex; align-items: center; gap: var(--s-1); font-size: var(--fs-xs); font-weight: 600; padding: 2px var(--s-2); border-radius: var(--r-pill); }
.stat-change.up { background: rgba(23, 166, 115, 0.15); color: var(--c-success); }
.stat-change.down { background: rgba(229, 72, 77, 0.15); color: var(--c-danger); }
</style>

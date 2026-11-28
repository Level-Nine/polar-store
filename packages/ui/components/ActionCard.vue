<template>
  <component
    :is="to ? resolveComponent('NuxtLink') : 'button'"
    :to="to"
    :type="to ? undefined : 'button'"
    class="action-card glass"
    @click="$emit('click', $event)"
  >
    <span class="action-icon" aria-hidden="true">{{ icon }}</span>
    <span class="action-body">
      <span class="action-title">{{ title }}</span>
      <span v-if="subtitle" class="action-subtitle">{{ subtitle }}</span>
    </span>
    <span class="action-chevron" aria-hidden="true">›</span>
  </component>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
  icon?: string
  to?: string
}>()
defineEmits<{ click: [Event] }>()
</script>

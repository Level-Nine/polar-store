<template>
  <component
    :is="to ? resolveComponent('NuxtLink') : 'button'"
    class="fab"
    :to="to"
    :type="to ? undefined : 'button'"
    :aria-label="label"
    :title="label"
  >
    <span aria-hidden="true">{{ icon }}</span>
  </component>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ to?: string; label?: string; icon?: string }>(),
  { label: 'Quick action', icon: '+' }
)
</script>

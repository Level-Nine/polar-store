<template>
  <div class="empty-state" role="status">
    <span class="empty-icon" aria-hidden="true">{{ icon }}</span>
    <p class="empty-title">{{ title }}</p>
    <p v-if="message" class="empty-message">{{ message }}</p>
    <slot />
    <NuxtLink v-if="to" class="button primary" :to="to">{{ actionLabel || 'Get started' }}</NuxtLink>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  message?: string
  icon?: string
  to?: string
  actionLabel?: string
}>()
</script>

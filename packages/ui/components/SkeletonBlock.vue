<template>
  <div class="skeleton" :class="`skeleton-${shape}`" :style="height ? { height: `${height}px` } : undefined" aria-hidden="true" />
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{ shape?: 'text' | 'card' | 'circle' | 'thumb'; height?: number }>(),
  { shape: 'text', height: 0 }
)
</script>

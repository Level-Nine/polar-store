<template>
  <span class="status-pill" :class="`pill-${variant}`" :data-status="status">
    <span class="pill-dot" aria-hidden="true" />
    <span>{{ label || status }}</span>
  </span>
</template>

<script setup lang="ts">
const VARIANT_BY_STATUS: Record<string, string> = {
  active: 'success',
  approved: 'success',
  delivered: 'success',
  paid: 'success',
  published: 'success',
  confirmed: 'info',
  processing: 'info',
  shipped: 'info',
  open: 'info',
  pending: 'pending',
  in_review: 'pending',
  scheduled: 'pending',
  draft: 'pending',
  paused: 'warning',
  low: 'warning',
  cancelled: 'danger',
  rejected: 'danger',
  failed: 'danger',
  suspended: 'danger',
  blocked: 'danger',
  refunded: 'danger'
}

const props = defineProps<{ status: string; label?: string; variant?: string }>()

const variant = computed(
  () => props.variant ?? VARIANT_BY_STATUS[props.status] ?? 'info'
)
</script>

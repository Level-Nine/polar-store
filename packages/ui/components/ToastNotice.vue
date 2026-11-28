<template>
  <transition name="toast">
    <div
      v-if="visible"
      id="toast"
      class="toast"
      :class="`toast-${tone}`"
      role="status"
      aria-live="polite"
    >
      <span class="toast-icon" aria-hidden="true">{{ iconFor }}</span>
      <span class="toast-message">{{ message }}</span>
      <button v-if="dismissible" class="toast-close" type="button" aria-label="Dismiss" @click="hide">×</button>
    </div>
  </transition>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    message?: string
    tone?: 'success' | 'info' | 'warning' | 'danger'
    duration?: number
    dismissible?: boolean
  }>(),
  { message: '', tone: 'info', duration: 3500, dismissible: true }
)

const visible = ref(false)
let timer: ReturnType<typeof setTimeout> | null = null

const iconFor = computed(() =>
  props.tone === 'success' ? '✓' : props.tone === 'warning' ? '!' : props.tone === 'danger' ? '×' : 'i'
)

function show(message?: string) {
  if (message) (props as any).message = message
  visible.value = true
  if (timer) clearTimeout(timer)
  timer = setTimeout(hide, props.duration)
}

function hide() {
  visible.value = false
}

defineExpose({ show, hide })
</script>

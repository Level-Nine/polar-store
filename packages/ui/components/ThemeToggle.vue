<template>
  <button
    id="theme-toggle"
    class="theme-toggle"
    type="button"
    :aria-label="`Switch to ${next} theme`"
    :title="`Switch to ${next} theme`"
    @click="toggle"
  >
    <span aria-hidden="true">{{ current === 'dark' ? '☾' : '☀' }}</span>
  </button>
</template>

<script setup lang="ts">
const current = ref<'light' | 'dark'>('light')
const next = computed(() => (current.value === 'dark' ? 'light' : 'dark'))

onMounted(() => {
  const attr = document.documentElement.getAttribute('data-theme')
  const saved = localStorage.getItem('sf_theme')
  current.value = attr === 'dark' || (!attr && window.matchMedia('(prefers-color-scheme: dark)').matches)
    ? 'dark'
    : 'light'
})

function toggle() {
  current.value = next.value
  document.documentElement.setAttribute('data-theme', current.value)
  localStorage.setItem('sf_theme', current.value)
}
</script>

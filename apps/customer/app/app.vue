<template>
  <div class="app-root">
    <div
      id="offline-banner"
      class="offline-banner"
      :class="{ show: offline }"
      role="status"
      aria-live="polite"
    >
      You're offline — some features may be unavailable.
    </div>
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </div>
</template>

<script setup lang="ts">
const offline = ref(false)

onMounted(() => {
  // Theme bootstrap: persisted override wins, otherwise device preference
  const saved = localStorage.getItem('sf_theme')
  if (saved === 'dark' || saved === 'light') {
    document.documentElement.setAttribute('data-theme', saved)
  }

  offline.value = !navigator.onLine
  window.addEventListener('online', () => (offline.value = false))
  window.addEventListener('offline', () => (offline.value = true))

  // PWA service worker (stub — offline fallback lives in public/sw.js)
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  }
})
</script>

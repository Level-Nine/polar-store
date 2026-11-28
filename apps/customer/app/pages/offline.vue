<template>
  <div class="empty-state enter" style="min-height: 60vh">
    <span class="empty-icon" aria-hidden="true">📡</span>
    <h1>You're offline</h1>
    <p class="empty-message">Don't worry — your bag is safe. Reconnect and try again.</p>
    <NuxtLink class="button primary" to="/">Back to the store</NuxtLink>
  </div>
</template>

<script setup lang="ts">
useSeoMeta({ title: 'Offline — Store Front' })
</script>

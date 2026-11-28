<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Profile</p>
    <h1 class="page-title">Profile</h1>

    <div class="card-grid" style="margin-bottom: var(--s-5)">
      <ActionCard title="Edit profile" subtitle="Name, email, avatar" icon="🪪" to="/profile/edit" />
      <ActionCard title="Addresses" subtitle="Delivery and billing locations" icon="🏠" to="/account/addresses" />
      <ActionCard title="Preferences" subtitle="Currency, language, timezone" icon="⚙️" to="/profile/preferences" />
      <ActionCard title="Sessions" subtitle="Active devices and login history" icon="🔒" to="/account/sessions" />
    </div>

    <NuxtLink to="/account" class="button secondary" style="margin-top: var(--s-3); width: 100%">Back to account</NuxtLink>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
</script>
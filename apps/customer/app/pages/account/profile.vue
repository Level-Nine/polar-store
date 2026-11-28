<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › <NuxtLink to="/account">Account</NuxtLink> › Profile</p>
    <h1 class="page-title">Profile</h1>

    <div v-if="user" class="list-card glass" style="max-width: 560px">
      <ul class="list">
        <li class="list-row"><span class="list-main">Name</span><span class="list-trailing">{{ user.name || '—' }}</span></li>
        <li class="list-row"><span class="list-main">Email</span><span class="list-trailing">{{ user.email }}</span></li>
        <li class="list-row"><span class="list-main">Phone</span><span class="list-trailing">{{ user.phone || '—' }}</span></li>
        <li class="list-row"><span class="list-main">Account type</span><span class="list-trailing">{{ user.account_type }}</span></li>
        <li class="list-row"><span class="list-main">Roles</span><span class="list-trailing">{{ user.roles?.join(', ') || '—' }}</span></li>
        <li class="list-row"><span class="list-main">Currency</span><span class="list-trailing">{{ user.currency }}</span></li>
        <li class="list-row"><span class="list-main">Language</span><span class="list-trailing">{{ user.locale }}</span></li>
      </ul>
      <p class="notice" style="margin-top: var(--s-4)">
        Editing profile details, addresses and preferences arrives with Client section 2 (phase 02).
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })
const { user, ensureLoaded } = useAuth()
onMounted(() => ensureLoaded(true))
useSeoMeta({ title: 'Profile — Store Front' })
</script>

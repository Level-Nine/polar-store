<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Articles</p>
    <h1 class="page-title">Articles & guides</h1>

    <div v-if="pending" aria-busy="true"><SkeletonBlock v-for="n in 3" :key="n" shape="card" /></div>

    <div v-else-if="items.length" class="card-grid">
      <NuxtLink v-for="a in items" :key="a.id" :to="`/articles/${a.slug}`" class="action-card glass">
        <span class="action-icon" aria-hidden="true">📰</span>
        <span class="action-body">
          <span class="action-title">{{ a.title }}</span>
          <span class="action-subtitle">{{ a.excerpt }}</span>
        </span>
        <span class="action-chevron" aria-hidden="true">›</span>
      </NuxtLink>
    </div>

    <EmptyState v-else title="No articles yet" message="Editorial content lands with the seed fixtures." icon="📰" to="/" action-label="Back home" />
  </div>
</template>

<script setup lang="ts">
const { data, pending } = await useFetch('/api/articles', { query: { perPage: 24 } })
const items = computed(() => data.value?.items ?? [])
useSeoMeta({ title: 'Articles — Store Front' })
</script>

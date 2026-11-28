<template>
  <article v-if="article" class="enter" style="max-width: 720px; margin: 0 auto">
    <p class="breadcrumbs">
      <NuxtLink to="/">Home</NuxtLink> › <NuxtLink to="/articles">Articles</NuxtLink> › {{ article.title }}
    </p>
    <header class="page-hero">
      <h1 class="page-title">{{ article.title }}</h1>
      <p style="color: var(--c-text-3)">
        {{ article.author?.name }}<template v-if="article.published_at"> · {{ formatDate(article.published_at) }}</template>
        · {{ readingTime }} min read
      </p>
    </header>
    <div class="notice" style="white-space: pre-wrap; line-height: 1.7">{{ article.body }}</div>
    <p style="margin-top: var(--s-4)">
      <NuxtLink class="button" to="/articles">← All articles</NuxtLink>
    </p>
  </article>

  <div v-else class="empty-state"><SkeletonBlock shape="card" /></div>
</template>

<script setup lang="ts">
const route = useRoute()
const { data } = await useFetch(`/api/articles/${route.params.slug}`).catch(() => ({ data: ref(null) }))
const article = computed(() => (data.value as any)?.article ?? null)
const readingTime = computed(() => Math.max(1, Math.ceil((article.value?.body?.length ?? 0) / 1200)))

useSeoMeta({
  title: () => (article.value ? `${article.value.title} — Store Front` : 'Article — Store Front'),
  description: () => article.value?.seo_description ?? article.value?.excerpt
})
</script>

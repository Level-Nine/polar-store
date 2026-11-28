<template>
  <div class="enter">
    <section class="page-hero">
      <h1 class="page-title">Fresh groceries, delivered</h1>
      <p style="color: var(--c-text-2); max-width: 60ch">
        A multi-vendor marketplace — shop local stores, buy wholesale, earn loyalty points and ask the
        AI assistant for anything.
      </p>
      <div class="toolbar">
        <NuxtLink class="button primary" to="/shop">Start shopping</NuxtLink>
        <NuxtLink class="button" to="/articles">Read the guides</NuxtLink>
      </div>
    </section>

    <section v-if="departments.length" aria-labelledby="depts-heading" style="margin-bottom: var(--s-6)">
      <h2 id="depts-heading">Departments</h2>
      <div class="card-grid">
        <NuxtLink
          v-for="dep in departments"
          :key="dep.id"
          class="action-card glass"
          :to="{ path: '/shop', query: { department: dep.slug } }"
        >
          <span class="action-icon" aria-hidden="true">🧺</span>
          <span class="action-body">
            <span class="action-title">{{ dep.name }}</span>
            <span class="action-subtitle">{{ dep.products }} products</span>
          </span>
          <span class="action-chevron" aria-hidden="true">›</span>
        </NuxtLink>
      </div>
    </section>

    <section aria-labelledby="featured-heading" style="margin-bottom: var(--s-6)">
      <h2 id="featured-heading">Featured products</h2>
      <div v-if="pending" class="card-grid" aria-busy="true">
        <SkeletonBlock v-for="n in 4" :key="n" shape="card" />
      </div>
      <div v-else-if="products.length" class="card-grid">
        <ProductCard v-for="p in products" :key="p.id" :product="p" />
      </div>
      <EmptyState
        v-else
        title="No products yet"
        message="Catalog fixtures arrive with the test seed — run npm run seed:grocery."
        icon="🛒"
        to="/dev/kit"
        action-label="Open style guide"
      />
    </section>

    <section v-if="articles.length" aria-labelledby="articles-heading">
      <h2 id="articles-heading">From the magazine</h2>
      <div class="card-grid">
        <NuxtLink v-for="a in articles" :key="a.id" :to="`/articles/${a.slug}`" class="action-card glass">
          <span class="action-icon" aria-hidden="true">📰</span>
          <span class="action-body">
            <span class="action-title">{{ a.title }}</span>
            <span class="action-subtitle">{{ a.excerpt }}</span>
          </span>
          <span class="action-chevron" aria-hidden="true">›</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
const { data: departmentsData, pending: depsPending } = await useFetch('/api/departments')
const { data: productsData, pending } = await useFetch('/api/products', {
  query: { sort: 'popular', perPage: 8 }
})
const { data: articlesData } = await useFetch('/api/articles', { query: { perPage: 3 } })

const departments = computed(() => departmentsData.value?.departments ?? [])
const products = computed(() => productsData.value?.items ?? [])
const articles = computed(() => articlesData.value?.items ?? [])

useSeoMeta({ title: 'Store Front — Multi-Vendor Marketplace' })
</script>

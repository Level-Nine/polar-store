<template>
  <div class="enter">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › Shop</p>
    <h1 class="page-title">{{ route.query.q ? `Results for “${route.query.q}”` : 'Shop' }}</h1>

    <form class="toolbar" @submit.prevent="applyFilters">
      <div class="field" style="flex: 1; min-width: 200px">
        <label for="shop-q">Search</label>
        <input id="shop-q" v-model="q" type="search" placeholder="Search products…">
      </div>
      <div class="field">
        <label for="shop-sort">Sort by</label>
        <select id="shop-sort" v-model="sort">
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
          <option value="popular">Most popular</option>
          <option value="rating">Top rated</option>
        </select>
      </div>
      <button class="button primary" type="submit">Apply</button>
    </form>

    <div v-if="pending" class="card-grid" aria-busy="true">
      <SkeletonBlock v-for="n in 8" :key="n" shape="card" />
    </div>

    <div v-else-if="items.length" class="card-grid">
      <ProductCard v-for="p in items" :key="p.id" :product="p" />
    </div>

    <EmptyState
      v-else
      title="Nothing matched"
      message="Try a different keyword or clear the filters."
      icon="🔍"
      to="/shop"
      action-label="Clear filters"
    />

    <nav v-if="totalPages > 1" class="toolbar" style="justify-content: center; margin-top: var(--s-5)" aria-label="Pagination">
      <button class="button small" :disabled="page <= 1" @click="page--; fetchProducts()">‹ Prev</button>
      <span>Page {{ page }} of {{ totalPages }}</span>
      <button class="button small" :disabled="page >= totalPages" @click="page++; fetchProducts()">Next ›</button>
    </nav>
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()

const q = ref(String(route.query.q ?? ''))
const sort = ref(String(route.query.sort ?? 'newest'))
const page = ref(Number(route.query.page ?? 1) || 1)
const items = ref<any[]>([])
const total = ref(0)
const pending = ref(true)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / 20)))

async function fetchProducts() {
  pending.value = true
  try {
    const res = await $fetch<{ items: any[]; total: number }>('/api/products', {
      query: {
        q: q.value || undefined,
        sort: sort.value,
        page: page.value,
        perPage: 20,
        category: route.query.category || undefined,
        department: route.query.department || undefined,
        brand: route.query.brand || undefined
      }
    })
    items.value = res.items
    total.value = res.total
  } finally {
    pending.value = false
  }
}

function applyFilters() {
  page.value = 1
  router.push({
    path: '/shop',
    query: {
      q: q.value || undefined,
      sort: sort.value !== 'newest' ? sort.value : undefined,
      category: route.query.category || undefined,
      department: route.query.department || undefined
    }
  })
}

watch(
  () => route.query,
  () => {
    q.value = String(route.query.q ?? '')
    page.value = Number(route.query.page ?? 1) || 1
    fetchProducts()
  }
)

await fetchProducts()
useSeoMeta({ title: 'Shop — Store Front' })
</script>

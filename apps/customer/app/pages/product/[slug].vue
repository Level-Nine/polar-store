<template>
  <div v-if="product" class="enter">
    <p class="breadcrumbs">
      <NuxtLink to="/">Home</NuxtLink> › <NuxtLink to="/shop">Shop</NuxtLink> › {{ product.title }}
    </p>

    <div class="product-detail">
      <div class="card product-media" style="aspect-ratio: 1 / 1">
        <img
          v-if="activeImage"
          :src="activeImage"
          :alt="product.image_alt || product.title"
        >
        <span v-else aria-hidden="true" style="font-size: 4rem">🛍</span>
      </div>

      <div>
        <h1 class="page-title">{{ product.title }}</h1>
        <p v-if="product.store">
          Sold by <NuxtLink :to="{ path: '/shop', query: { store: product.store.slug } }">{{ product.store.name }}</NuxtLink>
        </p>

        <p class="product-price" style="font-size: 1.8rem">
          {{ formatMoney(product.price, product.currency) }}
          <span v-if="product.compare_at_price" class="price-compare" style="font-size: 1rem">
            {{ formatMoney(product.compare_at_price, product.currency) }}
          </span>
        </p>

        <p>
          <StatusPill v-if="product.in_stock" status="active" label="In stock" />
          <StatusPill v-else status="cancelled" label="Out of stock" />
          <span v-if="product.rating_count" style="margin-left: 8px; color: var(--c-text-2)">
            ★ {{ product.rating_avg.toFixed(1) }} ({{ product.rating_count }})
          </span>
        </p>

        <div class="toolbar" style="margin-top: var(--s-4)">
          <div class="field" style="width: 110px">
            <label for="qty">Quantity</label>
            <input id="qty" v-model.number="quantity" type="number" min="1" :max="product.stock">
          </div>
          <button
            class="button primary"
            type="button"
            :disabled="!product.in_stock || adding"
            @click="addToCart"
          >
            {{ adding ? 'Adding…' : 'Add to bag' }}
          </button>
          <button class="button" type="button" @click="saveWishlist">♡ Save</button>
          <button class="button ghost small" type="button" @click="addToCompare">⇄ Compare</button>
        </div>

        <p v-if="message" class="notice" role="status">{{ message }}</p>

        <h2 style="margin-top: var(--s-5)">Description</h2>
        <p style="white-space: pre-wrap; color: var(--c-text-2)">{{ product.description || 'No description yet.' }}</p>
      </div>
    </div>

    <section aria-labelledby="reviews-heading" style="margin-top: var(--s-6)">
      <h2 id="reviews-heading">Reviews</h2>
      <div v-if="reviews.length" class="list-card glass">
        <ul class="list">
          <li v-for="r in reviews" :key="r.id" class="list-row">
            <span class="list-main">
              <span class="list-item-title">{{ r.title || `${'★'.repeat(r.rating)} rating` }}</span>
              <span class="list-item-sub">{{ r.author?.name }} — {{ timeAgo(r.created_at) }}</span>
              <span v-if="r.body" class="list-item-sub">{{ r.body }}</span>
            </span>
          </li>
        </ul>
      </div>
      <EmptyState v-else title="No reviews yet" message="Be the first to review this product." icon="★" />
    </section>
  </div>

  <div v-else class="empty-state">
    <SkeletonBlock shape="card" />
  </div>
</template>

<script setup lang="ts">
const route = useRoute()
const slug = String(route.params.slug)

const { data } = await useFetch(`/api/products/${slug}`).catch(() => ({ data: ref(null) }))
const product = computed(() => (data.value as any)?.product ?? null)

const reviews = ref<any[]>([])
const quantity = ref(1)
const adding = ref(false)
const message = ref('')
const activeImage = computed(() => product.value?.images?.[0]?.url ?? null)

const { refresh: refreshCart } = useCart()

if (product.value) {
  const res = await useFetch(`/api/products/${slug}/reviews`).catch(() => null)
  reviews.value = ((res?.data.value as any)?.items ?? []) as any[]
}

async function addToCart() {
  adding.value = true
  message.value = ''
  try {
    await refreshCart()
    await $fetch('/api/cart/items', {
      method: 'POST',
      body: { productId: product.value.id, quantity: quantity.value }
    })
    await refreshCart()
    message.value = `Added ${quantity.value} × ${product.value.title} to your bag.`
  } catch (err: any) {
    message.value = err?.data?.message ?? 'Could not add to bag.'
  } finally {
    adding.value = false
  }
}

async function saveWishlist() {
  try {
    await $fetch('/api/wishlist', { method: 'POST', body: { productId: product.value.id } })
    message.value = 'Saved to your wishlist.'
  } catch (err: any) {
    message.value = err?.data?.message ?? 'Sign in to save items.'
  }
}

function addToCompare() {
  const list = JSON.parse(localStorage.getItem('sf_compare') ?? '[]')
  if (!list.includes(product.value.id)) list.push(product.value.id)
  localStorage.setItem('sf_compare', JSON.stringify(list.slice(-4)))
  message.value = 'Added to compare (up to 4 products).'
}

useSeoMeta({
  title: () => (product.value ? `${product.value.title} — Store Front` : 'Product — Store Front'),
  description: () => product.value?.seo_description ?? product.value?.description?.slice(0, 160)
})
</script>

<style scoped>
.product-detail {
  display: grid;
  grid-template-columns: minmax(240px, 420px) 1fr;
  gap: var(--s-5);
}

@media (max-width: 768px) {
  .product-detail { grid-template-columns: 1fr; }
}
</style>

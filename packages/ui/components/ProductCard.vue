<template>
  <NuxtLink :to="`/product/${product.slug}`" class="product-card card">
    <span class="product-media">
      <img v-if="product.image" :src="product.image" :alt="product.image_alt || product.title" loading="lazy">
      <span v-else aria-hidden="true">🛍</span>
    </span>
    <span class="product-body">
      <span class="product-title">{{ product.title }}</span>
      <span v-if="product.store" class="list-item-sub">{{ product.store.name }}</span>
      <span class="product-price">
        {{ formatMoney(product.price, product.currency) }}
        <span v-if="product.compare_at_price" class="price-compare">
          {{ formatMoney(product.compare_at_price, product.currency) }}
        </span>
      </span>
      <span class="product-badges">
        <StatusPill v-if="!product.in_stock" status="cancelled" label="Out of stock" />
        <StatusPill
          v-for="badge in product.badges"
          :key="badge"
          :status="badge === 'sale' ? 'pending' : 'info'"
          :label="badge"
        />
      </span>
    </span>
  </NuxtLink>
</template>

<script setup lang="ts">
defineProps<{ product: any }>()
</script>

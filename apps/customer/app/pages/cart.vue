<template>
  <div class="enter">
    <h1 class="page-title">Your bag</h1>

    <div v-if="pending" aria-busy="true">
      <SkeletonBlock v-for="n in 3" :key="n" shape="text" />
    </div>

    <template v-else-if="cart.items?.length">
      <div class="list-card glass" style="margin-bottom: var(--s-4)">
        <ul class="list">
          <li v-for="item in cart.items" :key="item.id" class="list-row">
            <span class="list-main">
              <span class="list-item-title">
                <NuxtLink :to="`/product/${item.product.slug}`">{{ item.product.title }}</NuxtLink>
              </span>
              <span class="list-item-sub">{{ formatMoney(item.unit_price, 'USD') }} each</span>
            </span>
            <label class="sr-only" :for="`qty-${item.id}`">Quantity for {{ item.product.title }}</label>
            <input
              :id="`qty-${item.id}`"
              style="width: 76px"
              type="number"
              min="0"
              :value="item.quantity"
              @change="setQty(item, Number(($event.target as HTMLInputElement).value))"
            >
            <span class="list-trailing">{{ formatMoney(item.line_total, 'USD') }}</span>
            <button class="button small danger" type="button" :aria-label="`Remove ${item.product.title}`" @click="removeItem(item)">
              ×
            </button>
          </li>
        </ul>
      </div>

      <div class="list-card glass" style="margin-bottom: var(--s-4)">
        <div class="toolbar">
          <div class="field" style="flex: 1">
            <label for="coupon">Coupon code</label>
            <input id="coupon" v-model="coupon" placeholder="SAVE10" autocomplete="off">
          </div>
          <button class="button" type="button" @click="applyCoupon">Apply</button>
        </div>
        <ul class="list" aria-label="Order summary">
          <li class="list-row"><span class="list-main">Subtotal</span><span class="list-trailing">{{ formatMoney(cart.totals.subtotal) }}</span></li>
          <li v-if="cart.totals.discount" class="list-row"><span class="list-main">Discount ({{ cart.coupon_code }})</span><span class="list-trailing">−{{ formatMoney(cart.totals.discount) }}</span></li>
          <li class="list-row"><span class="list-main">Shipping</span><span class="list-trailing">{{ cart.totals.shipping ? formatMoney(cart.totals.shipping) : 'Free' }}</span></li>
          <li class="list-row"><span class="list-main"><strong>Total</strong></span><span class="list-trailing"><strong>{{ formatMoney(cart.totals.total) }}</strong></span></li>
        </ul>
        <NuxtLink class="button primary" to="/checkout" style="width: 100%">Proceed to checkout</NuxtLink>
      </div>

      <p v-if="message" class="notice" role="status">{{ message }}</p>
    </template>

    <EmptyState
      v-else
      title="Your bag is empty"
      message="Browse the shop and add something tasty."
      icon="🛒"
      to="/shop"
      action-label="Browse products"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const { state: cart, refresh } = useCart()
const pending = ref(true)
const coupon = ref('')
const message = ref('')

onMounted(async () => {
  await refresh()
  pending.value = false
})

async function setQty(item: any, quantity: number) {
  message.value = ''
  try {
    await $fetch(`/api/cart/items/${item.id}`, { method: 'PATCH', body: { quantity } })
    await refresh()
  } catch (err: any) {
    message.value = err?.data?.message ?? 'Could not update quantity.'
    await refresh()
  }
}

async function removeItem(item: any) {
  await $fetch(`/api/cart/items/${item.id}`, { method: 'DELETE' })
  await refresh()
}

async function applyCoupon() {
  message.value = ''
  try {
    await $fetch('/api/cart/coupon', { method: 'POST', body: { code: coupon.value } })
    await refresh()
    message.value = 'Coupon applied.'
  } catch (err: any) {
    message.value = err?.data?.message ?? 'Coupon rejected.'
  }
}

useSeoMeta({ title: 'Bag — Store Front' })
</script>

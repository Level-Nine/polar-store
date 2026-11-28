<template>
  <div class="enter" style="max-width: 720px; margin: 0 auto">
    <p class="breadcrumbs"><NuxtLink to="/">Home</NuxtLink> › <NuxtLink to="/cart">Bag</NuxtLink> › Checkout</p>
    <h1 class="page-title">Checkout</h1>

    <div class="list-card glass" style="margin-bottom: var(--s-4)">
      <h2>Order summary</h2>
      <div v-if="pending" aria-busy="true"><SkeletonBlock shape="text" /></div>
      <ul v-else class="list">
        <li v-for="item in validation?.items ?? []" :key="item.id" class="list-row">
          <span class="list-main">
            <span class="list-item-title">{{ item.quantity }}× {{ item.product.title }}</span>
          </span>
          <span class="list-trailing">{{ formatMoney(item.line_total) }}</span>
        </li>
        <li class="list-row"><span class="list-main"><strong>Total</strong></span><span class="list-trailing"><strong>{{ formatMoney(validation?.totals?.total ?? 0) }}</strong></span></li>
      </ul>
      <p v-if="validation && !validation.ok" class="field-error" role="alert">
        Issues: {{ validation.issues.join(', ') }}
      </p>
    </div>

    <form class="list-card glass" novalidate @submit.prevent="placeOrder">
      <h2>Delivery address</h2>
      <div class="field">
        <label for="fullname">Full name</label>
        <input id="fullname" v-model="address.full_name" type="text" autocomplete="name" required>
      </div>
      <div class="field">
        <label for="line1">Address line</label>
        <input id="line1" v-model="address.line1" type="text" autocomplete="street-address" required>
      </div>
      <div class="toolbar">
        <div class="field" style="flex: 1">
          <label for="city">City</label>
          <input id="city" v-model="address.city" type="text" autocomplete="address-level2" required>
        </div>
        <div class="field" style="flex: 1">
          <label for="postal">Postal code</label>
          <input id="postal" v-model="address.postal_code" type="text" autocomplete="postal-code">
        </div>
      </div>

      <div class="field">
        <label for="notes">Delivery notes (optional)</label>
        <textarea id="notes" v-model="notes" rows="2" />
      </div>

      <p v-if="error" class="field-error" role="alert">{{ error }}</p>
      <button class="button primary" type="submit" style="width: 100%" :disabled="busy || !validation?.ok">
        {{ busy ? 'Placing order…' : `Place order — ${formatMoney(validation?.totals?.total ?? 0)}` }}
      </button>
      <p style="font-size: var(--fs-xs); color: var(--c-text-3); margin-top: var(--s-2)">
        Payment is settled with the cash/card stub gateway in development (full gateway flows arrive with admin payments).
      </p>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ middleware: 'auth' })

const router = useRouter()
const { refresh: refreshCart } = useCart()

const validation = ref<{ ok: boolean; issues: string[]; items: any[]; totals: any } | null>(null)
const pending = ref(true)
const busy = ref(false)
const error = ref('')
const notes = ref('')
const address = reactive({ full_name: '', line1: '', city: '', postal_code: '' })

async function validate() {
  pending.value = true
  try {
    validation.value = await $fetch('/api/checkout/validate', { method: 'POST', body: {} })
  } finally {
    pending.value = false
  }
}

async function placeOrder() {
  error.value = ''
  if (!address.full_name || !address.line1 || !address.city) {
    error.value = 'Fill in name, address and city.'
    return
  }
  busy.value = true
  try {
    const res = await $fetch<{ order: any }>('/api/orders', {
      method: 'POST',
      body: { address, notes: notes.value || undefined, payment_method: 'cod' }
    })
    await refreshCart()
    await router.push('/orders')
    return res
  } catch (err: any) {
    error.value = err?.data?.message ?? 'Could not place the order.'
  } finally {
    busy.value = false
  }
}

await validate()
useSeoMeta({ title: 'Checkout — Store Front' })
</script>

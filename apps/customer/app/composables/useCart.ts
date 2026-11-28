export interface CartTotals {
  subtotal: number
  discount: number
  shipping: number
  tax: number
  total: number
}

export interface CartState {
  id?: string
  count: number
  coupon_code?: string | null
  items?: any[]
  totals?: CartTotals
}

/** Reactive cart badge + refresh helpers (optimistic UI hooks live in phase 02). */
export function useCart() {
  const state = useState<CartState>('cart', () => ({ count: 0 }))
  const count = computed(() => state.value.count)

  async function refresh(): Promise<CartState> {
    try {
      const res = await $fetch<CartState>('/api/cart')
      state.value = res
      return res
    } catch {
      return state.value
    }
  }

  async function add(productId: string, quantity = 1, variantId?: string) {
    const res = await $fetch<CartState>('/api/cart/items', {
      method: 'POST',
      body: { productId, quantity, variantId }
    })
    state.value = res
    return res
  }

  return { state, count, refresh, add }
}

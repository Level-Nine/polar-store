<template>
  <section class="admin-products">
    <header class="page-heading">
      <div>
        <h1>Product management</h1>
        <p>Manage your catalog, variants, stock and product imagery.</p>
      </div>
      <button class="primary" type="button" @click="startCreate">Add product</button>
    </header>

    <div class="toolbar">
      <input v-model="search" type="search" placeholder="Search title or SKU…" aria-label="Search products">
      <select v-model="statusFilter" aria-label="Filter by status">
        <option value="">All statuses</option>
        <option value="draft">Draft</option>
        <option value="active">Active</option>
        <option value="archived">Archived</option>
      </select>
    </div>

    <p v-if="loadError" class="error" role="alert">{{ loadError }}</p>
    <p v-if="notice" class="notice" role="status">{{ notice }}</p>
    <div v-if="pending" class="empty">Loading products…</div>
    <div v-else-if="!filteredProducts.length" class="empty">No products match these filters.</div>
    <div v-else class="table-wrap">
      <table class="data-table">
        <thead>
          <tr><th>Product</th><th>SKU</th><th>Type</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr>
        </thead>
        <tbody>
          <tr v-for="product in filteredProducts" :key="product.id">
            <td class="product-cell">
              <img v-if="product.image" :src="product.image" :alt="product.image_alt || product.title">
              <span>{{ product.title }}</span>
            </td>
            <td>{{ product.sku || '—' }}</td>
            <td>{{ product.product_type }}</td>
            <td>{{ formatPrice(product.price, product.currency) }}</td>
            <td>{{ product.stock }}</td>
            <td><span class="status" :class="`status-${product.status}`">{{ product.status }}</span></td>
            <td class="actions">
              <button type="button" @click="startEdit(product.id)">Edit</button>
              <button v-if="product.status !== 'archived'" type="button" class="danger" @click="archiveProduct(product)">Archive</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <nav v-if="totalPages > 1" class="pagination" aria-label="Product pages">
      <button type="button" :disabled="page <= 1 || pending" @click="page--">Previous</button>
      <span>Page {{ page }} of {{ totalPages }}</span>
      <button type="button" :disabled="page >= totalPages || pending" @click="page++">Next</button>
    </nav>

    <div v-if="showForm" class="form-overlay" @click.self="closeForm">
      <section class="form-card" role="dialog" aria-modal="true" aria-labelledby="form-title">
        <header class="form-heading">
          <div>
            <h2 id="form-title">{{ editingId ? 'Edit product' : 'Create product' }}</h2>
            <p>Prices are entered in currency units and saved in minor units.</p>
          </div>
          <button type="button" class="close" aria-label="Close" @click="closeForm">×</button>
        </header>

        <form @submit.prevent="saveProduct">
          <div class="form-grid">
            <label>Title
              <input v-model.trim="form.title" required maxlength="160" autocomplete="off">
            </label>
            <label>Slug
              <input v-model.trim="form.slug" placeholder="Generated from title when blank">
            </label>
            <label>Product type
              <select v-model="form.product_type">
                <option value="simple">Simple</option>
                <option value="variable">Variable</option>
                <option value="digital">Digital</option>
                <option value="bundle">Bundle</option>
                <option value="subscription">Subscription</option>
              </select>
            </label>
            <label>Status
              <select v-model="form.status">
                <option value="draft">Draft</option>
                <option value="active">Active</option>
                <option value="archived">Archived</option>
              </select>
            </label>
            <label>Base price
              <input v-model.number="form.price" type="number" min="0" step="0.01" required>
            </label>
            <label>Compare-at price
              <input v-model.number="form.compare_at_price" type="number" min="0" step="0.01">
            </label>
            <label>Currency
              <input v-model.trim="form.currency" maxlength="3" required>
            </label>
            <label>Stock
              <input v-model.number="form.stock" type="number" min="0" step="1" required>
            </label>
            <label>Low-stock threshold
              <input v-model.number="form.low_stock_threshold" type="number" min="0" step="1">
            </label>
            <label>Minimum order quantity
              <input v-model.number="form.min_order_qty" type="number" min="1" step="1">
            </label>
            <label class="check">
              <input v-model="form.is_wholesale" type="checkbox"> Wholesale product
            </label>
            <label>Description
              <textarea v-model="form.description" rows="4" placeholder="Product description (plain text)"></textarea>
            </label>
          </div>

          <fieldset>
            <legend>Images</legend>
            <p class="helper">Add image URLs and alternative text. Upload and video storage are not configured in this slice.</p>
            <div v-for="(image, index) in form.images" :key="`image-${index}`" class="repeater-row">
              <label>Image URL<input v-model.trim="image.url" type="url" placeholder="https://…" /></label>
              <label>Alt text<input v-model.trim="image.alt" placeholder="Describe the image" /></label>
              <button type="button" class="danger" aria-label="Remove image" @click="removeRow(form.images, index)">Remove</button>
            </div>
            <button type="button" class="secondary" @click="form.images.push({ url: '', alt: '' })">Add image</button>
          </fieldset>

          <fieldset>
            <legend>Variants and SKUs</legend>
            <p class="helper">Each sellable SKU is a variant. A simple product can use one default variant.</p>
            <div v-for="(variant, index) in form.variants" :key="`variant-${index}`" class="repeater-row variant-row">
              <label>Variant title<input v-model.trim="variant.title" required placeholder="Default / Blue / Large"></label>
              <label>SKU<input v-model.trim="variant.sku" required autocomplete="off"></label>
              <label>Price override<input v-model.number="variant.price" type="number" min="0" step="0.01" placeholder="Base price"></label>
              <label>Stock<input v-model.number="variant.stock" type="number" min="0" step="1"></label>
              <button v-if="form.variants.length > 1" type="button" class="danger" aria-label="Remove variant" @click="removeRow(form.variants, index)">Remove</button>
            </div>
            <button type="button" class="secondary" @click="addVariant">Add variant</button>
          </fieldset>

          <p v-if="formError" class="error" role="alert">{{ formError }}</p>
          <footer class="form-actions">
            <button class="primary" type="submit" :disabled="saving">{{ saving ? 'Saving…' : 'Save product' }}</button>
            <button class="secondary" type="button" :disabled="saving" @click="closeForm">Cancel</button>
          </footer>
        </form>
      </section>
    </div>
  </section>
</template>

<script setup lang="ts">
type ProductImage = { url: string; alt: string }
type ProductVariant = { title: string; sku: string; price: number | null; stock: number }
type ProductRow = {
  id: string
  title: string
  sku?: string
  price: number
  currency: string
  stock: number
  status: string
  product_type: string
  image?: string | null
  image_alt?: string | null
}
type ProductForm = {
  title: string
  slug: string
  description: string
  product_type: string
  status: string
  price: number
  compare_at_price: number | null
  currency: string
  stock: number
  low_stock_threshold: number
  min_order_qty: number
  is_wholesale: boolean
  images: ProductImage[]
  variants: ProductVariant[]
}

const search = ref('')
const statusFilter = ref('')
const showForm = ref(false)
const editingId = ref<string | null>(null)
const saving = ref(false)
const formError = ref('')
const loadError = ref('')
const notice = ref('')
const form = ref<ProductForm>(blankForm())

const page = ref(1)
const { data: response, pending, refresh } = await useAsyncData('admin-products', () =>
  $fetch<{ items: ProductRow[]; totalPages: number }>('/api/admin/products', {
    query: {
      page: page.value,
      perPage: 50,
      ...(statusFilter.value ? { status: statusFilter.value } : {}),
      ...(search.value.trim() ? { q: search.value.trim() } : {})
    }
  }), { watch: [statusFilter, search, page] })

const products = computed(() => response.value?.items ?? [])
const filteredProducts = products
const totalPages = computed(() => response.value?.totalPages ?? 1)
watch([statusFilter, search], () => { page.value = 1 })

function blankForm(): ProductForm {
  return {
    title: '', slug: '', description: '', product_type: 'simple', status: 'draft',
    price: 0, compare_at_price: null, currency: 'USD', stock: 0,
    low_stock_threshold: 5, min_order_qty: 1, is_wholesale: false,
    images: [{ url: '', alt: '' }],
    variants: [{ title: 'Default', sku: '', price: null, stock: 0 }]
  }
}

function toMinorUnits(amount: number | null | undefined) {
  if (amount == null || Number.isNaN(Number(amount))) return null
  return Math.round(Number(amount) * 100)
}

function fromMinorUnits(amount: number | null | undefined) {
  return amount == null ? null : Number(amount) / 100
}

function formatPrice(amount: number, currency = 'USD') {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(amount / 100)
}

function removeRow<T>(rows: T[], index: number) {
  rows.splice(index, 1)
}

function addVariant() {
  form.value.variants.push({ title: '', sku: '', price: null, stock: 0 })
}

function startCreate() {
  editingId.value = null
  form.value = blankForm()
  formError.value = ''
  notice.value = ''
  showForm.value = true
}

async function startEdit(id: string) {
  formError.value = ''
  loadError.value = ''
  try {
    const { product } = await $fetch<{ product: any }>(`/api/admin/products/${id}`)
    editingId.value = id
    form.value = {
      title: product.title,
      slug: product.slug,
      description: product.description ?? '',
      product_type: product.product_type ?? 'simple',
      status: product.status,
      price: fromMinorUnits(product.price) ?? 0,
      compare_at_price: fromMinorUnits(product.compare_at_price),
      currency: product.currency ?? 'USD',
      stock: product.stock ?? 0,
      low_stock_threshold: product.low_stock_threshold ?? 5,
      min_order_qty: product.min_order_qty ?? 1,
      is_wholesale: Boolean(product.is_wholesale),
      images: product.images?.length
        ? product.images.map((image: any) => ({ url: image.url, alt: image.alt ?? '' }))
        : [{ url: '', alt: '' }],
      variants: product.variants?.length
        ? product.variants.map((variant: any) => ({
            title: variant.title, sku: variant.sku, price: fromMinorUnits(variant.price), stock: variant.stock
          }))
        : [{ title: 'Default', sku: '', price: null, stock: product.stock ?? 0 }]
    }
    showForm.value = true
  } catch (error: any) {
    loadError.value = error?.data?.message || error?.statusMessage || 'Could not load product details.'
  }
}

function closeForm() {
  if (saving.value) return
  showForm.value = false
}

async function saveProduct() {
  formError.value = ''
  const variants = form.value.variants.map(variant => ({
    ...variant,
    sku: variant.sku.trim(),
    title: variant.title.trim(),
    price: toMinorUnits(variant.price)
  }))
  if (!variants.length || variants.some(variant => !variant.sku || !variant.title)) {
    formError.value = 'Add at least one variant with a title and unique SKU.'
    return
  }

  const body = {
    ...form.value,
    title: form.value.title.trim(),
    price: toMinorUnits(form.value.price),
    compare_at_price: toMinorUnits(form.value.compare_at_price),
    stock: Math.max(0, Math.round(form.value.stock)),
    images: form.value.images
      .filter(image => image.url.trim())
      .map((image, position) => ({ ...image, position })),
    variants
  }

  saving.value = true
  try {
    if (editingId.value) {
      await $fetch(`/api/admin/products/${editingId.value}`, { method: 'PATCH', body })
      notice.value = 'Product updated.'
    } else {
      await $fetch('/api/admin/products', { method: 'POST', body })
      notice.value = 'Product created.'
    }
    showForm.value = false
    await refresh()
  } catch (error: any) {
    formError.value = error?.data?.message || error?.statusMessage || 'Could not save product.'
  } finally {
    saving.value = false
  }
}

async function archiveProduct(product: ProductRow) {
  if (!window.confirm(`Archive “${product.title}”? It will no longer be available for sale.`)) return
  notice.value = ''
  try {
    await $fetch(`/api/admin/products/${product.id}`, { method: 'DELETE' })
    notice.value = 'Product archived.'
    await refresh()
  } catch (error: any) {
    loadError.value = error?.data?.message || error?.statusMessage || 'Could not archive product.'
  }
}
</script>

<style scoped>
.admin-products { display: grid; gap: 1rem; min-width: 0; }
.page-heading, .form-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; }
.page-heading h1, .form-heading h2 { margin: 0 0 .25rem; }
.page-heading p, .form-heading p, .helper { margin: 0; opacity: .72; }
.toolbar, .form-actions { display: flex; align-items: center; gap: .65rem; }
.toolbar input { flex: 1; }
input, select, textarea, button { font: inherit; }
.toolbar input, .toolbar select, .form-card input:not([type=checkbox]), .form-card select, .form-card textarea {
  width: 100%; min-width: 0; padding: .62rem .75rem; border-radius: 9px;
  border: 1px solid var(--border, #d0d5dd); background: var(--surface, #fff); color: inherit;
}
.table-wrap { overflow-x: auto; border: 1px solid var(--border, #e4e7ec); border-radius: 12px; }
.data-table { width: 100%; border-collapse: collapse; text-align: left; }
.data-table th, .data-table td { padding: .75rem; border-bottom: 1px solid var(--border, #e4e7ec); white-space: nowrap; }
.product-cell { display: flex; align-items: center; gap: .65rem; }
.product-cell img { width: 38px; height: 38px; object-fit: cover; border-radius: 6px; }
.actions { display: flex; gap: .4rem; }
.pagination { display: flex; align-items: center; justify-content: center; gap: .8rem; }
button { cursor: pointer; border: 0; border-radius: 8px; padding: .55rem .8rem; }
button:disabled { opacity: .55; cursor: wait; }
.primary { background: var(--accent, #4f7cff); color: white; font-weight: 650; }
.secondary, .actions button, .close { background: var(--surface-muted, #f2f4f7); color: inherit; }
.danger { color: #b42318; background: #fff1f0; }
.status { padding: .2rem .5rem; border-radius: 999px; background: #f2f4f7; text-transform: capitalize; }
.status-active { color: #067647; background: #ecfdf3; }
.status-draft { color: #b54708; background: #fffaeb; }
.status-archived { color: #475467; }
.empty { padding: 2rem; text-align: center; opacity: .7; }
.error { color: #b42318; }
.notice { color: #067647; }
.form-overlay { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 1rem; background: rgb(16 24 40 / 55%); }
.form-card { width: min(850px, 100%); max-height: min(92dvh, 1000px); overflow: auto; padding: 1.25rem; border-radius: 14px; background: var(--surface, white); color: inherit; box-shadow: 0 20px 50px rgb(0 0 0 / 20%); }
.form-card form { display: grid; gap: 1rem; margin-top: 1rem; }
.form-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .8rem; }
.form-card label { display: grid; gap: .35rem; font-size: .9rem; font-weight: 600; }
.form-card .check { align-content: center; display: flex; gap: .5rem; }
.form-card fieldset { min-width: 0; display: grid; gap: .7rem; border: 1px solid var(--border, #d0d5dd); border-radius: 10px; padding: .8rem; }
.form-card legend { font-weight: 700; padding: 0 .25rem; }
.repeater-row { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 1.5fr) auto; gap: .6rem; align-items: end; }
.variant-row { grid-template-columns: minmax(0, 1.5fr) minmax(0, 1.5fr) minmax(0, 1fr) minmax(0, .8fr) auto; }
.close { padding: .1rem .55rem; font-size: 1.5rem; line-height: 1.3; }
.form-actions { justify-content: flex-end; }
@media (max-width: 680px) {
  .page-heading { align-items: flex-start; flex-direction: column; }
  .form-grid { grid-template-columns: 1fr; }
  .repeater-row, .variant-row { grid-template-columns: 1fr; }
}
</style>

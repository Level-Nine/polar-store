import { prisma } from './db'
import { badRequest, notFound, conflict } from './errors'

/**
 * Shared catalog service (Admin 4/5, Vendor 5). Both the admin and vendor
 * product CRUD paths converge here so ownership rules, SKU uniqueness and
 * variant/image handling are written once (phase 06: "shared, not duplicated").
 * All money is in minor units. Slugs are auto-derived and de-duplicated.
 */

export interface ProductWriteInput {
  title?: string
  slug?: string
  description?: string
  product_type?: string
  status?: string
  price?: number
  compare_at_price?: number | null
  currency?: string
  stock?: number
  low_stock_threshold?: number
  is_wholesale?: boolean
  min_order_qty?: number
  badges?: string[] | string | null
  seo_title?: string | null
  seo_description?: string | null
  department_id?: string | null
  category_id?: string | null
  brand_id?: string | null
  store_id?: string | null
  images?: { url: string; alt?: string | null; position?: number }[]
  variants?: { sku: string; title: string; options?: any; price?: number | null; stock?: number }[]
  volume_tiers?: { min_qty: number; max_qty?: number | null; price: number }[]
}

/** URL-safe slug from a title, with a fallback when empty. */
export function slugify(input: string): string {
  const base = String(input)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return base || `item-${Math.random().toString(36).slice(2, 8)}`
}

/** Ensure a slug is unique across Product, appending -2, -3 … on collision. */
export async function uniqueProductSlug(desired: string, ignoreId?: string): Promise<string> {
  const base = slugify(desired)
  let candidate = base
  let n = 1
  while (true) {
    const existing = await prisma.product.findUnique({ where: { slug: candidate } })
    if (!existing || existing.id === ignoreId) return candidate
    n += 1
    candidate = `${base}-${n}`
  }
}

/** Validate that a SKU is unused (or belongs to the product being edited). */
async function assertSkuFree(sku: string, productId?: string) {
  const existing = await prisma.productVariant.findUnique({ where: { sku } })
  if (existing && existing.product_id !== productId) {
    throw conflict(`SKU "${sku}" is already in use`)
  }
}

/** Normalize badges (stored as a JSON string column). */
function badgesToJson(badges?: string[] | string | null): string | null {
  if (badges == null) return null
  if (typeof badges === 'string') return JSON.stringify([badges])
  return JSON.stringify(badges)
}

/** Shared relation include for admin/vendor product payloads. */
const productInclude = {
  images: { orderBy: { position: 'asc' as const } },
  variants: true,
  volumeTiers: true,
  brand: true,
  category: true,
  department: true,
  store: true
}

function buildVariantData(variants: NonNullable<ProductWriteInput['variants']>) {
  return variants.map(v => ({
    sku: v.sku,
    title: v.title,
    options: v.options ? JSON.stringify(v.options) : null,
    price: v.price ?? null,
    stock: Math.max(0, Math.round(v.stock ?? 0))
  }))
}

/** Create a product (with optional variants/images/tiers). */
export async function createProduct(input: ProductWriteInput) {
  if (!input.title || !String(input.title).trim()) throw badRequest('Title is required')
  const slug = await uniqueProductSlug(input.slug || input.title)
  for (const v of input.variants ?? []) {
    if (v?.sku) await assertSkuFree(v.sku)
  }

  return prisma.product.create({
    data: {
      title: String(input.title).trim(),
      slug,
      description: input.description ?? '',
      product_type: input.product_type ?? 'simple',
      status: input.status ?? 'active',
      price: Math.max(0, Math.round(input.price ?? 0)),
      compare_at_price: input.compare_at_price ?? null,
      currency: input.currency ?? 'USD',
      stock: Math.max(0, Math.round(input.stock ?? 0)),
      low_stock_threshold: input.low_stock_threshold ?? 5,
      is_wholesale: !!input.is_wholesale,
      min_order_qty: Math.max(1, Math.round(input.min_order_qty ?? 1)),
      badges: badgesToJson(input.badges),
      seo_title: input.seo_title ?? null,
      seo_description: input.seo_description ?? null,
      department_id: input.department_id ?? null,
      category_id: input.category_id ?? null,
      brand_id: input.brand_id ?? null,
      store_id: input.store_id ?? null,
      images: input.images?.length
        ? { create: input.images.map((img, i) => ({ url: img.url, alt: img.alt ?? null, position: img.position ?? i })) }
        : undefined,
      variants: input.variants?.length ? { create: buildVariantData(input.variants) } : undefined,
      volumeTiers: input.volume_tiers?.length
        ? { create: input.volume_tiers.map(t => ({ min_qty: t.min_qty, max_qty: t.max_qty ?? null, price: t.price })) }
        : undefined
    },
    include: productInclude
  })
}

/** Update a product; replaces images/variants/tiers when those arrays are provided. */
export async function updateProduct(id: string, input: ProductWriteInput) {
  const existing = await prisma.product.findUnique({ where: { id } })
  if (!existing) throw notFound('Product not found')

  let slug: string | undefined
  if (input.slug && slugify(input.slug) !== existing.slug) {
    slug = await uniqueProductSlug(input.slug, id)
  }
  for (const v of input.variants ?? []) {
    if (v?.sku) await assertSkuFree(v.sku, id)
  }

  return prisma.product.update({
    where: { id },
    data: {
      title: input.title != null ? String(input.title).trim() : undefined,
      slug,
      description: input.description ?? undefined,
      product_type: input.product_type ?? undefined,
      status: input.status ?? undefined,
      price: input.price != null ? Math.max(0, Math.round(input.price)) : undefined,
      compare_at_price: input.compare_at_price !== undefined ? input.compare_at_price : undefined,
      currency: input.currency ?? undefined,
      stock: input.stock != null ? Math.max(0, Math.round(input.stock)) : undefined,
      low_stock_threshold: input.low_stock_threshold ?? undefined,
      is_wholesale: input.is_wholesale != null ? !!input.is_wholesale : undefined,
      min_order_qty: input.min_order_qty != null ? Math.max(1, Math.round(input.min_order_qty)) : undefined,
      badges: input.badges !== undefined ? badgesToJson(input.badges) : undefined,
      seo_title: input.seo_title !== undefined ? input.seo_title : undefined,
      seo_description: input.seo_description !== undefined ? input.seo_description : undefined,
      department_id: input.department_id !== undefined ? input.department_id : undefined,
      category_id: input.category_id !== undefined ? input.category_id : undefined,
      brand_id: input.brand_id !== undefined ? input.brand_id : undefined,
      ...(input.images
        ? {
            images: {
              deleteMany: {},
              create: input.images.map((img, i) => ({ url: img.url, alt: img.alt ?? null, position: img.position ?? i }))
            }
          }
        : {}),
      ...(input.variants ? { variants: { deleteMany: {}, create: buildVariantData(input.variants) } } : {}),
      ...(input.volume_tiers
        ? {
            volumeTiers: {
              deleteMany: {},
              create: input.volume_tiers.map(t => ({ min_qty: t.min_qty, max_qty: t.max_qty ?? null, price: t.price }))
            }
          }
        : {})
    },
    include: productInclude
  })
}

/** Resolve the store owned by a vendor (null when none). Used to scope every vendor query. */
export async function vendorStoreId(userId: string): Promise<string | null> {
  const store = await prisma.store.findFirst({ where: { owner_id: userId } })
  return store?.id ?? null
}

/** Load a product and assert it belongs to the given store (404 otherwise — never leak cross-store). */
export async function assertProductInStore(productId: string, storeId: string | null) {
  const product = await prisma.product.findUnique({ where: { id: productId } })
  if (!product || product.store_id !== storeId) throw notFound('Product not found')
  return product
}

type Any = Record<string, any>

export function serializeUser(user: Any, roles?: string[]) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatar_url: user.avatar_url,
    account_type: user.account_type,
    status: user.status,
    email_verified_at: user.email_verified_at,
    locale: user.locale,
    currency: user.currency,
    timezone: user.timezone,
    created_at: user.created_at,
    roles: roles ?? (user.userRoles ?? []).map((ur: Any) => ur.role?.name).filter(Boolean)
  }
}

export function serializeProduct(p: Any, opts: { detail?: boolean } = {}) {
  const base = {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price: p.price,
    compare_at_price: p.compare_at_price,
    currency: p.currency,
    stock: p.stock,
    low_stock_threshold: p.low_stock_threshold,
    in_stock: p.stock > 0,
    status: p.status,
    product_type: p.product_type,
    badges: p.badges ? JSON.parse(p.badges) : [],
    is_wholesale: p.is_wholesale,
    min_order_qty: p.min_order_qty,
    rating_avg: p.rating_avg,
    rating_count: p.rating_count,
    image: p.images?.[0]?.url ?? null,
    image_alt: p.images?.[0]?.alt ?? p.title,
    brand: p.brand ? { id: p.brand.id, name: p.brand.name, slug: p.brand.slug } : null,
    category: p.category ? { id: p.category.id, name: p.category.name, slug: p.category.slug } : null,
    department: p.department ? { id: p.department.id, name: p.department.name, slug: p.department.slug } : null,
    store: p.store ? { id: p.store.id, name: p.store.name, slug: p.store.slug } : null,
    created_at: p.created_at
  }
  if (!opts.detail) return base
  return {
    ...base,
    description: p.description,
    seo_title: p.seo_title,
    seo_description: p.seo_description,
    images: (p.images ?? []).map((img: Any) => ({ id: img.id, url: img.url, alt: img.alt, position: img.position })),
    variants: (p.variants ?? []).map((v: Any) => ({
      id: v.id, sku: v.sku, title: v.title, options: v.options ? JSON.parse(v.options) : null, price: v.price, stock: v.stock
    })),
    volume_tiers: (p.volumeTiers ?? []).map((t: Any) => ({ min_qty: t.min_qty, max_qty: t.max_qty, price: t.price }))
  }
}

export function serializeStore(s: Any) {
  return {
    id: s.id,
    name: s.name,
    slug: s.slug,
    status: s.status,
    description: s.description,
    logo_url: s.logo_url,
    banner_url: s.banner_url,
    owner_id: s.owner_id,
    created_at: s.created_at
  }
}

export function serializeOrder(o: Any) {
  return {
    id: o.id,
    number: o.number,
    status: o.status,
    payment_status: o.payment_status,
    fulfillment: o.fulfillment,
    subtotal: o.subtotal,
    discount: o.discount,
    shipping: o.shipping,
    tax: o.tax,
    total: o.total,
    currency: o.currency,
    placed_at: o.placed_at,
    notes: o.notes,
    items: (o.items ?? []).map((it: Any) => ({
      id: it.id, product_id: it.product_id, title: it.title, sku: it.sku,
      quantity: it.quantity, unit_price: it.unit_price, total: it.total
    })),
    status_events: (o.statusEvents ?? []).map((ev: Any) => ({
      status: ev.status, note: ev.note, created_at: ev.created_at
    }))
  }
}

export function serializeReview(r: Any) {
  return {
    id: r.id,
    product_id: r.product_id,
    rating: r.rating,
    title: r.title,
    body: r.body,
    status: r.status,
    created_at: r.created_at,
    author: r.user ? { id: r.user.id, name: r.user.name ?? 'Customer', avatar_url: r.user.avatar_url } : null
  }
}

export function serializeArticle(a: Any, opts: { detail?: boolean } = {}) {
  const base = {
    id: a.id,
    title: a.title,
    slug: a.slug,
    excerpt: a.excerpt,
    category: a.category,
    tags: a.tags ? JSON.parse(a.tags) : [],
    featured: a.featured,
    view_count: a.view_count,
    published_at: a.published_at,
    author: a.author ? { id: a.author.id, name: a.author.name ?? 'Editorial', avatar_url: a.author.avatar_url } : null
  }
  if (!opts.detail) return base
  return { ...base, body: a.body, seo_title: a.seo_title, seo_description: a.seo_description }
}

export function serializeNotification(n: Any) {
  return {
    id: n.id, type: n.type, title: n.title, body: n.body, data: n.data ? JSON.parse(n.data) : null,
    read: !!n.read_at, created_at: n.created_at
  }
}

export function serializeTicket(t: Any) {
  return {
    id: t.id, subject: t.subject, category: t.category, status: t.status, priority: t.priority,
    created_at: t.created_at, updated_at: t.updated_at,
    messages: (t.messages ?? []).map((m: Any) => ({
      id: m.id, body: m.body, sender_id: m.sender_id, created_at: m.created_at
    }))
  }
}

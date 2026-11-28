import type { H3Event } from 'h3'
import { prisma } from './db'
import { addCartItem, getCartPayload } from './cart'

export interface ChatContext {
  sessionId: string
  userId?: string | null
  userName?: string | null
}

export interface ChatReply {
  intent: string
  reply: string
  data?: Record<string, unknown>
}

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'i', 'want', 'need', 'show', 'me', 'find', 'search', 'for', 'some', 'of',
  'please', 'buy', 'get', 'looking', 'look', 'online', 'shop', 'product', 'products', 'item', 'items'
])

export function _stripCommandWords(text: string, extra: string[] = []): string {
  const removed = new Set([...STOP_WORDS, ...extra.map(w => w.toLowerCase())])
  return text
    .toLowerCase()
    .replace(/[^\w\s'-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .filter(w => !removed.has(w))
    .join(' ')
    .trim()
}

function tokenize(text: string): string[] {
  return _stripCommandWords(text).split(' ').filter(Boolean)
}

/** Score active products against free-text tokens; returns ranked matches. */
export async function _filterProducts(tokens: string[], limit = 5) {
  if (tokens.length === 0) return []
  const rows = await prisma.product.findMany({
    where: { status: 'active' },
    take: 500,
    include: { images: { orderBy: { position: 'asc' }, take: 1 }, store: true }
  })
  const scored = rows
    .map(p => {
      const hay = `${p.title} ${p.slug} ${p.description}`.toLowerCase()
      let score = 0
      for (const t of tokens) {
        if (p.title.toLowerCase().includes(t)) score += 3
        else if (hay.includes(t)) score += 1
      }
      return { product: p, score }
    })
    .filter(r => r.score > 0)
    .sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map(r => r.product)
}

export async function _matchProduct(query: string) {
  const matches = await _filterProducts(tokenize(query), 1)
  return matches[0] ?? null
}

function productCard(p: any) {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    price: p.price,
    currency: p.currency,
    stock: p.stock,
    image: p.images?.[0]?.url ?? null
  }
}

/** Cart intents — "add 2 milk to cart" / "show my cart". */
export async function _handleCart(
  message: string,
  ctx: ChatContext,
  event: H3Event | null
): Promise<ChatReply | null> {
  const addMatch = message.match(/^\s*(?:add|put|place)\s+(\d+)?\s*(?:of\s+)?(.+?)\s+to\s+(?:my\s+)?cart/i)
  const viewMatch = /^\s*(?:show|view|open|what(?:'s|\s+is)\s+in)\s+(?:my\s+)?cart\b/i
  if (addMatch) {
    const quantity = Math.max(1, Number.parseInt(addMatch[1] ?? '1', 10) || 1)
    const query = addMatch[2].trim()
    const product = await _matchProduct(query)
    if (!product) {
      return {
        intent: 'cart.add.missing_product',
        reply: `I couldn't find a product matching "${query}". Try a different name or browse the shop.`,
        data: { query }
      }
    }
    if (!ctx.userId || !event) {
      return {
        intent: 'cart.add.anonymous',
        reply: `I found “${product.title}”, but you need to sign in to add it to your cart. Your session id is ${ctx.sessionId} — sign in and I'll pick it right back up.`,
        data: { session_id: ctx.sessionId, product: productCard(product), requires_auth: true }
      }
    }
    const cart = await addCartItem(event, { productId: product.id, quantity })
    return {
      intent: 'cart.add',
      reply: `Added ${quantity} × ${product.title} to your cart. Your bag now has ${cart.count} item${cart.count === 1 ? '' : 's'}.`,
      data: { product: productCard(product), quantity, cart_count: cart.count, totals: cart.totals }
    }
  }
  if (viewMatch) {
    if (!ctx.userId || !event) {
      return {
        intent: 'cart.view.anonymous',
        reply: `You're browsing as session ${ctx.sessionId} — sign in to see your cart.`,
        data: { session_id: ctx.sessionId, requires_auth: true }
      }
    }
    const cart = await getCartPayload(event)
    const summary = cart.items.map((i: any) => `${i.quantity}× ${i.product.title}`).join(', ')
    return {
      intent: 'cart.view',
      reply: cart.items.length
        ? `Your bag: ${summary}. Total: ${(cart.totals.total / 100).toFixed(2)} ${'USD'}.`
        : 'Your cart is empty — tell me what you\'re looking for and I\'ll find it.',
      data: { cart }
    }
  }
}

/** Product discovery intents — "show me organic milk". */
export async function _handleProducts(message: string): Promise<ChatReply | null> {
  const productIntent = message.match(/^\s*(?:show|find|search|do\s+you\s+have|i\s+need|i\s+want)\s+(?:me\s+)?(?:some\s+|any\s+)?(.+)/i)
  if (!productIntent) return null
  const query = productIntent[1].trim()
  const products = await _filterProducts(tokenize(query), 3)
  if (products.length === 0) {
    return {
      intent: 'products.none',
      reply: `I couldn't find anything for “${query}”. Try another keyword, or browse departments from the shop page.`,
      data: { query }
    }
  }
  const lines = products.map((p: any) => `• ${p.title} — ${(p.price / 100).toFixed(2)} ${p.currency}`).join('\n')
  return {
    intent: 'products',
    reply: `Here's what I found for “${query}”:\n${lines}`,
    data: { query, products: products.map(productCard) }
  }
}

/** Article intents — "show me articles about coffee". */
export async function _handleArticles(message: string): Promise<ChatReply | null> {
  const match = message.match(/^\s*(?:show|find|read)\s+(?:me\s+)?(?:any\s+)?(?:articles?|guides?|blogs?|tips?)\s*(?:about|on|for|related\s+to)?\s*(.*)/i)
  const howTo = message.match(/^\s*(?:how\s+to|what\s+is)\s+(.+)/i)
  const query = (match?.[1] || howTo?.[1] || '').trim()
  if (!match && !howTo) return null

  const where = query
    ? {
        status: 'published' as const,
        OR: [
          { title: { contains: query } },
          { excerpt: { contains: query } },
          { body: { contains: query } },
          { tags: { contains: query } }
        ]
      }
    : { status: 'published' as const }
  const articles = await prisma.article.findMany({
    where,
    orderBy: [{ featured: 'desc' }, { published_at: 'desc' }],
    take: 3
  })
  if (articles.length === 0) {
    return {
      intent: 'articles.none',
      reply: query
        ? `I don't have an article on “${query}” yet — check back soon.`
        : 'No articles published yet.',
      data: { query }
    }
  }
  const lines = articles.map(a => `• ${a.title} (/${a.slug})`).join('\n')
  return {
    intent: 'articles',
    reply: `Here you go:\n${lines}`,
    data: { query, articles: articles.map(a => ({ id: a.id, title: a.title, slug: a.slug })) }
  }
}

/** Support intent — FAQ hand-off. */
export async function _handleSupport(): Promise<ChatReply> {
  const faqs = await prisma.article.findMany({
    where: { status: 'published', category: 'faq' },
    take: 3
  })
  const lines = faqs.map((a: any) => `• ${a.title} (/${a.slug})`).join('\n')
  return {
    intent: 'support',
    reply:
      `I can help with orders, products and account questions. ` +
      (lines ? `Frequently asked:\n${lines}` : 'You can also open a support ticket from your account page.') ,
    data: { faqs: faqs.map((a: any) => ({ title: a.title, slug: a.slug })) }
  }
}

/** Order status intent — "where is my order". */
export async function _handleOrderStatus(ctx: ChatContext): Promise<ChatReply> {
  if (!ctx.userId) {
    return {
      intent: 'order_status.anonymous',
      reply: `Sign in with session ${ctx.sessionId} to track your orders.`,
      data: { session_id: ctx.sessionId, requires_auth: true }
    }
  }
  const latest = await prisma.order.findFirst({
    where: { user_id: ctx.userId },
    orderBy: { placed_at: 'desc' },
    include: { statusEvents: { orderBy: { created_at: 'desc' }, take: 1 } }
  })
  if (!latest) {
    return { intent: 'order_status.none', reply: 'You have no orders yet.', data: {} }
  }
  return {
    intent: 'order_status',
    reply: `Your latest order ${latest.number} is ${latest.status}.`,
    data: {
      order: {
        id: latest.id,
        number: latest.number,
        status: latest.status,
        total: latest.total,
        currency: latest.currency,
        placed_at: latest.placed_at
      }
    }
  }
}

export function _fallbackReply(message: string): ChatReply {
  return {
    intent: 'fallback',
    reply:
      `I can help you find products, manage your cart, track orders, or discover articles. ` +
      `Try “add 2 apples to my cart”, “show me bread”, or “where is my order”. (You said: “${message.slice(0, 120)}”)`,
    data: {}
  }
}

const GREETING = /^\s*(?:hi|hello|hey|yo|good\s+(?:morning|afternoon|evening))\b/i
const ORDER_STATUS = /(?:where(?:'s|\s+is)?\s+my\s+order|track\s+(?:my\s+)?order|order\s+status)/i
const SUPPORT = /\b(?:help|support|faq|contact|problem|issue)\b/i

/** Main entry: route a chat message to its intent handler. */
export async function routeMessage(message: string, ctx: ChatContext, event: H3Event | null): Promise<ChatReply> {
  const text = (message ?? '').trim()
  if (!text) return { intent: 'empty', reply: 'Type a message to get started.', data: {} }

  if (GREETING.test(text)) {
    return {
      intent: 'greeting',
      reply: `Hi${ctx.userName ? ` ${ctx.userName}` : ''}! I can find products, add them to your cart, track orders and surface articles. What are you looking for?`,
      data: {}
    }
  }
  const cartReply = await _handleCart(text, ctx, event)
  if (cartReply) return cartReply
  if (ORDER_STATUS.test(text)) return _handleOrderStatus(ctx)
  const productReply = await _handleProducts(text)
  if (productReply) return productReply
  const articleReply = await _handleArticles(text)
  if (articleReply) return articleReply
  if (SUPPORT.test(text)) return _handleSupport()
  return _fallbackReply(text)
}


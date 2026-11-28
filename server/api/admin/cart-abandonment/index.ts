/**
 * POST /api/admin/cart-abandonment — recovery rules + abandoned cart report
 * (Admin 28). GET returns rules (settings `cart_abandon.*`) + SavedCart rows
 * with per-cart status; POST runs the recovery job once (marks carts contacted,
 * notifying owners — accept: "seeded abandoned cart gets a recovery message and
 * is excluded on second run").
 */
import { notifyMany } from '../../../utils/notifier'

export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const method = event.method

    if (method === 'POST') {
      const body = await readBody(event)
      if (body?.save_rules && typeof body.save_rules === 'object') {
        for (const [k, v] of Object.entries(body.save_rules)) {
          await prisma.platformSetting.upsert({
            where: { key: `cart_abandon.${k}` },
            update: { value: String(v), updated_by: auth.userId },
            create: { key: `cart_abandon.${k}`, value: String(v), updated_by: auth.userId }
          })
        }
      }

      if (body?.run) {
        const candidates = await prisma.savedCart.findMany({ where: { status: 'saved', recovery_sent_at: null } })
        for (const cart of candidates) {
          if (cart.user_id) {
            await notifyMany([cart.user_id], {
              type: 'cart.abandoned',
              title: 'You left items behind',
              body: 'Your cart is waiting — complete your order before it sells out.',
              channel: 'in_app'
            })
          }
          await prisma.savedCart.update({ where: { id: cart.id }, data: { recovery_sent_at: new Date(), status: 'recovery_sent' } })
        }
        await auditFromEvent(event, { action: 'admin.cart_abandon.run', entityType: 'saved_cart', after: { contacted: candidates.length } })
        return { contacted: candidates.length }
      }
    }

    const [ruleRows, carts] = await Promise.all([
      prisma.platformSetting.findMany({ where: { key: { startsWith: 'cart_abandon.' } } }),
      prisma.savedCart.findMany({ orderBy: { updated_at: 'desc' }, take: 100, include: { user: { select: { email: true } } } })
    ])

    const rules: Record<string, string> = {
      delay_hours: '1',
      channel: 'in_app',
      incentive_percent: '10',
      ...Object.fromEntries(ruleRows.map(r => [r.key.replace('cart_abandon.', ''), r.value]))
    }

    return {
      rules,
      carts: carts.map(c => ({
        id: c.id,
        status: c.recovery_sent_at ? 'contacted' : 'saved',
        items: safeParse(c.items, []),
        updated_at: c.updated_at,
        email: c.user?.email ?? null
      })),
      report: {
        total: carts.length,
        contacted: carts.filter(c => c.recovery_sent_at).length
      }
    }
  })
)

function safeParse(raw: string, fallback: unknown) {
  try { return JSON.parse(raw) } catch { return fallback }
}

/**
 * GET /api/vendor/payouts — vendor payout ledger (Vendor 15).
 * Earnings are the sum of the vendor's order items; payouts are Payout rows.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const store = await prisma.store.findFirst({ where: { owner_id: auth.userId } })
    if (!store) throw notFound('No store found')

    const [payouts, earnedAgg, pendingPayouts] = await Promise.all([
      prisma.payout.findMany({ where: { user_id: auth.userId, kind: 'vendor' }, orderBy: { created_at: 'desc' }, take: 100 }),
      prisma.orderItem.aggregate({
        _sum: { total: true },
        where: { store_id: store.id, order: { status: { in: ['delivered', 'shipped', 'processing', 'confirmed'] } } }
      }),
      prisma.payout.aggregate({ _sum: { amount: true }, where: { user_id: auth.userId, kind: 'vendor', status: 'pending' } })
    ])

    return {
      earned_total: earnedAgg._sum.total ?? 0,
      pending_payouts: pendingPayouts._sum.amount ?? 0,
      payouts
    }
  })
)

import { requireApprovedAffiliate } from '../../utils/affiliate'

/**
 * GET /api/affiliate/dashboard — affiliate aggregates (Affiliate 3).
 * Clicks / conversions / commissions / pending payout.
 */
export default defineEventHandler(async event =>
  requireRole('affiliate')(event, async () => {
    const auth = requireUser(event)
    const affiliate = await requireApprovedAffiliate(auth)

    const [clickAgg, commAgg, pendingAgg, recentLinks] = await Promise.all([
      prisma.affiliateClick.aggregate({
        _count: true,
        where: { link: { affiliate_id: affiliate.id }, is_bot: false }
      }),
      prisma.affiliateCommission.aggregate({ _sum: { amount: true }, _count: true, where: { affiliate_id: affiliate.id } }),
      prisma.affiliateCommission.aggregate({
        _sum: { amount: true },
        where: { affiliate_id: affiliate.id, status: 'pending' }
      }),
      prisma.affiliateLink.findMany({
        where: { affiliate_id: affiliate.id },
        orderBy: { click_count: 'desc' },
        take: 5
      })
    ])

    return {
      commission_rate: affiliate.commission_rate,
      clicks: clickAgg._count,
      conversions: commAgg._count,
      earned_total: commAgg._sum.amount ?? 0,
      pending_payout: pendingAgg._sum.amount ?? 0,
      top_links: recentLinks.map(l => ({ id: l.id, label: l.label, short_url: `/s/${l.token}`, click_count: l.click_count }))
    }
  })
)

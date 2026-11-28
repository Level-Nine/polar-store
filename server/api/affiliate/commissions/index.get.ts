import { requireApprovedAffiliate } from '../../../utils/affiliate'

/**
 * GET /api/affiliate/commissions — commission ledger (Affiliate 8).
 * `?status=pending|approved|paid|reversed` filters by status.
 */
export default defineEventHandler(async event =>
  requireRole('affiliate')(event, async () => {
    const auth = requireUser(event)
    const affiliate = await requireApprovedAffiliate(auth)
    const query = getQuery(event)
    const where: any = { affiliate_id: affiliate.id }
    if (query.status) where.status = String(query.status)

    const [total, agg, rows] = await Promise.all([
      prisma.affiliateCommission.count({ where }),
      prisma.affiliateCommission.aggregate({ _sum: { amount: true }, where }),
      prisma.affiliateCommission.findMany({ where, orderBy: { created_at: 'desc' }, take: 100 })
    ])
    return {
      total_count: total,
      total_amount: agg._sum.amount ?? 0,
      commissions: rows
    }
  })
)

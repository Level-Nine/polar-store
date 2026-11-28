import { requireApprovedAffiliate } from '../../../utils/affiliate'

/**
 * GET /api/affiliate/links — list the affiliate's tracked links (Affiliate 4).
 */
export default defineEventHandler(async event =>
  requireRole('affiliate')(event, async () => {
    const auth = requireUser(event)
    const affiliate = await requireApprovedAffiliate(auth)
    const links = await prisma.affiliateLink.findMany({
      where: { affiliate_id: affiliate.id },
      orderBy: { created_at: 'desc' },
      take: 100
    })
    return { links: links.map(l => ({ ...l, short_url: `/s/${l.token}` })) }
  })
)

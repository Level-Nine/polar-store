import { requireApprovedAffiliate, newLinkToken } from '../../../utils/affiliate'

/**
 * POST /api/affiliate/links — generate a tracked link (Affiliate 4).
 * Creates a short token bound to a target URL (+ optional coupon_code).
 */
export default defineEventHandler(async event =>
  requireRole('affiliate')(event, async () => {
    const auth = requireUser(event)
    const affiliate = await requireApprovedAffiliate(auth)
    const body = await readBody(event)
    const target_url = String(body?.target_url ?? '').trim()
    if (!target_url) throw badRequest('target_url is required')

    const link = await prisma.affiliateLink.create({
      data: {
        affiliate_id: affiliate.id,
        token: newLinkToken(),
        target_url,
        label: body?.label ?? null,
        coupon_code: body?.coupon_code ?? null,
        expires_at: body?.expires_at ? new Date(body.expires_at) : null
      }
    })
    return { link: { ...link, short_url: `/s/${link.token}` } }
  })
)

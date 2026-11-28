import { prisma } from '../../utils/db'

/**
 * GET /s/:token — affiliate link redirect + click tracking (Affiliate 4/7).
 * Records an AffiliateClick (bot-filtered), bumps click_count, and 302s to the
 * target. Expired links return 410 Gone; unknown tokens 404.
 */
export default defineEventHandler(async event => {
  const token = getRouterParam(event, 'token')
  const link = await prisma.affiliateLink.findUnique({ where: { token: token ?? '' } })
  if (!link) throw createError({ statusCode: 404, statusMessage: 'Link not found' })
  if (link.expires_at && link.expires_at < new Date()) {
    throw createError({ statusCode: 410, statusMessage: 'This link has expired' })
  }

  const ua = (event.node.req.headers['user-agent'] as string) ?? ''
  const isBot = /bot|crawl|spider|slurp|headless/i.test(ua)
  const ip =
    (event.node.req.headers['cf-connecting-ip'] as string) ||
    (event.node.req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    event.node.req.socket.remoteAddress ||
    null

  await prisma.affiliateClick.create({
    data: {
      link_id: link.id,
      ip,
      referrer: (event.node.req.headers.referer as string) ?? null,
      user_agent: ua.slice(0, 500),
      is_bot: isBot
    }
  })
  if (!isBot) {
    await prisma.affiliateLink.update({ where: { id: link.id }, data: { click_count: { increment: 1 } } })
  }

  return sendRedirect(event, link.target_url, 302)
})

/**
 * GET /api/super/operations — cross-tenant courier, affiliate and support queues.
 */
export default defineEventHandler(event =>
  requireRole('super_admin')(event, async () => {
    const [couriers, affiliates, escalations] = await Promise.all([
      prisma.courierProfile.findMany({
        orderBy: { updated_at: 'desc' },
        take: 100,
        include: { user: { select: { id: true, name: true, email: true } } }
      }),
      prisma.affiliate.findMany({
        orderBy: { updated_at: 'desc' },
        take: 100,
        include: {
          user: { select: { id: true, name: true, email: true } },
          _count: { select: { commissions: true } },
          links: { select: { click_count: true } }
        }
      }),
      prisma.supportTicket.findMany({
        where: { status: { in: ['open', 'pending'] } },
        orderBy: { updated_at: 'desc' },
        take: 100,
        select: {
          id: true,
          subject: true,
          status: true,
          priority: true,
          created_at: true,
          updated_at: true,
          user: { select: { name: true, email: true } }
        }
      })
    ])

    return {
      couriers: couriers.map(({ user, ...courier }) => ({ ...courier, user })),
      affiliates: affiliates.map(({ user, _count, links, ...affiliate }) => ({
        ...affiliate,
        user,
        click_count: links.reduce((sum, link) => sum + link.click_count, 0),
        commission_count: _count.commissions
      })),
      escalations
    }
  })
)

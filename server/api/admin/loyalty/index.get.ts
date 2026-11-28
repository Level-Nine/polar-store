/**
 * GET /api/admin/loyalty — loyalty program overview (Admin 17).
 * Earn rules live in platform settings (`loyalty.*`); rewards come from
 * RewardCatalogItem; accounts ranked by points; recent adjustments.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const [settingsRows, rewards, accounts, recent] = await Promise.all([
      prisma.platformSetting.findMany({ where: { key: { startsWith: 'loyalty.' } } }),
      prisma.rewardCatalogItem.findMany({ orderBy: { points_cost: 'asc' } }),
      prisma.loyaltyAccount.findMany({
        orderBy: { points: 'desc' },
        take: 50,
        include: { user: { select: { email: true, name: true } } }
      }),
      prisma.loyaltyTransaction.findMany({
        orderBy: { created_at: 'desc' },
        take: 30,
        include: { account: { include: { user: { select: { email: true } } } } }
      })
    ])

    const rules: Record<string, string> = {}
    for (const r of settingsRows) rules[r.key.replace('loyalty.', '')] = r.value

    return {
      rules: {
        earn_per_currency: rules.earn_per_currency ?? '1',
        signup_bonus: rules.signup_bonus ?? '100',
        review_bonus: rules.review_bonus ?? '50',
        redeem_per_point: rules.redeem_per_point ?? '1',
        ...rules
      },
      rewards,
      accounts: accounts.map(a => ({ ...a, user: { email: a.user.email, name: a.user.name } })),
      recent_adjustments: recent.map(t => ({
        id: t.id,
        delta: t.delta,
        reason: t.reason,
        created_at: t.created_at,
        email: t.account.user.email
      }))
    }
  })
)

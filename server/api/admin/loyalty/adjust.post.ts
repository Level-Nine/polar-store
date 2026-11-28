/**
 * POST /api/admin/loyalty/adjust — manual points adjustment (Admin 17).
 * Body: { user_id, delta, reason } — writes LoyaltyTransaction + audit entry.
 * Accept: "manual adjustment writes audit entry".
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const body = await readBody(event)
    const userId = String(body?.user_id ?? '')
    const delta = Math.round(Number(body?.delta ?? 0))
    const reason = String(body?.reason ?? 'manual adjustment').slice(0, 200)
    if (!userId) throw badRequest('user_id is required')
    if (!delta) throw badRequest('delta must be non-zero')

    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) throw notFound('User not found')

    const account = await prisma.loyaltyAccount.upsert({
      where: { user_id: userId },
      update: {},
      create: { user_id: userId }
    })
    const nextPoints = Math.max(0, account.points + delta)
    const applied = nextPoints - account.points
    if (applied === 0 && delta < 0) throw badRequest('Adjustment would drive points below zero')

    const [updated] = await prisma.$transaction([
      prisma.loyaltyAccount.update({ where: { id: account.id }, data: { points: nextPoints } }),
      prisma.loyaltyTransaction.create({ data: { account_id: account.id, delta: applied, reason } })
    ])

    await auditFromEvent(event, {
      action: 'admin.loyalty.adjust',
      entityType: 'loyalty_account',
      entityId: account.id,
      before: { points: account.points },
      after: { points: updated.points, delta: applied, reason },
      actorId: auth.userId
    })
    return { account: updated, applied }
  })
)

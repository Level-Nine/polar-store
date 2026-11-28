/**
 * POST /api/affiliate/apply — affiliate application (phase 02 §26, Admin 20 pipeline).
 * Creates a pending Affiliate row; admin approval (admin/affiliates) grants access.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)

  const existing = await prisma.affiliate.findUnique({ where: { user_id: auth.userId } })
  if (existing) throw conflict('You already have an affiliate account')

  const affiliate = await prisma.affiliate.create({
    data: {
      user_id: auth.userId,
      status: 'pending',
      account_type: body?.account_type ?? 'influencer',
      commission_rate: body?.commission_rate != null ? Number(body.commission_rate) : 0.05,
      payout_method: body?.payout_method ?? null,
      payout_details: body?.payout_details ? JSON.stringify(body.payout_details) : null
    }
  })
  await auditFromEvent(event, { action: 'affiliate.apply', entityType: 'affiliate', entityId: affiliate.id })
  return { affiliate, status: 'pending' }
})

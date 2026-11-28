import { requirePermission } from '../../../../utils/permissions'

/**
 * POST /api/admin/payments/:id/refund — initiate a refund (Admin 12).
 * Refunds above the `refund_approval_threshold` setting require the
 * `refunds.approve` permission (admins pass implicitly; granular staff do not —
 * phase 03 accept: "refund above threshold returns 401/403 without manager role").
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)

    const payment = await prisma.payment.findUnique({ where: { id }, include: { order: true } })
    if (!payment) throw notFound('Payment not found')
    if (payment.status === 'refunded') throw conflict('Payment already refunded')

    const thresholdRow = await prisma.platformSetting.findUnique({ where: { key: 'refund_approval_threshold' } })
    const threshold = Number(thresholdRow?.value ?? 10000)
    if (payment.amount > threshold) {
      await requirePermission({ userId: auth.userId, roles: auth.roles }, 'refunds.approve')
    }

    const updated = await prisma.payment.update({ where: { id }, data: { status: 'refunded' } })
    await prisma.order.update({ where: { id: payment.order_id }, data: { status: 'refunded', payment_status: 'refunded' } })
    await auditFromEvent(event, {
      action: 'admin.payment.refund',
      entityType: 'payment',
      entityId: id,
      before: { status: payment.status },
      after: { status: 'refunded', amount: payment.amount, note: body?.note ?? null }
    })
    return { payment: updated }
  })
)

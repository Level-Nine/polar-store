/**
 * GET/PUT /api/admin/notifications/templates — notification templates per
 * event with channel toggles (Admin 27).
 * GET returns all templates; PUT upserts `{ event, channel, subject, body, active }`.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    if (event.method === 'PUT') {
      const auth = requireUser(event)
      const body = await readBody(event)
      const eventName = String(body?.event ?? '').trim()
      if (!eventName) throw badRequest('event is required')
      const template = await prisma.notificationTemplate.upsert({
        where: { event: eventName },
        update: {
          channel: String(body?.channel ?? 'in_app'),
          subject: body?.subject ?? null,
          body: String(body?.body ?? ''),
          active: body?.active === undefined ? true : !!body.active
        },
        create: {
          event: eventName,
          channel: String(body?.channel ?? 'in_app'),
          subject: body?.subject ?? null,
          body: String(body?.body ?? ''),
          active: body?.active === undefined ? true : !!body.active
        }
      })
      await auditFromEvent(event, {
        action: 'admin.notification_template.upsert',
        entityType: 'notification_template',
        entityId: template.id,
        actorId: auth.userId
      })
      return { template }
    }

    const rows = await prisma.notificationTemplate.findMany({ orderBy: { event: 'asc' } })
    const defaults = ['order.placed', 'order.shipped', 'order.delivered', 'cart.abandoned', 'article.published', 'refund.processed', 'support.reply']
    return {
      templates: rows,
      default_events: defaults
    }
  })
)

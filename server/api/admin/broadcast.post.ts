import { notifyMany } from '../../utils/notifier'

/**
 * POST /api/admin/broadcast — send a broadcast notification (Admin 27).
 * Fans out one Notification per target user (all, or a role-scoped set).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const title = String(body?.title ?? '').trim()
    const message = body?.message ? String(body.message).slice(0, 1000) : null
    if (!title) throw badRequest('title is required')

    let userIds: string[] = []
    if (body?.role) {
      const role = await prisma.role.findUnique({
        where: { name: String(body.role) },
        include: { userRoles: { select: { user_id: true } } }
      })
      userIds = (role?.userRoles ?? []).map(ur => ur.user_id)
    } else {
      const users = await prisma.user.findMany({ where: { status: 'active' }, select: { id: true } })
      userIds = users.map(u => u.id)
    }

    const count = await notifyMany(userIds, {
      type: body?.type ?? 'broadcast',
      title,
      body: message,
      data: body?.data && typeof body.data === 'object' ? body.data : undefined,
      channel: (body?.channel as any) ?? 'in_app'
    })

    await auditFromEvent(event, { action: 'admin.broadcast', entityType: 'notification', after: { count, title } })
    return { ok: true, sent: count }
  })
)

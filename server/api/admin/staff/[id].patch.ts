import { parsePermissions } from '../../../utils/permissions'

/**
 * PATCH /api/admin/staff/:id — update staff permissions / activate (Admin 2).
 * Deactivating staff revokes their session by clearing refresh tokens.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const staff = await prisma.staffAccount.findUnique({ where: { id } })
    if (!staff) throw notFound('Staff account not found')

    const data: any = {}
    if (body?.department !== undefined) data.department = body.department
    if (body?.title !== undefined) data.title = body.title
    if (body?.permissions !== undefined) data.permissions = JSON.stringify(body.permissions)
    if (body?.active !== undefined) data.active = !!body.active

    const updated = await prisma.staffAccount.update({ where: { id }, data })

    // Deactivation revokes active refresh tokens (session kill).
    if (body?.active === false) {
      await prisma.refreshToken.updateMany({
        where: { user_id: staff.user_id, revoked_at: null },
        data: { revoked_at: new Date() }
      })
    }

    await auditFromEvent(event, {
      action: 'admin.staff.update',
      entityType: 'staff_account',
      entityId: id,
      before: { active: staff.active },
      after: { active: updated.active }
    })
    return { staff: { ...updated, permissions: parsePermissions(updated.permissions) } }
  })
)

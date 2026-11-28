import { hashPassword } from '../../../utils/security'
import { parsePermissions } from '../../../utils/permissions'

/**
 * POST /api/admin/staff — invite a staff account (Admin 2).
 * Creates (or reuses) the user by email, adds a StaffAccount with the supplied
 * permission strings, and grants the `admin` role only when `grant_admin` is set.
 * Deactivating later via PATCH revokes sessions (see staff/[id].patch.ts).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const auth = requireUser(event)
    const body = await readBody(event)
    const email = String(body?.email ?? '').trim().toLowerCase()
    const name = body?.name ? String(body.name).trim() : null
    if (!email || !email.includes('@')) throw badRequest('valid email is required')

    let user = await prisma.user.findUnique({ where: { email } })
    if (!user) {
      user = await prisma.user.create({
        data: { email, name, password_hash: await hashPassword(Math.random().toString(36).slice(2) + 'Aa1!') }
      })
      await ensureRoles()
      await grantRole(user.id, 'customer')
    }
    if (body?.grant_admin) await grantRole(user.id, 'admin')

    const existing = await prisma.staffAccount.findUnique({ where: { user_id: user.id } })
    if (existing) throw conflict('User already has a staff account')

    const permissions = Array.isArray(body?.permissions) ? body.permissions.filter((p: unknown) => typeof p === 'string') : []
    const staff = await prisma.staffAccount.create({
      data: {
        user_id: user.id,
        department: body?.department ?? null,
        title: body?.title ?? null,
        permissions: JSON.stringify(parsePermissions(JSON.stringify(permissions))),
        invited_by: auth.userId
      }
    })
    await auditFromEvent(event, {
      action: 'admin.staff.invite',
      entityType: 'staff_account',
      entityId: staff.id,
      after: { email, permissions }
    })
    return { staff: { ...staff, permissions } }
  })
)

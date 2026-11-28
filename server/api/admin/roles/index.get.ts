/**
 * GET /api/admin/roles — roles + permission templates (Admin 2).
 * `permission_modules` powers the custom role builder UI (module → view/create/
 * edit/delete permission strings checked by requirePermission()).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const roles = await prisma.role.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { userRoles: true } } }
    })

    const permission_modules = [
      'dashboard', 'products', 'categories', 'inventory', 'orders', 'quotes',
      'customers', 'coupons', 'returns', 'payments', 'shipping', 'reviews',
      'affiliates', 'content', 'notifications', 'settings', 'staff', 'audit'
    ]
    const permission_templates = permission_modules.flatMap(m => [
      `${m}.view`, `${m}.create`, `${m}.edit`, `${m}.delete`
    ])

    return {
      roles: roles.map(r => ({
        id: r.id,
        name: r.name,
        description: r.description,
        users: r._count.userRoles
      })),
      permission_modules,
      permission_templates
    }
  })
)

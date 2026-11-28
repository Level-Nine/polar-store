/**
 * POST /api/admin/loyalty/rewards — add a reward catalog item (Admin 17).
 * PATCH via /api/admin/loyalty/rewards/:id handled in [id].patch.ts.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const body = await readBody(event)
    const name = String(body?.name ?? '').trim()
    if (!name) throw badRequest('name is required')
    const item = await prisma.rewardCatalogItem.create({
      data: {
        name,
        description: body?.description ?? null,
        points_cost: Math.max(0, Math.round(Number(body?.points_cost ?? 0))),
        stock: Math.max(0, Math.round(Number(body?.stock ?? 0))),
        status: body?.status ?? 'active'
      }
    })
    await auditFromEvent(event, { action: 'admin.loyalty.reward.create', entityType: 'reward_catalog_item', entityId: item.id })
    return { reward: item }
  })
)

/**
 * GET /api/admin/orders/:id — admin order detail (Admin 8).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const order = await getOrderForUser(id, null, true)
    const full = await prisma.order.findUnique({
      where: { id },
      include: {
        items: true,
        payments: true,
        returns: true,
        user: { select: { id: true, email: true, name: true } },
        store: { select: { id: true, name: true, slug: true } },
        statusEvents: { orderBy: { created_at: 'asc' } }
      }
    })
    return {
      order: {
        ...serializeOrder(full),
        customer: full!.user,
        store: full!.store,
        payments: full!.payments
      }
    }
  })
)

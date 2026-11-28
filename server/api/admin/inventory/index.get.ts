/**
 * GET /api/admin/inventory — stock overview for the inventory page (Admin 6).
 * Returns low-stock products (with variant detail) plus the recent adjustment
 * ledger (Inventory rows).
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const query = getQuery(event)
    const threshold = Math.max(0, Number(query.threshold) || 5)

    const [lowStock, ledger] = await Promise.all([
      prisma.product.findMany({
        where: { status: 'active', stock: { lte: threshold } },
        orderBy: { stock: 'asc' },
        take: 100,
        include: { variants: { select: { id: true, sku: true, title: true, stock: true } } }
      }),
      prisma.inventory.findMany({
        orderBy: { created_at: 'desc' },
        take: 50,
        include: { product: { select: { id: true, title: true } } }
      })
    ])

    return {
      threshold,
      low_stock: lowStock.map(p => ({
        id: p.id,
        title: p.title,
        sku: p.variants[0]?.sku ?? null,
        stock: p.stock,
        threshold,
        variants: p.variants
      })),
      ledger
    }
  })
)

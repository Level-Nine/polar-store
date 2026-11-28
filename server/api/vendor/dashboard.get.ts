import { vendorStoreId } from '../../utils/catalog'

/**
 * GET /api/vendor/dashboard — vendor aggregates (Vendor 3).
 * Sales/orders/pending shipments/stock alerts scoped to the caller's store.
 */
export default defineEventHandler(async event =>
  requireRole('vendor')(event, async () => {
    const auth = requireUser(event)
    const storeId = await vendorStoreId(auth.userId)
    if (!storeId) throw notFound('No store found')

    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const [revenueAgg, orderCount, pendingShipments, lowStock, topProducts] = await Promise.all([
      prisma.orderItem.aggregate({
        _sum: { total: true },
        where: { store_id: storeId, order: { placed_at: { gte: since }, status: { notIn: ['cancelled', 'refunded'] } } }
      }),
      prisma.order.count({ where: { store_id: storeId, placed_at: { gte: since } } }),
      prisma.order.count({ where: { store_id: storeId, status: { in: ['pending', 'confirmed', 'processing'] } } }),
      prisma.product.count({ where: { store_id: storeId, status: 'active', stock: { lte: 5 } } }),
      prisma.orderItem.groupBy({
        by: ['title'],
        _sum: { quantity: true },
        where: { store_id: storeId, order: { placed_at: { gte: since } } },
        orderBy: { _sum: { quantity: 'desc' } },
        take: 5
      })
    ])

    return {
      metrics: {
        revenue_30d: revenueAgg._sum.total ?? 0,
        orders_30d: orderCount,
        pending_shipments: pendingShipments,
        low_stock_alerts: lowStock
      },
      top_products: topProducts.map(t => ({ title: t.title, quantity: t._sum.quantity ?? 0 }))
    }
  })
)

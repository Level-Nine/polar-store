/**
 * PATCH /api/admin/reviews/:id/moderate — approve/reject/feature a review (Admin 19).
 * Recomputes the product's aggregate rating from approved reviews only.
 */
export default defineEventHandler(async event =>
  requireRole('admin')(event, async () => {
    const { id } = event.context.params as { id: string }
    const body = await readBody(event)
    const action = String(body?.action ?? '')
    if (!['approve', 'reject', 'feature', 'unfeature'].includes(action)) {
      throw badRequest('action must be approve|reject|feature|unfeature')
    }

    const review = await prisma.productReview.findUnique({ where: { id } })
    if (!review) throw notFound('Review not found')

    let updated = review
    if (action === 'approve') updated = await prisma.productReview.update({ where: { id }, data: { status: 'approved' } })
    else if (action === 'reject') updated = await prisma.productReview.update({ where: { id }, data: { status: 'rejected' } })
    else if (action === 'feature') updated = await prisma.productReview.update({ where: { id }, data: { status: 'approved' } })

    // Recompute product rating from approved reviews.
    const agg = await prisma.productReview.aggregate({
      where: { product_id: review.product_id, status: 'approved' },
      _avg: { rating: true },
      _count: true
    })
    await prisma.product.update({
      where: { id: review.product_id },
      data: { rating_avg: Math.round((agg._avg.rating ?? 0) * 10) / 10, rating_count: agg._count }
    })

    await auditFromEvent(event, {
      action: `admin.review.${action}`,
      entityType: 'product_review',
      entityId: id,
      before: { status: review.status },
      after: { status: updated.status }
    })
    return { review: serializeReview(updated) }
  })
)

/** GET /api/profile/addresses — the caller's address book (Client 2.3). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const rows = await prisma.address.findMany({
    where: { user_id: auth.userId },
    orderBy: [{ is_default_shipping: 'desc' }, { created_at: 'asc' }]
  })
  return { items: rows.map(serializeAddressRow) }
})
/**
 * POST /api/vendor/register — vendor application with store signup (Vendor 1).
 * Creates a pending Store owned by the caller and grants the `vendor` role.
 * Until an admin approves (store.status → active) the vendor is limited.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const name = String(body?.store_name ?? body?.name ?? '').trim()
  if (!name) throw badRequest('store_name is required')

  const existing = await prisma.store.findFirst({ where: { owner_id: auth.userId } })
  if (existing) throw conflict('You already have a store')

  let slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'store'
  const slugTaken = await prisma.store.findUnique({ where: { slug } })
  if (slugTaken) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`

  const store = await prisma.store.create({
    data: {
      name,
      slug,
      owner_id: auth.userId,
      status: 'pending',
      description: body?.description ?? null,
      contact_email: body?.contact_email ?? auth.email
    }
  })
  await grantRole(auth.userId, 'vendor')
  await auditFromEvent(event, { action: 'vendor.apply', entityType: 'store', entityId: store.id, after: { name } })
  return { store, status: 'pending' }
})

/** PATCH /api/profile/addresses/:id — update an address (Client 2.3). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id') ?? ''
  const body = await readBody(event)
  const row = await updateAddress(auth.userId, id, body)
  return { address: serializeAddressRow(row) }
})
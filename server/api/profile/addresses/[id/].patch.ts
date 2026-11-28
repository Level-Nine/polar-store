/**
 * PATCH /api/profile/addresses/:id — update an address (Client 2.3). Enforces ownership,
 * repromotes a default flag if needed, and responds with the updated row.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const { id } = event.context.params as { id: string }
  const body = await readBody(event)
  const row = await updateAddress(auth.userId, id, body)
  return { address: serializeAddressRow(row) }
})
/**
 * DELETE /api/profile/addresses/:id — delete an address (Client 2.3). Enforces ownership,
 * repromotes a default flag if needed, and responds with success.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const { id } = event.context.params as { id: string }
  const result = await deleteAddress(auth.userId, id)
  return result
})
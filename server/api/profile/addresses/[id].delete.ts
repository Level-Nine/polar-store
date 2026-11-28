/** DELETE /api/profile/addresses/:id — remove an address (Client 2.3). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id') ?? ''
  return await deleteAddress(auth.userId, id)
})
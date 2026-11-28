/** POST /api/profile/addresses — create an address (Client 2.3). */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)
  const row = await createAddress(auth.userId, body)
  return { address: serializeAddressRow(row) }
})
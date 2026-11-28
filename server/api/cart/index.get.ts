/** GET /api/cart — caller's cart (user-keyed or guest-cookie keyed). */
export default defineEventHandler(async event => getCartPayload(event))

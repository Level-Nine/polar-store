/**
 * POST /api/chat/message — routes intents (cart, products, articles, support,
 * order status) to their handlers; persists the thread as ChatMessage rows.
 * Authenticated "add 2 <product> to cart" mutates the cart; anonymous callers
 * get a session-id based reply (task 1.2).
 */
export default defineEventHandler(async event => {
  const auth = getAuth(event)
  const body = await readBody(event)
  const message = String(body?.message ?? '')

  let sessionId = getCookie(event, CHAT_COOKIE) ?? (String(body?.session_id ?? '') || null)
  if (!sessionId) {
    sessionId = auth ? `u_${auth.userId}` : `c_${Math.random().toString(36).slice(2, 12)}`
  }
  setCookie(event, CHAT_COOKIE, sessionId, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })

  const reply = await routeMessage(
    message,
    { sessionId, userId: auth?.userId ?? null, userName: null },
    event
  )

  await prisma.chatMessage.createMany({
    data: [
      { session_id: sessionId, user_id: auth?.userId ?? null, role: 'user', content: message.slice(0, 4000) },
      { session_id: sessionId, user_id: auth?.userId ?? null, role: 'assistant', content: reply.reply }
    ]
  })

  return {
    session_id: sessionId,
    intent: reply.intent,
    reply: reply.reply,
    data: reply.data ?? {}
  }
})

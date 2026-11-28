/** GET /api/chat — chat history for the current session. */
export default defineEventHandler(async event => {
  const auth = getAuth(event)
  let sessionId = getCookie(event, CHAT_COOKIE) ?? (String(getQuery(event).session ?? '') || null)
  if (!sessionId) {
    sessionId = auth ? `u_${auth.userId}` : `c_${Math.random().toString(36).slice(2, 12)}`
    setCookie(event, CHAT_COOKIE, sessionId, { path: '/', maxAge: 60 * 60 * 24 * 30, sameSite: 'lax' })
  }
  const rows = await prisma.chatMessage.findMany({
    where: { session_id: sessionId },
    orderBy: { created_at: 'asc' },
    take: 100
  })
  return {
    session_id: sessionId,
    messages: rows.map(m => ({
      id: m.id,
      role: m.role,
      content: m.content,
      created_at: m.created_at
    }))
  }
})

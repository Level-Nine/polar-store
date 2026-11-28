/** POST /api/notifications/read-all */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const res = await prisma.notification.updateMany({
    where: { user_id: auth.userId, read_at: null },
    data: { read_at: new Date() }
  })
  return { ok: true, updated: res.count }
})

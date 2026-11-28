/** POST /api/notifications/:id/read */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const id = getRouterParam(event, 'id')!
  const n = await markNotificationRead(id, auth.userId)
  if (!n) throw notFound('Notification not found')
  return { notification: serializeNotification(n) }
})

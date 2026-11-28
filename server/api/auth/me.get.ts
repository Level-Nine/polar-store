export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    include: { userRoles: { include: { role: true } } }
  })
  if (!user) throw unauthorized('Account no longer exists')
  return { user: serializeUser(user) }
})

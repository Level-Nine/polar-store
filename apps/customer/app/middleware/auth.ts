/** Route guard: requires a session, otherwise redirects to /login?next=… */
export default defineNuxtRouteMiddleware(async to => {
  const { user, ensureLoaded } = useAuth()
  await ensureLoaded()
  if (!user.value) {
    return navigateTo(`/login?next=${encodeURIComponent(to.fullPath)}`)
  }
})

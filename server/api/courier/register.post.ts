/**
 * POST /api/courier/register — courier/company application (Courier 1).
 * Creates a pending CourierProfile and grants the `courier` role. Until an
 * admin approves (status → approved) the courier cannot receive assignments.
 */
export default defineEventHandler(async event => {
  const auth = requireUser(event)
  const body = await readBody(event)

  const existing = await prisma.courierProfile.findUnique({ where: { user_id: auth.userId } })
  if (existing) throw conflict('You already have a courier profile')

  const profile = await prisma.courierProfile.create({
    data: {
      user_id: auth.userId,
      company: body?.company ?? null,
      vehicle_type: body?.vehicle_type ?? 'bike',
      license_plate: body?.license_plate ?? null,
      service_areas: body?.service_areas ? JSON.stringify(body.service_areas) : '[]',
      status: 'pending'
    }
  })
  await grantRole(auth.userId, 'courier')
  await auditFromEvent(event, { action: 'courier.apply', entityType: 'courier_profile', entityId: profile.id })
  return { profile: { ...profile, service_areas: JSON.parse(profile.service_areas) }, status: 'pending' }
})

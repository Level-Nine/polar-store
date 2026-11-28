/**
 * Shared address book logic (Client 2.3) — create/update/delete with
 * default-flag uniqueness enforced per user.
 */
import type { H3Event } from 'h3'
import { prisma } from './db'
import { badRequest, notFound } from './errors'

const DEFAULTS = {
  label: 'Home',
  country: 'US',
  is_default_shipping: false,
  is_default_billing: false
} as const

export interface AddressInput {
  label?: string
  full_name?: string | null
  line1?: string
  line2?: string | null
  city?: string
  region?: string | null
  postal_code?: string | null
  country?: string
  phone?: string | null
  is_default_shipping?: boolean
  is_default_billing?: boolean
}

export function parseAddressInput(body: any, { partial = false } = {}): AddressInput {
  const out: AddressInput = {}
  const str = (v: unknown, max: number, required: boolean, field: string): string | null | undefined => {
    if (v === undefined) {
      if (required && !partial) throw badRequest(`${field} is required`)
      return undefined
    }
    if (v === null) {
      if (required) throw badRequest(`${field} is required`)
      return null
    }
    const s = String(v).trim().slice(0, max)
    if (required && !s) throw badRequest(`${field} is required`)
    return s || null
  }

  const label = str(body?.label, 40, !partial, 'label')
  if (label !== undefined) out.label = label || DEFAULTS.label
  const full_name = str(body?.full_name, 120, false, 'full_name')
  if (full_name !== undefined) out.full_name = full_name
  const line1 = str(body?.line1, 200, !partial, 'line1')
  if (line1 !== undefined) out.line1 = line1
  const line2 = str(body?.line2, 200, false, 'line2')
  if (line2 !== undefined) out.line2 = line2
  const city = str(body?.city, 100, !partial, 'city')
  if (city !== undefined) out.city = city
  const region = str(body?.region, 100, false, 'region')
  if (region !== undefined) out.region = region
  const postal = str(body?.postal_code, 20, false, 'postal_code')
  if (postal !== undefined) out.postal_code = postal
  const country = str(body?.country, 2, false, 'country')
  if (country !== undefined) out.country = (country || DEFAULTS.country).toUpperCase()
  const phone = str(body?.phone, 40, false, 'phone')
  if (phone !== undefined) out.phone = phone
  if (body?.is_default_shipping !== undefined) out.is_default_shipping = !!body.is_default_shipping
  if (body?.is_default_billing !== undefined) out.is_default_billing = !!body.is_default_billing
  if (out.line1 === null) delete out.line1
  if (out.city === null) delete out.city
  return out
}

/** Enforce "only one default of each kind per user" around a write. */
async function applyDefaults(userId: string, input: AddressInput, keepId?: string) {
  if (input.is_default_shipping) {
    await prisma.address.updateMany({
      where: { user_id: userId, ...(keepId ? { id: { not: keepId } } : {}) },
      data: { is_default_shipping: false }
    })
  }
  if (input.is_default_billing) {
    await prisma.address.updateMany({
      where: { user_id: userId, ...(keepId ? { id: { not: keepId } } : {}) },
      data: { is_default_billing: false }
    })
  }
}

export async function createAddress(userId: string, body: any) {
  const input = parseAddressInput(body)
  if (input.line1 === undefined || input.city === undefined) throw badRequest('line1 and city are required')
  // First address is automatically the default shipping one.
  const count = await prisma.address.count({ where: { user_id: userId } })
  if (count === 0) {
    input.is_default_shipping = true
    input.is_default_billing = input.is_default_billing ?? true
  }
  await applyDefaults(userId, input)
  return prisma.address.create({ data: { ...input, user_id: userId } as any })
}

export async function updateAddress(userId: string, id: string, body: any) {
  const existing = await prisma.address.findUnique({ where: { id } })
  if (!existing || existing.user_id !== userId) throw notFound('Address not found')
  const input = parseAddressInput(body, { partial: true })
  await applyDefaults(userId, input, id)
  return prisma.address.update({ where: { id }, data: input as any })
}

export async function deleteAddress(userId: string, id: string) {
  const existing = await prisma.address.findUnique({ where: { id } })
  if (!existing || existing.user_id !== userId) throw notFound('Address not found')
  await prisma.address.delete({ where: { id } })
  // Keep a default present: promote the oldest survivor when needed.
  if (existing.is_default_shipping) {
    const next = await prisma.address.findFirst({
      where: { user_id: userId },
      orderBy: { created_at: 'asc' }
    })
    if (next) await prisma.address.update({ where: { id: next.id }, data: { is_default_shipping: true } })
  }
  return { ok: true }
}

export function serializeAddressRow(a: any) {
  return {
    id: a.id,
    label: a.label,
    full_name: a.full_name,
    line1: a.line1,
    line2: a.line2,
    city: a.city,
    region: a.region,
    postal_code: a.postal_code,
    country: a.country,
    phone: a.phone,
    is_default_shipping: a.is_default_shipping,
    is_default_billing: a.is_default_billing
  }
}
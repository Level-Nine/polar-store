/**
 * tests/client_profile.test.ts — phase 02 task 2.3 (Client 2):
 * profile round-trip, preferences, address book CRUD with default-flag
 * uniqueness.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { client, type TestClient } from './helpers'

const api = (globalThis as any).testApi as { client: typeof client }

describe('client profile (task 2.3 / Client 2)', () => {
  let c: TestClient
  let email: string

  beforeAll(async () => {
    c = api.client()
    ;({ email } = await c.registerUser('profile23'))
  })

  it('rejects anonymous access (401)', async () => {
    const anon = api.client()
    expect((await anon.get('/api/profile')).status).toBe(401)
    expect((await anon.put('/api/profile', { name: 'x' })).status).toBe(401)
  })

  it('round-trips profile fields and preferences', async () => {
    const put = await c.put('/api/profile', {
      name: 'Pat Profile',
      phone: '+1 555 0100',
      locale: 'en',
      currency: 'EUR',
      timezone: 'Europe/Berlin',
      preferences: { marketing_email: false, sms: true }
    })
    expect(put.status).toBe(200)
    expect(put.data.user.name).toBe('Pat Profile')
    expect(put.data.user.currency).toBe('EUR')
    expect(put.data.user.timezone).toBe('Europe/Berlin')

    const get = await c.get('/api/profile')
    expect(get.status).toBe(200)
    expect(get.data.user.email).toBe(email)
    expect(get.data.user.phone).toBe('+1 555 0100')
    expect(get.data.preferences.marketing_email).toBe(false)
    expect(get.data.preferences.sms).toBe(true)
    // Untouched keys keep their defaults.
    expect(get.data.preferences.order_updates).toBe(true)
  })

  it('rejects invalid preference/locale values', async () => {
    // Unknown currency is an explicit validation error, not silently dropped.
    const res = await c.put('/api/profile', { currency: 'XYZ' })
    expect(res.status).toBe(400)
    const get = await c.get('/api/profile')
    expect(get.data.user.currency).toBe('EUR') // unchanged
    const empty = await c.put('/api/profile', {})
    expect(empty.status).toBe(400)
  })

  it('creates addresses; the first becomes default automatically', async () => {
    const first = await c.post('/api/profile/addresses', {
      label: 'Home',
      line1: '1 Apple Street',
      city: 'Springfield',
      region: 'IL',
      postal_code: '62704',
      country: 'us'
    })
    expect(first.status).toBe(200)
    expect(first.data.address.is_default_shipping).toBe(true)
    expect(first.data.address.country).toBe('US') // normalized

    const second = await c.post('/api/profile/addresses', {
      label: 'Work',
      line2: 'Suite 200',
      line1: '2 Orange Avenue',
      city: 'Shelbyville',
      country: 'US'
    })
    expect(second.status).toBe(200)
    expect(second.data.address.is_default_shipping).toBe(false)

    const list = await c.get('/api/profile/addresses')
    expect(list.data.items.length).toBe(2)
  })

  it('moving the default shipping flag keeps uniqueness', async () => {
    const list = await c.get('/api/profile/addresses')
    const [home, work] = list.data.items
    const res = await c.patch(`/api/profile/addresses/${work.id}`, { is_default_shipping: true })
    expect(res.status).toBe(200)

    const after = await c.get('/api/profile/addresses')
    const defaults = after.data.items.filter((a: any) => a.is_default_shipping)
    expect(defaults.length).toBe(1)
    expect(defaults[0].id).toBe(work.id)
    // The previous default (home) was cleared server-side.
    expect(after.data.items.find((a: any) => a.id === home.id).is_default_shipping).toBe(false)
  })

  it('validates required fields on create', async () => {
    const res = await c.post('/api/profile/addresses', { city: 'Nowhere' })
    expect(res.status).toBe(400)
  })

  it('updates and deletes an address; ownership is enforced', async () => {
    const list = await c.get('/api/profile/addresses')
    const target = list.data.items[1]
    const upd = await c.patch(`/api/profile/addresses/${target.id}`, { line1: '3 Cherry Lane' })
    expect(upd.status).toBe(200)
    expect(upd.data.address.line1).toBe('3 Cherry Lane')

    const del = await c.delete(`/api/profile/addresses/${target.id}`)
    expect(del.status).toBe(200)
    const after = await c.get('/api/profile/addresses')
    expect(after.data.items.length).toBe(1)
    // A default still exists after deletion.
    expect(after.data.items.some((a: any) => a.is_default_shipping)).toBe(true)

    // Another user cannot touch the remaining address.
    const other = api.client()
    await other.registerUser('thief')
    const forbidden = await other.delete(`/api/profile/addresses/${after.data.items[0].id}`)
    expect(forbidden.status).toBe(404)
  })
})

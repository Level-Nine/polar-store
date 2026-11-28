/**
 * tests/client_auth.test.ts — phase 02 task 2.2 (Client 1):
 * forgot/reset password, email verification, change password, active
 * sessions, login history, delete account, social-login stubs.
 */
import { describe, it, expect, beforeAll } from 'vitest'
import { client, type TestClient } from './helpers'

const api = (globalThis as any).testApi as { client: typeof client }

describe('client auth & account (task 2.2 / Client 1)', () => {
  let c: TestClient
  let email: string
  let password: string

  beforeAll(async () => {
    c = api.client()
    ;({ email, password } = await c.registerUser('auth22'))
  })

  it('forgot-password answers generically and issues a usable token (1.3)', async () => {
    const anon = api.client()
    const res = await anon.post('/api/auth/forgot-password', { email })
    expect(res.status).toBe(200)
    expect(res.data.ok).toBe(true)
    expect(res.data.dev_token).toBeTruthy()

    // Unknown emails must not be enumerable — same 200, no token.
    const ghost = await anon.post('/api/auth/forgot-password', { email: 'nobody@nowhere.invalid' })
    expect(ghost.status).toBe(200)
    expect(ghost.data.dev_token).toBeUndefined()
  })

  it('reset-password changes the password and old/new logins behave (1.3)', async () => {
    const anon = api.client()
    const { dev_token } = (await anon.post('/api/auth/forgot-password', { email })).data
    expect(dev_token).toBeTruthy()

    const reset = await anon.post('/api/auth/reset-password', { token: dev_token, password: 'NewPass123!' })
    expect(reset.status).toBe(200)

    // Token is single-use — replay must fail.
    const replay = await anon.post('/api/auth/reset-password', { token: dev_token, password: 'Another123!' })
    expect(replay.status).toBe(400)

    // Old password no longer works, new one does.
    const oldLogin = await anon.login(email, password)
    expect(oldLogin.status).toBe(401)
    const newLogin = await anon.login(email, 'NewPass123!')
    expect(newLogin.status).toBe(200)
    password = 'NewPass123!'
  })

  it('change-password verifies the current password and keeps the session (2.5)', async () => {
    // The reset-password test revoked every session — sign in fresh so this
    // client has a live session to change the password on.
    await c.login(email, password)
    const wrong = await c.post('/api/auth/change-password', {
      current_password: 'not-the-password',
      new_password: 'Whatever123!'
    })
    expect(wrong.status).toBe(400)

    const ok = await c.post('/api/auth/change-password', {
      current_password: password,
      new_password: 'Changed1234!'
    })
    expect(ok.status).toBe(200)

    // Same session survives the change...
    const me = await c.get('/api/auth/me')
    expect(me.status).toBe(200)
    // ...and the new password works.
    const fresh = api.client()
    expect((await fresh.login(email, 'Changed1234!')).status).toBe(200)
    password = 'Changed1234!'
  })

  it('lists active sessions and revokes one (1.7)', async () => {
    // The reset-password test revoked every earlier session — sign in fresh
    // so this client has a live, current session to assert on.
    await c.login(email, password)
    const other = api.client()
    await other.login(email, password)

    const sessions = await c.get('/api/auth/sessions')
    expect(sessions.status).toBe(200)
    expect(sessions.data.items.length).toBeGreaterThanOrEqual(2)
    expect(sessions.data.items.some((s: any) => s.current)).toBe(true)

    const target = sessions.data.items.find((s: any) => !s.current)
    const revoke = await c.delete(`/api/auth/sessions/${target.id}`)
    expect(revoke.status).toBe(200)

    // The revoked device is now signed out.
    const me = await other.get('/api/auth/me')
    expect(me.status).toBe(401)
  })

  it('records login history (1.8)', async () => {
    const fresh = api.client()
    await fresh.login(email, password)
    const history = await fresh.get('/api/auth/login-history')
    expect(history.status).toBe(200)
    expect(history.data.items.length).toBeGreaterThan(0)
    expect(history.data.items[0].email).toBe(email)
  })

  it('verifies email end-to-end (1.x)', async () => {
    const fresh = api.client()
    await fresh.login(email, password)
    const request = await fresh.post('/api/auth/verify-email')
    expect(request.status).toBe(200)
    expect(request.data.dev_token).toBeTruthy()

    const confirm = await fresh.post('/api/auth/verify-email/confirm', { token: request.data.dev_token })
    expect(confirm.status).toBe(200)

    const me = await fresh.get('/api/auth/me')
    expect(me.data.user.email_verified_at).toBeTruthy()
  })

  it('social login stub answers 501 for known providers, 404 otherwise (1.2)', async () => {
    const anon = api.client()
    const google = await anon.get('/api/auth/social/google')
    expect(google.status).toBe(501)
    const bogus = await anon.get('/api/auth/social/myspace')
    expect(bogus.status).toBe(404)
  })

  it('deletes the account with password confirmation (1.6)', async () => {
    const doomed = api.client()
    const creds = await doomed.registerUser('doomed')
    const noPw = await doomed.post('/api/auth/delete-account', {})
    expect(noPw.status).toBe(400)

    const ok = await doomed.post('/api/auth/delete-account', { password: creds.password })
    expect(ok.status).toBe(200)

    // Session cleared and credentials dead.
    const me = await doomed.get('/api/auth/me')
    expect(me.status).toBe(401)
    const relogin = api.client()
    expect((await relogin.login(creds.email, creds.password)).status).toBe(401)
  })
})

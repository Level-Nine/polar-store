import { client, type TestClient } from './helpers'
import { totpCode } from '../server/utils/admin-security'

const api = (globalThis as any).testApi as { client: typeof client }

export async function createRoleAccount(roleName: string, prefix = roleName) {
  const { PrismaClient } = await import('@prisma/client')
  const prisma = new PrismaClient()
  const account = api.client()
  try {
    const { user, password } = await account.registerUser(prefix)
    const role = await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, description: `${roleName} test role` }
    })
    await prisma.userRole.upsert({
      where: { user_id_role_id: { user_id: user.id, role_id: role.id } },
      update: {},
      create: { user_id: user.id, role_id: role.id }
    })
    return { client: account, user, password }
  } finally {
    await prisma.$disconnect()
  }
}

export async function createSuperAdmin(): Promise<{ client: TestClient; user: any; password: string }> {
  const account = await createRoleAccount('super_admin')
  const setup = await account.client.post('/api/auth/admin/login', {
    email: account.user.email,
    password: account.password
  })
  if (!setup.ok || !setup.data.requires_2fa_setup || !setup.data.secret) {
    throw new Error(`super-admin 2FA enrollment failed: ${setup.status} ${JSON.stringify(setup.data)}`)
  }
  const login = await account.client.post('/api/auth/admin/login', {
    email: account.user.email,
    password: account.password,
    code: totpCode(setup.data.secret)
  })
  if (!login.ok || !login.data.user) {
    throw new Error(`super-admin 2FA login failed: ${login.status} ${JSON.stringify(login.data)}`)
  }
  return account
}

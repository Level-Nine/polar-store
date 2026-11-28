const { PrismaClient } = require('@prisma/client')
const p = new PrismaClient()
;(async () => {
  const tables = await p.$queryRawUnsafe(
    "select name from sqlite_master where type='table' order by name"
  )
  console.log('TABLES:', tables.map(t => t.name).join(', '))
  try {
    const users = await p.$queryRawUnsafe('select id,email,name,status from User')
    console.log('USERS:', JSON.stringify(users))
  } catch (e) {
    console.log('users err', e.message)
  }
  try {
    const roles = await p.$queryRawUnsafe('select * from Role')
    console.log('ROLES:', JSON.stringify(roles))
  } catch (e) {
    console.log('roles err', e.message)
  }
  try {
    const cols = await p.$queryRawUnsafe('PRAGMA table_info(User)')
    console.log('USER COLS:', JSON.stringify(cols.map(c => c.name)))
  } catch (e) {
    console.log('cols err', e.message)
  }
  try {
    const m = await p.$queryRawUnsafe('select name, finished_at from _prisma_migrations')
    console.log('MIGRATIONS:', JSON.stringify(m))
  } catch (e) {
    console.log('migrations err', e.message)
  }
  for (const t of ['Store', 'CourierProfile', 'Affiliate', 'StaffAccount', 'Product']) {
    try {
      const rows = await p.$queryRawUnsafe(`select count(*) as c from "${t}"`)
      console.log(t, 'count', rows[0].c)
    } catch (e) {
      console.log(t, 'err', e.message)
    }
  }
})()
  .catch(e => console.error('ERR', e.message))
  .finally(() => p.$disconnect())

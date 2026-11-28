import { createAuthGuard } from '../../../../packages/shared/src/authGuard'

// The admin portal is shared by store admins and platform super-admins
// (same rule the API uses in /api/auth/admin/login).
export default createAuthGuard('admin', 'super_admin')

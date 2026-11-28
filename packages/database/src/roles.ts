/**
 * The six RBAC roles — single source of truth shared by the API server
 * (server/utils/security.ts → ensureRoles) and the seed scripts.
 * Bootstrap data: safe to upsert in any environment, at any time.
 */
export const DEFAULT_ROLES = [
  { name: 'customer', description: 'Storefront customer' },
  { name: 'vendor', description: 'Store owner (shop portal)' },
  { name: 'courier', description: 'Delivery courier' },
  { name: 'affiliate', description: 'Affiliate marketer' },
  { name: 'admin', description: 'Store administrator' },
  { name: 'super_admin', description: 'Platform super administrator' }
] as const

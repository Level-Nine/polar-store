/**
 * GET /api — the live index of every registered route group (tasks 1.1 + 1.7).
 */
export default defineEventHandler(() => ({
  project: 'store_front',
  description: 'Multi-vendor e-commerce marketplace — JSON API index',
  groups: [
    {
      name: 'auth',
      base: '/api/auth',
      routes: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'POST /api/auth/logout',
        'GET /api/auth/me',
        'POST /api/auth/forgot-password',
        'POST /api/auth/reset-password',
        'POST /api/auth/change-password',
        'GET /api/auth/sessions',
        'DELETE /api/auth/sessions/:id',
        'POST /api/auth/verify-email',
        'POST /api/auth/verify-email/confirm',
        'POST /api/auth/delete-account',
        'GET /api/auth/login-history',
        'GET /api/auth/social/:provider (stub, 501)'
      ]
    },
    {
      name: 'catalog',
      base: '/api',
      routes: [
        'GET /api/departments',
        'GET /api/categories',
        'GET /api/brands',
        'GET /api/stores',
        'GET /api/products',
        'GET /api/products/:slug',
        'GET /api/search/suggest'
      ]
    },
    {
      name: 'cart',
      base: '/api/cart',
      routes: [
        'GET /api/cart',
        'POST /api/cart/items',
        'PATCH /api/cart/items/:id',
        'DELETE /api/cart/items/:id',
        'POST /api/cart/coupon'
      ]
    },
    {
      name: 'profile',
      base: '/api/profile',
      routes: [
        'GET /api/profile',
        'PUT /api/profile',
        'GET /api/profile/addresses',
        'POST /api/profile/addresses',
        'PATCH /api/profile/addresses/:id',
        'DELETE /api/profile/addresses/:id'
      ]
    },
    {
      name: 'checkout',
      base: '/api/checkout',
      routes: ['POST /api/checkout/validate']
    },
    { name: 'delivery', base: '/api', routes: ['GET /api/slots'] },
    {
      name: 'orders',
      base: '/api/orders',
      routes: ['GET /api/orders', 'GET /api/orders/:id', 'POST /api/orders/:id/cancel']
    },
    {
      name: 'wishlists',
      base: '/api/wishlist',
      routes: ['GET /api/wishlist', 'POST /api/wishlist', 'DELETE /api/wishlist/:productId']
    },
    {
      name: 'reviews',
      base: '/api/products/:slug/reviews',
      routes: ['GET /api/products/:slug/reviews', 'POST /api/products/:slug/reviews']
    },
    {
      name: 'content',
      base: '/api',
      routes: ['GET /api/articles', 'GET /api/articles/:slug', 'GET /api/faq']
    },
    {
      name: 'notifications',
      base: '/api/notifications',
      routes: ['GET /api/notifications', 'POST /api/notifications/:id/read', 'POST /api/notifications/read-all']
    },
    {
      name: 'support',
      base: '/api/support',
      routes: [
        'GET /api/support/tickets',
        'POST /api/support/tickets',
        'GET /api/support/tickets/:id',
        'POST /api/support/tickets/:id/messages'
      ]
    },
    { name: 'chat', base: '/api/chat', routes: ['GET /api/chat', 'POST /api/chat/message'] },
    { name: 'admin', base: '/api/admin', routes: ['GET /api/admin/ping (requireRole admin)'] }
  ]
}))

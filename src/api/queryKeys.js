export const queryKeys = {
  auth: {
    me: ['auth', 'me'],
  },
  products: {
    all: ['products'],
    list: (filters) => ['products', 'list', filters],
    detail: (id) => ['products', 'detail', id],
  },
  categories: {
    all: ['categories'],
    detail: (id) => ['categories', 'detail', id],
  },
  heroSlides: {
    all: ['heroSlides'],
    active: ['heroSlides', 'active'],
  },
  vendors: {
    all: ['vendors'],
    list: (filters) => ['vendors', 'list', filters],
    detail: (id) => ['vendors', 'detail', id],
  },
  customers: {
    all: ['customers'],
    detail: (id) => ['customers', 'detail', id],
  },
  orders: {
    all: ['orders'],
    list: (filters) => ['orders', 'list', filters],
    detail: (id) => ['orders', 'detail', id],
    suborders: (filters) => ['orders', 'suborders', filters],
    suborderDetail: (id) => ['orders', 'suborder', id],
  },
  returns: {
    all: ['returns'],
    list: (filters) => ['returns', 'list', filters],
    detail: (id) => ['returns', 'detail', id],
    byOrder: (orderId) => ['returns', 'order', orderId],
  },
  disputes: {
    all: ['disputes'],
    list: (filters) => ['disputes', 'list', filters],
    detail: (id) => ['disputes', 'detail', id],
  },
  wallets: {
    vendor: (vendorId) => ['wallets', 'vendor', vendorId],
    transactions: (filters) => ['wallets', 'transactions', filters],
    all: ['wallets', 'all'],
  },
  withdrawals: {
    all: ['withdrawals'],
    list: (filters) => ['withdrawals', 'list', filters],
  },
  reviews: {
    all: ['reviews'],
    byProduct: (productId) => ['reviews', 'product', productId],
    byVendor: (vendorId) => ['reviews', 'vendor', vendorId],
    byCustomer: (customerId) => ['reviews', 'customer', customerId],
  },
  reports: {
    all: ['reports'],
    list: (filters) => ['reports', 'list', filters],
  },
  notifications: {
    all: (userId) => ['notifications', userId],
  },
  stockAlerts: {
    byCustomer: (customerId) => ['stockAlerts', customerId],
  },
  admins: {
    all: ['admins'],
  },
  coupons: {
    all: ['coupons'],
  },
  auditLogs: {
    all: ['auditLogs'],
  },
  settings: {
    all: ['settings'],
  },
  analytics: {
    dashboard: (scope, filters) => ['analytics', scope, filters],
  },
};

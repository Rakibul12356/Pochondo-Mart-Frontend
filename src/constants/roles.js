export const ROLES = {
  SUPER_ADMIN: 'SUPER_ADMIN',
  ADMIN: 'ADMIN',
  VENDOR: 'VENDOR',
  CUSTOMER: 'CUSTOMER',
};

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Admin',
  [ROLES.ADMIN]: 'Admin',
  [ROLES.VENDOR]: 'Vendor',
  [ROLES.CUSTOMER]: 'Customer',
};

export const ROLE_HOME_ROUTES = {
  [ROLES.SUPER_ADMIN]: '/super-admin',
  [ROLES.ADMIN]: '/admin',
  [ROLES.VENDOR]: '/vendor',
  [ROLES.CUSTOMER]: '/customer',
};

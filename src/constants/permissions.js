export const PERMISSIONS = {
  CUSTOMER_VIEW: 'CUSTOMER_VIEW',
  CUSTOMER_MANAGE: 'CUSTOMER_MANAGE',
  VENDOR_VIEW: 'VENDOR_VIEW',
  VENDOR_MANAGE: 'VENDOR_MANAGE',
  PRODUCT_VIEW: 'PRODUCT_VIEW',
  PRODUCT_MANAGE: 'PRODUCT_MANAGE',
  ORDER_VIEW: 'ORDER_VIEW',
  ORDER_MANAGE: 'ORDER_MANAGE',
  COMMISSION_VIEW: 'COMMISSION_VIEW',
  COMMISSION_MANAGE: 'COMMISSION_MANAGE',
  REPORT_VIEW: 'REPORT_VIEW',
  REPORT_MANAGE: 'REPORT_MANAGE',
  WITHDRAWAL_VIEW: 'WITHDRAWAL_VIEW',
  WITHDRAWAL_MANAGE: 'WITHDRAWAL_MANAGE',
  ANALYTICS_VIEW: 'ANALYTICS_VIEW',
  SETTINGS_MANAGE: 'SETTINGS_MANAGE',
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const PERMISSION_GROUPS = [
  {
    group: 'Customers & Vendors',
    items: [
      { key: PERMISSIONS.CUSTOMER_VIEW, label: 'View Customers', description: 'Browse customer profiles and order history' },
      { key: PERMISSIONS.CUSTOMER_MANAGE, label: 'Manage Customers', description: 'Block, unblock, and update customer status' },
      { key: PERMISSIONS.VENDOR_VIEW, label: 'View Vendors', description: 'Inspect vendor stores, sales, and earnings' },
      { key: PERMISSIONS.VENDOR_MANAGE, label: 'Manage Vendors', description: 'Approve, reject, suspend, or reactivate vendors' },
    ],
  },
  {
    group: 'Catalog & Orders',
    items: [
      { key: PERMISSIONS.PRODUCT_VIEW, label: 'View Products', description: 'View all platform and vendor catalog items' },
      { key: PERMISSIONS.PRODUCT_MANAGE, label: 'Manage Products', description: 'Create platform products, suspend or activate items, manage categories' },
      { key: PERMISSIONS.ORDER_VIEW, label: 'View Orders', description: 'View parent orders, vendor suborders, and payments' },
      { key: PERMISSIONS.ORDER_MANAGE, label: 'Manage Orders', description: 'Handle cancellations, status overrides, and refunds' },
    ],
  },
  {
    group: 'Finance & Operations',
    items: [
      { key: PERMISSIONS.COMMISSION_VIEW, label: 'View Commissions', description: 'View category commission rates and snapshots' },
      { key: PERMISSIONS.COMMISSION_MANAGE, label: 'Manage Commissions', description: 'Update and toggle category commission rules' },
      { key: PERMISSIONS.WITHDRAWAL_VIEW, label: 'View Withdrawals', description: 'View vendor payout requests and bank details' },
      { key: PERMISSIONS.WITHDRAWAL_MANAGE, label: 'Manage Withdrawals', description: 'Approve, reject, process, and complete withdrawals' },
    ],
  },
  {
    group: 'Reports, Analytics & Settings',
    items: [
      { key: PERMISSIONS.REPORT_VIEW, label: 'View Reports', description: 'Read vendor and customer dispute reports' },
      { key: PERMISSIONS.REPORT_MANAGE, label: 'Manage Reports', description: 'Respond to, resolve, or reject reports' },
      { key: PERMISSIONS.ANALYTICS_VIEW, label: 'View Analytics', description: 'Access marketplace analytics and exports' },
      { key: PERMISSIONS.SETTINGS_MANAGE, label: 'Manage Settings', description: 'Modify marketplace configuration and preferences' },
    ],
  },
];

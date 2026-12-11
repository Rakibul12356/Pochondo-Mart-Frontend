export const ORDER_STATUS = {
  PENDING: 'PENDING',
  CONFIRMED: 'CONFIRMED',
  PROCESSING: 'PROCESSING',
  SHIPPED: 'SHIPPED',
  DELIVERED: 'DELIVERED',
  CANCELLED: 'CANCELLED',
};

export const ORDER_STATUS_TRANSITIONS = {
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED],
  [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
  [ORDER_STATUS.DELIVERED]: [],
  [ORDER_STATUS.CANCELLED]: [],
};

export const CUSTOMER_CANCELLABLE_STATUSES = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED,
];

export const PAYMENT_METHODS = {
  ONLINE: 'ONLINE',
  COD: 'COD',
};

/** Mock gateways now — Stripe / SSLCommerz wired for real keys later */
export const PAYMENT_GATEWAYS = {
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  SSLCOMMERZ: 'SSLCommerz',
  STRIPE: 'Stripe',
  COD: 'COD',
};

/** How money is booked in mock ledger */
export const PAYMENT_ACCOUNTING = {
  ONLINE_GATEWAY: 'ONLINE_GATEWAY',
  COD_CASH: 'COD_CASH',
};

export const PAYMENT_STATUS = {
  PAID: 'PAID',
  PENDING: 'PENDING',
  REFUNDED: 'REFUNDED',
  FAILED: 'FAILED',
};

export const COURIER_PROVIDERS = ['Pathao', 'RedX', 'Steadfast', 'Platform Fleet'];

export const DISPUTE_STATUS = {
  OPEN: 'OPEN',
  IN_REVIEW: 'IN_REVIEW',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED',
};

export const REFUND_STATUS = {
  NONE: 'NONE',
  PENDING: 'PENDING',
  PROCESSED: 'PROCESSED',
  REJECTED: 'REJECTED',
};

/** Customer must request return within N days of delivery */
export const RETURN_WINDOW_DAYS = 3;
export const RETURN_REFUND_SLA_DAYS = 3;
export const VENDOR_RETURN_RESPONSE_HOURS = 48;

export const RETURN_STATUS = {
  REQUESTED: 'RETURN_REQUESTED',
  APPROVED: 'RETURN_APPROVED',
  REJECTED: 'RETURN_REJECTED',
  ITEM_RECEIVED: 'RETURN_ITEM_RECEIVED',
  REFUND_PROCESSING: 'REFUND_PROCESSING',
  REFUNDED: 'REFUNDED',
  CANCELLED: 'RETURN_CANCELLED',
};

export const RETURN_REASONS = [
  'Wrong item received',
  'Damaged / defective product',
  'Not as described',
  'Size / variant issue',
  'Changed mind',
  'Other',
];

export const REFUND_CHANNELS = {
  ORIGINAL: 'ORIGINAL',
  BKASH: 'bKash',
  NAGAD: 'Nagad',
  BANK: 'Bank Transfer',
};

export const VENDOR_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
  SUSPENDED: 'SUSPENDED',
};

export const PRODUCT_OWNER_TYPE = {
  PLATFORM: 'PLATFORM',
  VENDOR: 'VENDOR',
};

export const PRODUCT_STATUS = {
  ACTIVE: 'ACTIVE',
  SUSPENDED: 'SUSPENDED',
  DRAFT: 'DRAFT',
};

export const WITHDRAWAL_STATUS = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  PROCESSING: 'PROCESSING',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
};

export const REPORT_CATEGORIES = [
  'Customer Issue',
  'Payment Issue',
  'Order Issue',
  'Fraud Report',
  'Product Issue',
  'Other',
];

export const REPORT_STATUS = {
  OPEN: 'OPEN',
  IN_REVIEW: 'IN_REVIEW',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED',
};

export const HOLD_DURATION_HOURS = 72;
export const HOLD_DURATION_MS = HOLD_DURATION_HOURS * 60 * 60 * 1000;

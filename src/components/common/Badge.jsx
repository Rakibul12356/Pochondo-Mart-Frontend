import { cn } from '@/utils/cn';
const BADGE_VARIANTS = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  primary: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warning: 'bg-amber-50 text-amber-700 border-amber-200',
  danger: 'bg-rose-50 text-rose-700 border-rose-200',
  info: 'bg-sky-50 text-sky-700 border-sky-200'
};
export const Badge = ({
  children,
  variant = 'neutral',
  className = ''
}) => {
  return <span className={cn('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral, className)}>
      {children}
    </span>;
};
const STATUS_STYLE_MAP = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  PROCESSING: 'primary',
  SHIPPED: 'info',
  DELIVERED: 'success',
  CANCELLED: 'danger',
  APPROVED: 'success',
  ACTIVE: 'success',
  COMPLETED: 'success',
  PAID: 'success',
  RESOLVED: 'success',
  IN_REVIEW: 'primary',
  OPEN: 'warning',
  SUSPENDED: 'danger',
  REJECTED: 'danger',
  BLOCKED: 'danger',
  REFUNDED: 'info',
  FAILED: 'danger',
  PLATFORM: 'primary',
  VENDOR: 'neutral',
  INACTIVE: 'neutral',
  RETURN_REQUESTED: 'warning',
  RETURN_APPROVED: 'info',
  RETURN_REJECTED: 'danger',
  RETURN_ITEM_RECEIVED: 'primary',
  REFUND_PROCESSING: 'warning',
  RETURN_CANCELLED: 'neutral',
  NONE: 'neutral',
  PROCESSED: 'success',
  HIGH_AMOUNT: 'warning',
};
export const StatusBadge = ({
  status,
  label,
  className = ''
}) => {
  const key = String(status || '').toUpperCase();
  const variant = STATUS_STYLE_MAP[key] || 'neutral';
  const display = label || String(status || 'Unknown').replace(/_/g, ' ');
  return <Badge variant={variant} className={className}>
      {display}
    </Badge>;
};
export const Avatar = ({
  name = 'User',
  src,
  size = 'md',
  className = ''
}) => {
  const initials = String(name).split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  const sizeMap = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-16 w-16 text-lg'
  };
  if (src) {
    return <img src={src} alt={name} className={cn('rounded-full object-cover border border-slate-200', sizeMap[size], className)} />;
  }
  return <span className={cn('inline-flex items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700 border border-indigo-200 shrink-0', sizeMap[size] || sizeMap.md, className)}>
      {initials || 'U'}
    </span>;
};

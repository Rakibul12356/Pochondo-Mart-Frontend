import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
export const formatBDT = (amount, showDecimals = false) => {
  const num = Number(amount) || 0;
  return `৳${num.toLocaleString('en-BD', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0
  })}`;
};
export const formatDate = (dateValue, pattern = 'dd MMM yyyy') => {
  if (!dateValue) return '—';
  const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
  if (!isValid(date)) return '—';
  return format(date, pattern);
};
export const formatDateTime = dateValue => {
  return formatDate(dateValue, 'dd MMM yyyy, hh:mm a');
};
export const formatRelativeTime = dateValue => {
  if (!dateValue) return '—';
  const date = typeof dateValue === 'string' ? parseISO(dateValue) : new Date(dateValue);
  if (!isValid(date)) return '—';
  return formatDistanceToNow(date, {
    addSuffix: true
  });
};
export const calculateDiscountPercentage = (regularPrice, discountPrice) => {
  const regular = Number(regularPrice) || 0;
  const discount = Number(discountPrice) || 0;
  if (regular <= 0 || discount <= 0 || discount >= regular) return 0;
  return Math.round((regular - discount) / regular * 100);
};
export const getEffectivePrice = product => {
  if (!product) return 0;
  const regular = Number(product.regularPrice) || 0;
  const discount = Number(product.discountPrice) || 0;
  if (discount > 0 && discount < regular) {
    return discount;
  }
  return regular;
};
export const slugify = text => {
  return String(text || '').toLowerCase().trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
};

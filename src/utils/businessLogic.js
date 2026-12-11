import { CUSTOMER_CANCELLABLE_STATUSES, HOLD_DURATION_MS, ORDER_STATUS, ORDER_STATUS_TRANSITIONS, PRODUCT_OWNER_TYPE, REFUND_STATUS, RETURN_STATUS, RETURN_WINDOW_DAYS } from '@/constants/orderStatus';
export const roundMoney = value => {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
};
/**
 * Computes financial breakdown for a single order item snapshot.
 * Platform-owned items generate 100% platform revenue and 0 vendor earnings.
 * Vendor-owned items split into category commission (snapshot) and vendor earnings.
 */
export const calculateItemFinancials = ({
  discountedUnitPrice,
  quantity,
  ownerType,
  categoryCommissionRate,
  isCommissionActive = true
}) => {
  const lineTotal = roundMoney(Number(discountedUnitPrice) * Number(quantity));
  if (ownerType === PRODUCT_OWNER_TYPE.PLATFORM) {
    return {
      lineTotal,
      commissionRateSnapshot: 0,
      commissionAmount: 0,
      vendorEarnings: 0,
      platformRevenue: lineTotal
    };
  }
  const rate = isCommissionActive ? Number(categoryCommissionRate) || 0 : 0;
  const commissionAmount = roundMoney(lineTotal * rate / 100);
  const vendorEarnings = roundMoney(lineTotal - commissionAmount);
  return {
    lineTotal,
    commissionRateSnapshot: rate,
    commissionAmount,
    vendorEarnings,
    platformRevenue: commissionAmount
  };
};
export const canCustomerCancelOrder = status => {
  return CUSTOMER_CANCELLABLE_STATUSES.includes(status);
};
export const getAllowedNextStatuses = currentStatus => {
  return ORDER_STATUS_TRANSITIONS[currentStatus] || [];
};
export const isValidStatusTransition = (currentStatus, nextStatus) => {
  return getAllowedNextStatuses(currentStatus).includes(nextStatus);
};
export const computeHoldReleaseDate = deliveredAtIso => {
  const deliveredTime = new Date(deliveredAtIso).getTime();
  return new Date(deliveredTime + HOLD_DURATION_MS).toISOString();
};
export const isHoldEligibleForRelease = (suborder, nowMs = Date.now()) => {
  if (!suborder) return false;
  if (suborder.ownerType === PRODUCT_OWNER_TYPE.PLATFORM) return false;
  if (suborder.status !== ORDER_STATUS.DELIVERED) return false;
  if (suborder.earningsReleased) return false;
  if (suborder.refundStatus === REFUND_STATUS.PENDING || suborder.hasDispute) return false;
  if (!suborder.holdReleaseAt) return false;
  return nowMs >= new Date(suborder.holdReleaseAt).getTime();
};
export const getHoldCountdownText = (holdReleaseAt, nowMs = Date.now()) => {
  if (!holdReleaseAt) return '—';
  const diff = new Date(holdReleaseAt).getTime() - nowMs;
  if (diff <= 0) return 'Eligible for release';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor(diff % (1000 * 60 * 60) / (1000 * 60));
  return `${hours}h ${minutes}m remaining`;
};
/**
 * Computes vendor wallet summary dynamically from suborders, wallet transactions, and withdrawals.
 */
export const computeVendorWalletSummary = ({
  vendorId,
  suborders = [],
  withdrawals = [],
  nowMs = Date.now()
}) => {
  const vendorOrders = suborders.filter(so => so.vendorId === vendorId && so.ownerType === PRODUCT_OWNER_TYPE.VENDOR && so.status !== ORDER_STATUS.CANCELLED);
  let totalEarnings = 0;
  let holdBalance = 0;
  let releasedEarnings = 0;
  let totalCommission = 0;
  for (const so of vendorOrders) {
    totalCommission = roundMoney(totalCommission + (Number(so.commissionAmount) || 0));
    if (so.status === ORDER_STATUS.DELIVERED) {
      const earning = Number(so.vendorEarnings) || 0;
      totalEarnings = roundMoney(totalEarnings + earning);
      if (so.earningsReleased) {
        releasedEarnings = roundMoney(releasedEarnings + earning);
      } else {
        holdBalance = roundMoney(holdBalance + earning);
      }
    }
  }
  const vendorWithdrawals = withdrawals.filter(w => w.vendorId === vendorId);
  const totalWithdrawn = roundMoney(vendorWithdrawals.filter(w => w.status === 'COMPLETED').reduce((sum, w) => sum + (Number(w.amount) || 0), 0));
  const reservedWithdrawals = roundMoney(vendorWithdrawals.filter(w => ['PENDING', 'APPROVED', 'PROCESSING'].includes(w.status)).reduce((sum, w) => sum + (Number(w.amount) || 0), 0));
  const availableBalance = Math.max(0, roundMoney(releasedEarnings - totalWithdrawn - reservedWithdrawals));
  const releasableSuborders = vendorOrders.filter(so => isHoldEligibleForRelease(so, nowMs));
  return {
    totalEarnings,
    holdBalance,
    releasedEarnings,
    availableBalance,
    totalWithdrawn,
    reservedWithdrawals,
    totalPlatformCommission: totalCommission,
    releasableAmount: roundMoney(releasableSuborders.reduce((sum, so) => sum + (Number(so.vendorEarnings) || 0), 0)),
    releasableCount: releasableSuborders.length
  };
};

export const getReturnDeadline = (deliveredAt) => {
  if (!deliveredAt) return null;
  const deadline = new Date(deliveredAt);
  deadline.setDate(deadline.getDate() + RETURN_WINDOW_DAYS);
  return deadline.toISOString();
};

export const isWithinReturnWindow = (deliveredAt, now = new Date()) => {
  if (!deliveredAt) return false;
  const deadline = new Date(deliveredAt);
  deadline.setDate(deadline.getDate() + RETURN_WINDOW_DAYS);
  return now.getTime() <= deadline.getTime();
};

export const canRequestReturn = (order, existingOpenReturn = null) => {
  if (!order) return false;
  if (order.status !== ORDER_STATUS.DELIVERED) return false;
  if (!isWithinReturnWindow(order.deliveredAt)) return false;
  if (existingOpenReturn) {
    const closed = [RETURN_STATUS.REJECTED, RETURN_STATUS.REFUNDED, RETURN_STATUS.CANCELLED];
    if (!closed.includes(existingOpenReturn.status)) return false;
  }
  return true;
};

export const getOpenReturnForOrder = (returnRequests = [], orderId) =>
  returnRequests.find(
    (r) =>
      r.orderId === orderId &&
      ![RETURN_STATUS.REJECTED, RETURN_STATUS.REFUNDED, RETURN_STATUS.CANCELLED].includes(r.status),
  );

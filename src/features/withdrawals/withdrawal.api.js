import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { VENDOR_STATUS, WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { computeVendorWalletSummary, roundMoney } from '@/utils/businessLogic';

const pushNotice = (draft, { userId, title, message }) => {
  if (!userId) return;
  const settings = draft.settings || {};
  const channels = ['IN_APP'];
  if (settings.mockNotifyEmail !== false) channels.push('EMAIL_MOCK');
  if (settings.mockNotifySms !== false) channels.push('SMS_MOCK');
  draft.notifications.unshift({
    id: `ntf-wdr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    title,
    message,
    type: 'WALLET',
    channels,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
};

const startOfTodayIso = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
};

export const withdrawalApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/withdrawals', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = [...db.withdrawals];
    if (filters.vendorId) list = list.filter((w) => w.vendorId === filters.vendorId);
    if (filters.status) list = list.filter((w) => w.status === filters.status);
    return list.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));
  },

  requestWithdrawal: async (vendorId, payload) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/withdrawals', payload);
    }
    await simulateDelay(160);
    const db = getDb();
    const vendor = db.vendors.find((v) => v.id === vendorId);
    if (!vendor) throw new Error('Vendor not found');
    if (vendor.status === VENDOR_STATUS.SUSPENDED || vendor.status === VENDOR_STATUS.REJECTED) {
      throw new Error('Withdrawals are blocked while the vendor account is suspended.');
    }
    if (vendor.walletFrozen) {
      throw new Error('Wallet is frozen by admin. Contact support.');
    }

    const settings = db.settings || {};
    const minAmount = Number(settings.minWithdrawalAmount ?? 500);
    const feeFlat = Number(settings.withdrawalFeeFlat ?? 0);
    const feePercent = Number(settings.withdrawalFeePercent ?? 0);
    const maxPending = Number(settings.maxPendingWithdrawals ?? 1);
    const maxDaily = Number(settings.maxDailyWithdrawalAmount ?? 50000);

    const wallet = computeVendorWalletSummary({
      vendorId,
      suborders: db.suborders,
      withdrawals: db.withdrawals,
    });
    const amount = Number(payload.amount);
    if (amount <= 0) throw new Error('Invalid withdrawal amount.');
    if (amount < minAmount) {
      throw new Error(`Minimum withdrawal is ৳${minAmount.toLocaleString()} (platform settings).`);
    }
    if (amount > wallet.availableBalance) {
      throw new Error(
        `Withdrawal amount (৳${amount.toLocaleString()}) exceeds your available balance (৳${wallet.availableBalance.toLocaleString()}).`,
      );
    }

    const methods = Array.isArray(vendor.payoutMethods) ? vendor.payoutMethods : [];
    let selected = null;
    if (payload.payoutMethodId) {
      selected = methods.find((m) => m.id === payload.payoutMethodId) || null;
    }
    if (!selected && payload.method && payload.accountNumber) {
      selected = {
        id: null,
        method: payload.method,
        accountNumber: payload.accountNumber,
        accountName: payload.accountName,
        bankName: payload.bankName || '',
      };
    }
    if (!selected) {
      throw new Error(
        'Select a saved payout method from Store Settings (bKash / Nagad / Bank / Rocket).',
      );
    }

    const pendingCount = db.withdrawals.filter(
      (w) =>
        w.vendorId === vendorId &&
        [WITHDRAWAL_STATUS.PENDING, WITHDRAWAL_STATUS.APPROVED, WITHDRAWAL_STATUS.PROCESSING].includes(
          w.status,
        ),
    ).length;
    if (pendingCount >= maxPending) {
      throw new Error(
        `Fraud/risk rule: max ${maxPending} open withdrawal(s) allowed. Wait until current request completes.`,
      );
    }

    const todayStart = startOfTodayIso();
    const todayTotal = db.withdrawals
      .filter(
        (w) =>
          w.vendorId === vendorId &&
          w.requestedAt >= todayStart &&
          w.status !== WITHDRAWAL_STATUS.REJECTED,
      )
      .reduce((sum, w) => sum + (Number(w.amount) || 0), 0);
    if (todayTotal + amount > maxDaily) {
      throw new Error(
        `Daily withdrawal limit ৳${maxDaily.toLocaleString()} exceeded (already ৳${todayTotal.toLocaleString()} today).`,
      );
    }

    const fee = roundMoney(feeFlat + (amount * feePercent) / 100);
    const netAmount = roundMoney(Math.max(0, amount - fee));

    const newWithdrawal = {
      id: `WDR-${5005 + db.withdrawals.length}`,
      vendorId,
      vendorName: vendor.storeName,
      amount,
      fee,
      netAmount,
      payoutMethodId: selected.id || null,
      method: selected.method,
      accountNumber: selected.accountNumber,
      accountName: selected.accountName,
      bankName: selected.bankName || '',
      notes: payload.notes || '',
      status: WITHDRAWAL_STATUS.PENDING,
      adminNotes: '',
      riskFlags: amount >= maxDaily * 0.8 ? ['HIGH_AMOUNT'] : [],
      requestedAt: new Date().toISOString(),
      processedAt: null,
    };

    updateDb((draft) => {
      draft.withdrawals.unshift(newWithdrawal);
      (draft.users || [])
        .filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN')
        .forEach((u) =>
          pushNotice(draft, {
            userId: u.id,
            title: 'New Withdrawal Request',
            message: `${vendor.storeName} requested ৳${amount.toLocaleString()} (fee ৳${fee}, net ৳${netAmount}) via ${payload.method}.`,
          }),
        );
      return draft;
    });
    return newWithdrawal;
  },

  updateStatus: async (withdrawalId, nextStatus, adminNotes = '') => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/withdrawals/${withdrawalId}/status`, {
        status: nextStatus,
        adminNotes,
      });
    }
    await simulateDelay(150);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.withdrawals.findIndex((w) => w.id === withdrawalId);
      if (idx === -1) throw new Error('Withdrawal request not found');
      const existing = draft.withdrawals[idx];
      const vendor = draft.vendors.find((v) => v.id === existing.vendorId);
      if (
        nextStatus === WITHDRAWAL_STATUS.COMPLETED &&
        vendor &&
        (vendor.status === VENDOR_STATUS.SUSPENDED || vendor.walletFrozen)
      ) {
        throw new Error('Cannot complete payout while vendor wallet is frozen/suspended.');
      }
      const wasCompleted = existing.status === WITHDRAWAL_STATUS.COMPLETED;
      existing.status = nextStatus;
      if (adminNotes !== undefined) existing.adminNotes = adminNotes;
      if ([WITHDRAWAL_STATUS.COMPLETED, WITHDRAWAL_STATUS.REJECTED].includes(nextStatus)) {
        existing.processedAt = new Date().toISOString();
      }
      updated = existing;

      if (nextStatus === WITHDRAWAL_STATUS.COMPLETED && !wasCompleted) {
        draft.walletTransactions.unshift({
          id: `wtx-wdr-${existing.id}-${Date.now()}`,
          vendorId: existing.vendorId,
          withdrawalId: existing.id,
          type: 'WITHDRAWAL',
          direction: 'DEBIT',
          amount: existing.amount,
          fee: existing.fee || 0,
          netAmount: existing.netAmount ?? existing.amount,
          commissionDeducted: 0,
          description: `Withdrawal payout via ${existing.method} (${existing.id})`,
          createdAt: existing.processedAt,
        });
      }
      if (vendor?.userId) {
        pushNotice(draft, {
          userId: vendor.userId,
          title: `Withdrawal ${existing.id} ${nextStatus}`,
          message:
            adminNotes ||
            `Your withdrawal of ৳${existing.amount.toLocaleString()} is now ${nextStatus}.`,
        });
      }
      return draft;
    });
    return updated;
  },
};

import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { WITHDRAWAL_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { computeVendorWalletSummary } from '@/utils/businessLogic';

export const withdrawalApi = {
  async getAll(filters = {}) {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/withdrawals', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = [...db.withdrawals];
    if (filters.vendorId) {
      list = list.filter((w) => w.vendorId === filters.vendorId);
    }
    if (filters.status) {
      list = list.filter((w) => w.status === filters.status);
    }
    return list.sort((a, b) => new Date(b.requestedAt) - new Date(a.requestedAt));
  },

  async requestWithdrawal(vendorId, payload) {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/withdrawals', payload);
    }
    await simulateDelay(160);
    const db = getDb();
    const vendor = db.vendors.find((v) => v.id === vendorId);
    if (!vendor) throw new Error('Vendor not found');

    const wallet = computeVendorWalletSummary({
      vendorId,
      suborders: db.suborders,
      withdrawals: db.withdrawals,
    });

    const amount = Number(payload.amount);
    if (amount <= 0) throw new Error('Invalid withdrawal amount.');
    if (amount > wallet.availableBalance) {
      throw new Error(
        `Withdrawal amount (৳${amount.toLocaleString()}) exceeds your available balance (৳${wallet.availableBalance.toLocaleString()}).`
      );
    }

    const newWithdrawal = {
      id: `WDR-${5005 + db.withdrawals.length}`,
      vendorId,
      vendorName: vendor.storeName,
      amount,
      method: payload.method,
      accountNumber: payload.accountNumber,
      accountName: payload.accountName,
      notes: payload.notes || '',
      status: WITHDRAWAL_STATUS.PENDING,
      adminNotes: '',
      requestedAt: new Date().toISOString(),
      processedAt: null,
    };

    updateDb((draft) => {
      draft.withdrawals.unshift(newWithdrawal);
      draft.notifications.unshift({
        id: `ntf-wdr-${Date.now()}`,
        userId: 'usr-admin-1',
        title: 'New Withdrawal Request',
        message: `${vendor.storeName} requested ৳${amount.toLocaleString()} via ${payload.method}.`,
        type: 'WALLET',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      return draft;
    });

    return newWithdrawal;
  },

  async updateStatus(withdrawalId, nextStatus, adminNotes = '') {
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
      const wasCompleted = existing.status === WITHDRAWAL_STATUS.COMPLETED;

      existing.status = nextStatus;
      if (adminNotes !== undefined) existing.adminNotes = adminNotes;
      if ([WITHDRAWAL_STATUS.COMPLETED, WITHDRAWAL_STATUS.REJECTED].includes(nextStatus)) {
        existing.processedAt = new Date().toISOString();
      }
      updated = existing;

      // Record debit transaction once upon completion
      if (nextStatus === WITHDRAWAL_STATUS.COMPLETED && !wasCompleted) {
        draft.walletTransactions.unshift({
          id: `wtx-wdr-${existing.id}-${Date.now()}`,
          vendorId: existing.vendorId,
          withdrawalId: existing.id,
          type: 'WITHDRAWAL',
          direction: 'DEBIT',
          amount: existing.amount,
          commissionDeducted: 0,
          description: `Withdrawal payout via ${existing.method} (${existing.id})`,
          createdAt: existing.processedAt,
        });
      }

      const vendor = draft.vendors.find((v) => v.id === existing.vendorId);
      if (vendor?.userId) {
        draft.notifications.unshift({
          id: `ntf-wdr-upd-${Date.now()}`,
          userId: vendor.userId,
          title: `Withdrawal ${existing.id} ${nextStatus}`,
          message: adminNotes || `Your withdrawal request of ৳${existing.amount.toLocaleString()} is now ${nextStatus}.`,
          type: 'WALLET',
          isRead: false,
          createdAt: new Date().toISOString(),
        });
      }
      return draft;
    });
    return updated;
  },
};

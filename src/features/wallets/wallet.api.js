import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ORDER_STATUS, PRODUCT_OWNER_TYPE } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { computeVendorWalletSummary, isHoldEligibleForRelease } from '@/utils/businessLogic';
export const walletApi = {
  getVendorWallet: async vendorId => {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/wallets/vendor/${vendorId}`);
    }
    await simulateDelay(90);
    const db = getDb();
    const summary = computeVendorWalletSummary({
      vendorId,
      suborders: db.suborders,
      withdrawals: db.withdrawals
    });
    const holdSuborders = db.suborders.filter(s => s.vendorId === vendorId && s.ownerType === PRODUCT_OWNER_TYPE.VENDOR && s.status === ORDER_STATUS.DELIVERED && !s.earningsReleased).sort((a, b) => new Date(a.holdReleaseAt) - new Date(b.holdReleaseAt));
    const transactions = db.walletTransactions.filter(t => t.vendorId === vendorId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return {
      summary,
      holdSuborders,
      transactions
    };
  },
  releaseEligibleHoldFunds: async vendorId => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/wallets/vendor/${vendorId}/release`);
    }
    await simulateDelay(160);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let releasedCount = 0;
    let releasedTotal = 0;
    updateDb(draft => {
      draft.suborders.forEach(sub => {
        if (sub.vendorId === vendorId && isHoldEligibleForRelease(sub, nowMs)) {
          sub.earningsReleased = true;
          sub.releasedAt = nowIso;
          releasedCount += 1;
          releasedTotal += Number(sub.vendorEarnings) || 0;
          draft.walletTransactions.unshift({
            id: `wtx-rel-${sub.id}-${nowMs}`,
            vendorId,
            suborderId: sub.id,
            parentOrderId: sub.parentOrderId,
            type: 'HOLD_RELEASE',
            direction: 'CREDIT',
            amount: sub.vendorEarnings,
            commissionDeducted: sub.commissionAmount,
            description: `72h hold released for suborder ${sub.id}`,
            createdAt: nowIso
          });
        }
      });
      return draft;
    });
    if (releasedCount === 0) {
      throw new Error('No eligible hold balances have passed the 72-hour hold without pending disputes.');
    }
    return {
      releasedCount,
      releasedTotal
    };
  },
  /**
   * Demo utility to simulate 72 hours passing for a delivered suborder so evaluators can test release immediately.
   */
  simulateHoldExpiry: async suborderId => {
    await simulateDelay(100);
    updateDb(draft => {
      const idx = draft.suborders.findIndex(s => s.id === suborderId);
      if (idx === -1) throw new Error('Suborder not found');
      draft.suborders[idx].holdReleaseAt = new Date(Date.now() - 60000).toISOString();
      return draft;
    });
    return {
      success: true
    };
  },
  getAllTransactions: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/wallets/transactions', {
        params: filters
      });
    }
    await simulateDelay(90);
    const db = getDb();
    const vndMap = Object.fromEntries(db.vendors.map(v => [v.id, v]));
    let list = db.walletTransactions.map(t => ({
      ...t,
      vendorName: vndMap[t.vendorId]?.storeName || 'Vendor'
    }));
    if (filters.vendorId) {
      list = list.filter(t => t.vendorId === filters.vendorId);
    }
    if (filters.type) {
      list = list.filter(t => t.type === filters.type);
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
};

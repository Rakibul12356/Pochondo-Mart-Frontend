import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ORDER_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { computeVendorWalletSummary, roundMoney } from '@/utils/businessLogic';

export const vendorApi = {
  async getAll(filters = {}) {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/vendors', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = db.vendors.map((v) => {
      const vendorProducts = db.products.filter((p) => p.vendorId === v.id);
      const vendorSuborders = db.suborders.filter(
        (s) => s.vendorId === v.id && s.status !== ORDER_STATUS.CANCELLED
      );
      const totalSales = roundMoney(
        vendorSuborders.reduce((sum, s) => sum + (Number(s.subtotal) || 0), 0)
      );
      const wallet = computeVendorWalletSummary({
        vendorId: v.id,
        suborders: db.suborders,
        withdrawals: db.withdrawals,
      });
      return {
        ...v,
        productCount: vendorProducts.length,
        orderCount: vendorSuborders.length,
        totalSales,
        ...wallet,
      };
    });

    if (filters.status) {
      list = list.filter((v) => v.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.storeName.toLowerCase().includes(q) ||
          v.ownerName.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q) ||
          v.email.toLowerCase().includes(q)
      );
    }
    return list;
  },

  async getById(id) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/vendors/${id}`);
    }
    const all = await this.getAll();
    const vendor = all.find((v) => v.id === id);
    if (!vendor) throw new Error('Vendor not found');
    return vendor;
  },

  async updateStatus(id, status, reason = '') {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/vendors/${id}/status`, { status, reason });
    }
    await simulateDelay(140);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.vendors.findIndex((v) => v.id === id);
      if (idx === -1) throw new Error('Vendor not found');
      draft.vendors[idx].status = status;
      if (reason) draft.vendors[idx].statusReason = reason;
      updated = draft.vendors[idx];

      const uIdx = draft.users.findIndex((u) => u.id === updated.userId);
      if (uIdx !== -1) {
        draft.users[uIdx].isActive = status !== 'SUSPENDED' && status !== 'REJECTED';
      }

      draft.notifications.unshift({
        id: `ntf-vnd-${Date.now()}`,
        userId: updated.userId,
        title: `Vendor Account ${status}`,
        message: reason || `Your vendor account status has been updated to ${status}.`,
        type: 'VENDOR',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
      return draft;
    });
    return updated;
  },

  async updateStore(id, updates) {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/vendors/${id}`, updates);
    }
    await simulateDelay(140);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.vendors.findIndex((v) => v.id === id);
      if (idx === -1) throw new Error('Vendor not found');
      draft.vendors[idx] = { ...draft.vendors[idx], ...updates };
      updated = draft.vendors[idx];
      return draft;
    });
    return updated;
  },
};

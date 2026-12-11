import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ORDER_STATUS, PRODUCT_STATUS, VENDOR_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { computeVendorWalletSummary, roundMoney } from '@/utils/businessLogic';

const pushNotice = (draft, { userId, title, message }) => {
  if (!userId) return;
  const settings = draft.settings || {};
  const channels = ['IN_APP'];
  if (settings.mockNotifyEmail !== false) channels.push('EMAIL_MOCK');
  if (settings.mockNotifySms !== false) channels.push('SMS_MOCK');
  draft.notifications.unshift({
    id: `ntf-vnd-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    title,
    message,
    type: 'VENDOR',
    channels,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
};

export const vendorApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/vendors', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = db.vendors.map((v) => {
      const vendorProducts = db.products.filter((p) => p.vendorId === v.id);
      const vendorSuborders = db.suborders.filter(
        (s) => s.vendorId === v.id && s.status !== ORDER_STATUS.CANCELLED,
      );
      const totalSales = roundMoney(
        vendorSuborders.reduce((sum, s) => sum + (Number(s.subtotal) || 0), 0),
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
    if (filters.status) list = list.filter((v) => v.status === filters.status);
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (v) =>
          v.storeName.toLowerCase().includes(q) ||
          v.ownerName.toLowerCase().includes(q) ||
          v.city.toLowerCase().includes(q) ||
          v.email.toLowerCase().includes(q),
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

  updateStatus: async (id, status, reason = '') => {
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
      const suspending = status === VENDOR_STATUS.SUSPENDED || status === VENDOR_STATUS.REJECTED;
      draft.vendors[idx].walletFrozen = suspending;
      updated = draft.vendors[idx];

      const uIdx = draft.users.findIndex((u) => u.id === updated.userId);
      if (uIdx !== -1) {
        draft.users[uIdx].isActive = !suspending;
      }

      // Hide catalog products while suspended/rejected
      draft.products.forEach((p) => {
        if (p.vendorId === id) {
          if (suspending) {
            p._statusBeforeSuspend = p.status;
            p.status = PRODUCT_STATUS.SUSPENDED;
          } else if (status === VENDOR_STATUS.APPROVED && p._statusBeforeSuspend) {
            p.status = p._statusBeforeSuspend;
            delete p._statusBeforeSuspend;
          }
        }
      });

      // Flag open fulfillments — do not auto-cancel; block shipping progress messaging
      let heldCount = 0;
      draft.suborders.forEach((s) => {
        if (
          s.vendorId === id &&
          ![ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED].includes(s.status)
        ) {
          s.vendorSuspendedHold = suspending;
          if (suspending) heldCount += 1;
        }
      });

      // Auto-reject pending withdrawals on suspend
      if (suspending) {
        draft.withdrawals.forEach((w) => {
          if (w.vendorId === id && w.status === 'PENDING') {
            w.status = 'REJECTED';
            w.adminNotes = reason || 'Auto-rejected: vendor suspended';
            w.processedAt = new Date().toISOString();
          }
        });
      }

      pushNotice(draft, {
        userId: updated.userId,
        title: `Vendor Account ${status}`,
        message:
          reason ||
          (suspending
            ? `Account ${status}. Wallet frozen, ${heldCount} open shipment(s) on hold, catalog hidden.`
            : `Your vendor account status has been updated to ${status}.`),
      });
      return draft;
    });
    return updated;
  },

  updateStore: async (id, updates) => {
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

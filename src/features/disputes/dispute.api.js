import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { DISPUTE_STATUS, REFUND_STATUS } from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';

const pushNotice = (draft, { userId, title, message }) => {
  if (!userId) return;
  const settings = draft.settings || {};
  const channels = ['IN_APP'];
  if (settings.mockNotifyEmail !== false) channels.push('EMAIL_MOCK');
  if (settings.mockNotifySms !== false) channels.push('SMS_MOCK');
  draft.notifications.unshift({
    id: `ntf-dsp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    title,
    message,
    type: 'DISPUTE',
    channels,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
};

const notifyAdmins = (draft, title, message) => {
  (draft.users || [])
    .filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN')
    .forEach((u) => pushNotice(draft, { userId: u.id, title, message }));
};

export const disputeApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) return axiosInstance.get('/disputes', { params: filters });
    await simulateDelay(80);
    const db = getDb();
    let list = [...(db.disputes || [])];
    if (filters.customerId) list = list.filter((d) => d.customerId === filters.customerId);
    if (filters.vendorId) list = list.filter((d) => d.vendorId === filters.vendorId);
    if (filters.status) list = list.filter((d) => d.status === filters.status);
    if (filters.orderId) list = list.filter((d) => d.orderId === filters.orderId);
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  getById: async (id) => {
    if (!USE_MOCK_API) return axiosInstance.get(`/disputes/${id}`);
    const db = getDb();
    const found = (db.disputes || []).find((d) => d.id === id);
    if (!found) throw new Error('Dispute not found');
    return found;
  },

  open: async ({ customer, orderId, suborderId, reason, description }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/disputes', { orderId, suborderId, reason, description });
    }
    await simulateDelay(140);
    let created = null;
    updateDb((draft) => {
      draft.disputes = draft.disputes || [];
      const order = draft.orders.find((o) => o.id === orderId);
      if (!order || order.customerId !== customer.id) throw new Error('Order not found');
      const sub = draft.suborders.find((s) => s.id === suborderId && s.parentOrderId === orderId);
      if (!sub) throw new Error('Shipment not found');
      const openExists = draft.disputes.some(
        (d) =>
          d.suborderId === suborderId &&
          ![DISPUTE_STATUS.RESOLVED, DISPUTE_STATUS.REJECTED].includes(d.status),
      );
      if (openExists) throw new Error('An open dispute already exists for this shipment.');

      const nowIso = new Date().toISOString();
      created = {
        id: `DSP-${Date.now().toString().slice(-8)}`,
        orderId,
        suborderId,
        customerId: customer.id,
        customerName: order.customerName,
        vendorId: sub.vendorId || null,
        sellerName: sub.sellerName,
        reason,
        description: description.trim(),
        status: DISPUTE_STATUS.OPEN,
        adminNotes: '',
        resolution: null,
        timeline: [
          {
            status: DISPUTE_STATUS.OPEN,
            at: nowIso,
            by: customer.name || 'Customer',
            note: reason,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      draft.disputes.unshift(created);
      sub.hasDispute = true;
      sub.refundStatus = REFUND_STATUS.PENDING;
      sub.disputeId = created.id;

      pushNotice(draft, {
        userId: customer.id,
        title: `Dispute ${created.id} opened`,
        message: `Escrow/hold frozen for ${suborderId} until admin resolves.`,
      });
      if (sub.vendorId) {
        const vendor = draft.vendors.find((v) => v.id === sub.vendorId);
        if (vendor?.userId) {
          pushNotice(draft, {
            userId: vendor.userId,
            title: `Dispute on ${suborderId}`,
            message: `${reason} — earnings hold remains locked.`,
          });
        }
      }
      notifyAdmins(draft, `New dispute ${created.id}`, `${orderId} / ${suborderId}: ${reason}`);
      return draft;
    });
    return created;
  },

  updateStatus: async (disputeId, { actor, status, note } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/disputes/${disputeId}`, { status, note });
    }
    await simulateDelay(120);
    if (!Object.values(DISPUTE_STATUS).includes(status)) {
      throw new Error('Invalid dispute status');
    }
    let updated = null;
    updateDb((draft) => {
      const idx = (draft.disputes || []).findIndex((d) => d.id === disputeId);
      if (idx === -1) throw new Error('Dispute not found');
      const d = draft.disputes[idx];
      const nowIso = new Date().toISOString();
      d.status = status;
      d.adminNotes = note?.trim() || d.adminNotes;
      d.updatedAt = nowIso;
      if ([DISPUTE_STATUS.RESOLVED, DISPUTE_STATUS.REJECTED].includes(status)) {
        d.resolution = note?.trim() || status;
      }
      d.timeline = d.timeline || [];
      d.timeline.push({
        status,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: note || status,
      });

      const sub = draft.suborders.find((s) => s.id === d.suborderId);
      if (sub) {
        if (status === DISPUTE_STATUS.RESOLVED || status === DISPUTE_STATUS.REJECTED) {
          sub.hasDispute = false;
          if (sub.refundStatus === REFUND_STATUS.PENDING) sub.refundStatus = REFUND_STATUS.NONE;
        } else {
          sub.hasDispute = true;
          sub.refundStatus = REFUND_STATUS.PENDING;
        }
      }

      pushNotice(draft, {
        userId: d.customerId,
        title: `Dispute ${d.id} → ${status}`,
        message: note || `Status updated to ${status}.`,
      });
      if (d.vendorId) {
        const vendor = draft.vendors.find((v) => v.id === d.vendorId);
        if (vendor?.userId) {
          pushNotice(draft, {
            userId: vendor.userId,
            title: `Dispute ${d.id} → ${status}`,
            message: note || status,
          });
        }
      }
      updated = d;
      return draft;
    });
    return updated;
  },
};

import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import {
  PAYMENT_METHODS,
  REFUND_STATUS,
  RETURN_REFUND_SLA_DAYS,
  RETURN_STATUS,
  RETURN_WINDOW_DAYS,
} from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import {
  canRequestReturn,
  getOpenReturnForOrder,
  isWithinReturnWindow,
  roundMoney,
} from '@/utils/businessLogic';

const CLOSED_STATUSES = [
  RETURN_STATUS.REJECTED,
  RETURN_STATUS.REFUNDED,
  RETURN_STATUS.CANCELLED,
];

const formatMoney = (n) => `৳${Number(n || 0).toLocaleString()}`;

const pushNotification = (draft, { userId, title, message, type = 'RETURN' }) => {
  if (!userId) return;
  draft.notifications = draft.notifications || [];
  draft.notifications.unshift({
    id: `ntf-ret-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId,
    title,
    message,
    type,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
};

const notifyAdmins = (draft, title, message) => {
  (draft.users || [])
    .filter((u) => u.role === 'ADMIN' || u.role === 'SUPER_ADMIN')
    .forEach((u) => pushNotification(draft, { userId: u.id, title, message }));
};

const enrichReturn = (ret, db) => {
  const order = (db.orders || []).find((o) => o.id === ret.orderId);
  return {
    ...ret,
    order: order
      ? {
          id: order.id,
          status: order.status,
          paymentMethod: order.paymentMethod,
          paymentStatus: order.paymentStatus,
          totalAmount: order.totalAmount,
          deliveredAt: order.deliveredAt,
          customerName: order.customerName,
        }
      : null,
  };
};

const computeRefundAmount = (items = []) =>
  roundMoney(items.reduce((sum, it) => sum + (Number(it.lineTotal) || 0), 0));

const requireTransition = (current, allowed, action) => {
  if (!allowed.includes(current)) {
    throw new Error(`Cannot ${action} while return is ${current}.`);
  }
};

export const returnApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/returns', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = (db.returnRequests || []).map((r) => enrichReturn(r, db));

    if (filters.customerId) {
      list = list.filter((r) => r.customerId === filters.customerId);
    }
    if (filters.vendorId) {
      list = list.filter((r) =>
        (r.items || []).some((it) => it.vendorId === filters.vendorId),
      );
    }
    if (filters.status) {
      list = list.filter((r) => r.status === filters.status);
    }
    if (filters.orderId) {
      list = list.filter((r) => r.orderId === filters.orderId);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (r) =>
          r.id.toLowerCase().includes(q) ||
          r.orderId.toLowerCase().includes(q) ||
          (r.customerName || '').toLowerCase().includes(q) ||
          (r.reason || '').toLowerCase().includes(q),
      );
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  getById: async (returnId) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/returns/${returnId}`);
    }
    await simulateDelay(60);
    const db = getDb();
    const found = (db.returnRequests || []).find((r) => r.id === returnId);
    if (!found) throw new Error('Return request not found');
    return enrichReturn(found, db);
  },

  getForOrder: async (orderId) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/returns`, { params: { orderId } });
    }
    await simulateDelay(50);
    const db = getDb();
    return (db.returnRequests || [])
      .filter((r) => r.orderId === orderId)
      .map((r) => enrichReturn(r, db))
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  create: async ({ customer, orderId, itemIds, reason, reasonDetail, refundChannel, refundAccountNumber, refundAccountName }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/returns', {
        orderId,
        itemIds,
        reason,
        reasonDetail,
        refundChannel,
        refundAccountNumber,
        refundAccountName,
      });
    }
    await simulateDelay(160);
    let created = null;

    updateDb((draft) => {
      draft.returnRequests = draft.returnRequests || [];
      const order = draft.orders.find((o) => o.id === orderId);
      if (!order) throw new Error('Order not found');
      if (order.customerId !== customer.id) throw new Error('You can only return your own orders.');
      if (order.status !== 'DELIVERED') throw new Error('Returns are only allowed after delivery.');
      if (!isWithinReturnWindow(order.deliveredAt)) {
        throw new Error(`Return window is ${RETURN_WINDOW_DAYS} days after delivery.`);
      }

      const open = getOpenReturnForOrder(draft.returnRequests, orderId);
      if (open) throw new Error(`An open return already exists (${open.id}).`);

      const suborders = draft.suborders.filter((s) => s.parentOrderId === orderId);
      const allItems = suborders.flatMap((s) =>
        (s.items || []).map((it) => ({
          ...it,
          suborderId: s.id,
          sellerName: s.sellerName,
        })),
      );

      const selected = itemIds?.length
        ? allItems.filter((it) => itemIds.includes(it.id))
        : allItems;

      if (!selected.length) throw new Error('Select at least one item to return.');

      const isCod = order.paymentMethod === PAYMENT_METHODS.COD;
      let channel = refundChannel;
      if (isCod) {
        if (!channel || channel === 'ORIGINAL') {
          throw new Error('COD orders require bKash, Nagad, or Bank Transfer for refund.');
        }
      } else if (!channel) {
        channel = 'ORIGINAL';
      }

      if (channel !== 'ORIGINAL') {
        if (!refundAccountNumber || String(refundAccountNumber).trim().length < 6) {
          throw new Error('Valid refund account number is required.');
        }
        if (!refundAccountName || String(refundAccountName).trim().length < 2) {
          throw new Error('Account holder name is required.');
        }
      }

      const nowIso = new Date().toISOString();
      const refundAmount = computeRefundAmount(selected);
      const retId = `RET-${Date.now().toString().slice(-8)}`;

      created = {
        id: retId,
        orderId: order.id,
        customerId: customer.id,
        customerName: order.customerName || customer.name,
        customerPhone: order.customerPhone || customer.phone,
        paymentMethod: order.paymentMethod,
        status: RETURN_STATUS.REQUESTED,
        reason,
        reasonDetail: reasonDetail?.trim() || '',
        refundChannel: channel,
        refundAccountNumber: channel === 'ORIGINAL' ? null : String(refundAccountNumber).trim(),
        refundAccountName: channel === 'ORIGINAL' ? null : String(refundAccountName).trim(),
        items: selected.map((it) => ({
          id: it.id,
          productId: it.productId,
          productName: it.productName,
          sku: it.sku,
          variant: it.variant,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          lineTotal: it.lineTotal,
          vendorId: it.vendorId,
          ownerType: it.ownerType,
          suborderId: it.suborderId,
          sellerName: it.sellerName,
          commissionAmount: it.commissionAmount || 0,
          vendorEarnings: it.vendorEarnings || 0,
        })),
        refundAmount,
        courierCostBorneBy: 'VENDOR',
        vendorResponse: null,
        vendorRespondedAt: null,
        adminNotes: '',
        rejectReason: null,
        timeline: [
          {
            status: RETURN_STATUS.REQUESTED,
            at: nowIso,
            by: customer.name || 'Customer',
            note: reason,
          },
        ],
        createdAt: nowIso,
        updatedAt: nowIso,
        approvedAt: null,
        itemReceivedAt: null,
        refundProcessingAt: null,
        refundedAt: null,
        refundDueAt: null,
      };

      draft.returnRequests.unshift(created);

      // Flag order refund pending
      const ordIdx = draft.orders.findIndex((o) => o.id === orderId);
      if (ordIdx !== -1) {
        draft.orders[ordIdx].refundStatus = REFUND_STATUS.PENDING;
        draft.orders[ordIdx].updatedAt = nowIso;
      }

      // Notify vendors for involved items + admins + customer ack
      const vendorIds = [...new Set(selected.map((it) => it.vendorId).filter(Boolean))];
      vendorIds.forEach((vid) => {
        const vendor = draft.vendors.find((v) => v.id === vid);
        if (vendor?.userId) {
          pushNotification(draft, {
            userId: vendor.userId,
            title: `Return requested ${retId}`,
            message: `Customer requested return on order ${orderId}. Courier cost is borne by vendor if approved.`,
          });
        }
      });
      notifyAdmins(
        draft,
        `New return ${retId}`,
        `Customer ${created.customerName} requested return for ${orderId} (${formatMoney(refundAmount)}).`,
      );
      pushNotification(draft, {
        userId: customer.id,
        title: `Return ${retId} submitted`,
        message: `Your return request for ${orderId} is under review. Window: ${RETURN_WINDOW_DAYS} days post-delivery.`,
      });

      return draft;
    });

    return created;
  },

  vendorRespond: async (returnId, { vendorUser, vendorId, decision, note }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/vendor-respond`, { decision, note });
    }
    await simulateDelay(120);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(ret.status, [RETURN_STATUS.REQUESTED], 'respond');

      const ownsItems = (ret.items || []).some((it) => it.vendorId === vendorId);
      if (!ownsItems) throw new Error('This return does not include your products.');

      const nowIso = new Date().toISOString();
      ret.vendorResponse = {
        decision: decision === 'APPROVE' ? 'APPROVE' : 'REJECT',
        note: note?.trim() || '',
        vendorId,
        by: vendorUser?.name || 'Vendor',
      };
      ret.vendorRespondedAt = nowIso;
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: ret.status,
        at: nowIso,
        by: vendorUser?.name || 'Vendor',
        note: `Vendor ${decision === 'APPROVE' ? 'supports' : 'opposes'} return. ${note || ''}`.trim(),
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Vendor responded on ${ret.id}`,
        message: `Vendor ${decision === 'APPROVE' ? 'accepted' : 'disputed'} your return. Admin will make the final decision.`,
      });
      notifyAdmins(
        draft,
        `Vendor response on ${ret.id}`,
        `${vendorUser?.name || 'Vendor'} marked ${decision}.`,
      );

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  approve: async (returnId, { actor, note } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/approve`, { note });
    }
    await simulateDelay(140);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(ret.status, [RETURN_STATUS.REQUESTED], 'approve');

      const nowIso = new Date().toISOString();
      const due = new Date(nowIso);
      due.setDate(due.getDate() + RETURN_REFUND_SLA_DAYS);

      ret.status = RETURN_STATUS.APPROVED;
      ret.approvedAt = nowIso;
      ret.refundDueAt = due.toISOString();
      ret.adminNotes = note?.trim() || ret.adminNotes || '';
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.APPROVED,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: note || 'Return approved. Please ship the item back. Courier cost: vendor.',
      });

      // Freeze related suborder earnings from release while return open
      const subIds = [...new Set((ret.items || []).map((it) => it.suborderId))];
      draft.suborders.forEach((s) => {
        if (subIds.includes(s.id) && !s.earningsReleased) {
          s.returnHold = true;
          s.returnHoldReturnId = ret.id;
        }
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Return ${ret.id} approved`,
        message: `Ship the item back. Refund SLA: ${RETURN_REFUND_SLA_DAYS} days after item received / processing start.`,
      });
      (ret.items || []).forEach((it) => {
        const vendor = draft.vendors.find((v) => v.id === it.vendorId);
        if (vendor?.userId) {
          pushNotification(draft, {
            userId: vendor.userId,
            title: `Return ${ret.id} approved`,
            message: `Admin approved return for ${it.productName}. Courier cost is on vendor.`,
          });
        }
      });

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  reject: async (returnId, { actor, reason } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/reject`, { reason });
    }
    await simulateDelay(120);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(
        ret.status,
        [RETURN_STATUS.REQUESTED, RETURN_STATUS.APPROVED],
        'reject',
      );
      if (!reason || String(reason).trim().length < 5) {
        throw new Error('Rejection reason is required (min 5 characters).');
      }

      const nowIso = new Date().toISOString();
      ret.status = RETURN_STATUS.REJECTED;
      ret.rejectReason = String(reason).trim();
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.REJECTED,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: ret.rejectReason,
      });

      const ordIdx = draft.orders.findIndex((o) => o.id === ret.orderId);
      if (ordIdx !== -1 && draft.orders[ordIdx].refundStatus === REFUND_STATUS.PENDING) {
        draft.orders[ordIdx].refundStatus = REFUND_STATUS.REJECTED;
      }

      // Clear return holds
      const subIds = [...new Set((ret.items || []).map((it) => it.suborderId))];
      draft.suborders.forEach((s) => {
        if (subIds.includes(s.id) && s.returnHoldReturnId === ret.id) {
          s.returnHold = false;
          s.returnHoldReturnId = null;
        }
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Return ${ret.id} rejected`,
        message: ret.rejectReason,
      });

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  markItemReceived: async (returnId, { actor, note } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/item-received`, { note });
    }
    await simulateDelay(110);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(ret.status, [RETURN_STATUS.APPROVED], 'mark item received');

      const nowIso = new Date().toISOString();
      ret.status = RETURN_STATUS.ITEM_RECEIVED;
      ret.itemReceivedAt = nowIso;
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.ITEM_RECEIVED,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: note || 'Returned item received / QC started.',
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Item received for ${ret.id}`,
        message: 'Your returned package was received. Refund processing will start shortly.',
      });

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  startRefund: async (returnId, { actor, note } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/refund-processing`, { note });
    }
    await simulateDelay(100);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(
        ret.status,
        [RETURN_STATUS.APPROVED, RETURN_STATUS.ITEM_RECEIVED],
        'start refund',
      );

      const nowIso = new Date().toISOString();
      const due = new Date(nowIso);
      due.setDate(due.getDate() + RETURN_REFUND_SLA_DAYS);

      ret.status = RETURN_STATUS.REFUND_PROCESSING;
      ret.refundProcessingAt = nowIso;
      ret.refundDueAt = due.toISOString();
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.REFUND_PROCESSING,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: note || `Refund processing started. Complete within ${RETURN_REFUND_SLA_DAYS} days.`,
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Refund processing ${ret.id}`,
        message: `Refund of ৳${ret.refundAmount.toLocaleString()} is being processed via ${ret.refundChannel}.`,
      });

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  completeRefund: async (returnId, { actor, note } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/refund`, { note });
    }
    await simulateDelay(160);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      requireTransition(
        ret.status,
        [RETURN_STATUS.ITEM_RECEIVED, RETURN_STATUS.REFUND_PROCESSING, RETURN_STATUS.APPROVED],
        'complete refund',
      );

      const nowIso = new Date().toISOString();
      ret.status = RETURN_STATUS.REFUNDED;
      ret.refundedAt = nowIso;
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.REFUNDED,
        at: nowIso,
        by: actor?.name || 'Admin',
        note: note || `Refunded ৳${ret.refundAmount} via ${ret.refundChannel}.`,
      });

      const ordIdx = draft.orders.findIndex((o) => o.id === ret.orderId);
      if (ordIdx !== -1) {
        draft.orders[ordIdx].refundStatus = REFUND_STATUS.PROCESSED;
        draft.orders[ordIdx].paymentStatus =
          draft.orders[ordIdx].paymentMethod === PAYMENT_METHODS.ONLINE
            ? 'REFUNDED'
            : draft.orders[ordIdx].paymentStatus;
        draft.orders[ordIdx].updatedAt = nowIso;
      }

      // Reverse vendor earnings / hold
      const bySub = {};
      (ret.items || []).forEach((it) => {
        if (!it.suborderId) return;
        if (!bySub[it.suborderId]) bySub[it.suborderId] = { earnings: 0, commission: 0 };
        bySub[it.suborderId].earnings += Number(it.vendorEarnings) || 0;
        bySub[it.suborderId].commission += Number(it.commissionAmount) || 0;
      });

      Object.entries(bySub).forEach(([subId, amounts]) => {
        const sub = draft.suborders.find((s) => s.id === subId);
        if (!sub) return;
        const earn = roundMoney(amounts.earnings);
        if (sub.earningsReleased && sub.vendorId && earn > 0) {
          draft.walletTransactions = draft.walletTransactions || [];
          draft.walletTransactions.unshift({
            id: `wtx-ret-${Date.now()}-${subId}`,
            vendorId: sub.vendorId,
            type: 'DEBIT',
            category: 'RETURN_REFUND',
            amount: earn,
            balanceAfter: null,
            referenceId: ret.id,
            description: `Return refund clawback for ${ret.orderId} / ${subId}`,
            createdAt: nowIso,
          });
        }
        sub.returnHold = false;
        sub.returnHoldReturnId = null;
        sub.vendorEarnings = roundMoney(Math.max(0, (Number(sub.vendorEarnings) || 0) - earn));
        sub.commissionAmount = roundMoney(
          Math.max(0, (Number(sub.commissionAmount) || 0) - roundMoney(amounts.commission)),
        );
      });

      // Restock returned items
      (ret.items || []).forEach((it) => {
        const pIdx = draft.products.findIndex((p) => p.id === it.productId);
        if (pIdx !== -1) {
          draft.products[pIdx].stock = (Number(draft.products[pIdx].stock) || 0) + (Number(it.quantity) || 0);
        }
      });

      pushNotification(draft, {
        userId: ret.customerId,
        title: `Refund completed ${ret.id}`,
        message: `৳${ret.refundAmount.toLocaleString()} refunded via ${ret.refundChannel}.`,
      });
      (ret.items || []).forEach((it) => {
        const vendor = draft.vendors.find((v) => v.id === it.vendorId);
        if (vendor?.userId) {
          pushNotification(draft, {
            userId: vendor.userId,
            title: `Return ${ret.id} refunded`,
            message: `Customer refunded for ${it.productName}. Earnings adjusted.`,
          });
        }
      });

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  cancelByCustomer: async (returnId, { customerId, reason } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/returns/${returnId}/cancel`, { reason });
    }
    await simulateDelay(100);
    let updated = null;

    updateDb((draft) => {
      const idx = (draft.returnRequests || []).findIndex((r) => r.id === returnId);
      if (idx === -1) throw new Error('Return request not found');
      const ret = draft.returnRequests[idx];
      if (ret.customerId !== customerId) throw new Error('Not your return request.');
      requireTransition(ret.status, [RETURN_STATUS.REQUESTED], 'cancel');

      const nowIso = new Date().toISOString();
      ret.status = RETURN_STATUS.CANCELLED;
      ret.updatedAt = nowIso;
      ret.timeline = ret.timeline || [];
      ret.timeline.push({
        status: RETURN_STATUS.CANCELLED,
        at: nowIso,
        by: 'Customer',
        note: reason || 'Cancelled by customer',
      });

      const ordIdx = draft.orders.findIndex((o) => o.id === ret.orderId);
      if (ordIdx !== -1 && draft.orders[ordIdx].refundStatus === REFUND_STATUS.PENDING) {
        draft.orders[ordIdx].refundStatus = REFUND_STATUS.NONE;
      }

      updated = enrichReturn(ret, draft);
      return draft;
    });

    return updated;
  },

  /** Helper for UI eligibility checks */
  canRequestForOrder: async (orderId, customerId) => {
    const db = getDb();
    const order = (db.orders || []).find((o) => o.id === orderId);
    if (!order || order.customerId !== customerId) return { allowed: false, reason: 'Order not found' };
    const open = getOpenReturnForOrder(db.returnRequests || [], orderId);
    if (!canRequestReturn(order, open)) {
      if (order.status !== 'DELIVERED') return { allowed: false, reason: 'Order not delivered yet' };
      if (!isWithinReturnWindow(order.deliveredAt)) {
        return { allowed: false, reason: `Return window (${RETURN_WINDOW_DAYS} days) has expired` };
      }
      if (open) return { allowed: false, reason: `Open return ${open.id} already exists`, openReturn: open };
      return { allowed: false, reason: 'Not eligible' };
    }
    return { allowed: true, openReturn: null };
  },
};

export const isReturnClosed = (status) => CLOSED_STATUSES.includes(status);

import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import {
  COURIER_PROVIDERS,
  ORDER_STATUS,
  PAYMENT_ACCOUNTING,
  PAYMENT_GATEWAYS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PRODUCT_OWNER_TYPE,
  REFUND_STATUS,
  VENDOR_STATUS,
} from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { calculateItemFinancials, canCustomerCancelOrder, computeHoldReleaseDate, isValidStatusTransition, roundMoney } from '@/utils/businessLogic';
import { getEffectivePrice } from '@/utils/formatters';

const deriveParentStatus = (suborders) => {
  if (!suborders.length) return ORDER_STATUS.PENDING;
  const statuses = suborders.map((s) => s.status);
  if (statuses.every((s) => s === ORDER_STATUS.CANCELLED)) return ORDER_STATUS.CANCELLED;
  if (statuses.every((s) => s === ORDER_STATUS.DELIVERED || s === ORDER_STATUS.CANCELLED)) {
    return ORDER_STATUS.DELIVERED;
  }
  const priority = [
    ORDER_STATUS.SHIPPED,
    ORDER_STATUS.PROCESSING,
    ORDER_STATUS.CONFIRMED,
    ORDER_STATUS.PENDING,
  ];
  for (const st of priority) {
    if (statuses.includes(st)) return st;
  }
  return ORDER_STATUS.PENDING;
};

const pushNotice = (draft, { userId, title, message, type = 'ORDER' }) => {
  if (!userId) return;
  const settings = draft.settings || {};
  const channels = ['IN_APP'];
  if (settings.mockNotifyEmail !== false) channels.push('EMAIL_MOCK');
  if (settings.mockNotifySms !== false) channels.push('SMS_MOCK');
  draft.notifications = draft.notifications || [];
  draft.notifications.unshift({
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId,
    title,
    message,
    type,
    channels,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
};
export const orderApi = {
  getAllOrders: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/orders', {
        params: filters
      });
    }
    await simulateDelay(100);
    const db = getDb();
    let list = db.orders.map(o => ({
      ...o,
      suborders: db.suborders.filter(s => s.parentOrderId === o.id)
    }));
    if (filters.customerId) {
      list = list.filter(o => o.customerId === filters.customerId);
    }
    if (filters.status) {
      list = list.filter(o => o.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(o => o.id.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.customerPhone.includes(q));
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  async getOrderById(orderId) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/orders/${orderId}`);
    }
    const orders = await this.getAllOrders();
    const order = orders.find(o => o.id === orderId);
    if (!order) throw new Error('Order not found');
    return order;
  },
  getSuborders: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/suborders', {
        params: filters
      });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = [...db.suborders];
    if (filters.vendorId) {
      list = list.filter(s => s.vendorId === filters.vendorId);
    }
    if (filters.status) {
      list = list.filter(s => s.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(s => s.id.toLowerCase().includes(q) || s.parentOrderId.toLowerCase().includes(q) || s.customerName.toLowerCase().includes(q) || s.sellerName.toLowerCase().includes(q));
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  getSuborderById: async suborderId => {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/suborders/${suborderId}`);
    }
    const db = getDb();
    const sub = db.suborders.find(s => s.id === suborderId);
    if (!sub) throw new Error('Suborder not found');
    return sub;
  },
  placeOrder: async ({
    customer,
    shippingAddress,
    paymentMethod,
    paymentGateway,
    simulatePaymentFail = false,
    items,
    couponCode,
  }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/orders', {
        shippingAddress,
        paymentMethod,
        paymentGateway,
        items,
        couponCode,
      });
    }
    await simulateDelay(240);
    if (!items || !items.length) {
      throw new Error('Your cart is empty.');
    }
    let createdOrder = null;
    updateDb((draft) => {
      const catMap = Object.fromEntries(draft.categories.map((c) => [c.id, c]));
      const vndMap = Object.fromEntries(draft.vendors.map((v) => [v.id, v]));
      const settings = draft.settings;
      const groups = {};
      let parentSubtotal = 0;
      items.forEach((cartItem, idx) => {
        const prodIdx = draft.products.findIndex((p) => p.id === cartItem.productId);
        if (prodIdx === -1) throw new Error(`Product ${cartItem.name} no longer exists.`);
        const prod = draft.products[prodIdx];
        if (prod.ownerType === PRODUCT_OWNER_TYPE.VENDOR) {
          const vendor = vndMap[prod.vendorId];
          if (vendor && [VENDOR_STATUS.SUSPENDED, VENDOR_STATUS.REJECTED].includes(vendor.status)) {
            throw new Error(`${vendor.storeName} is suspended. Remove their items from cart.`);
          }
        }
        if (prod.stock < cartItem.quantity) {
          throw new Error(`Insufficient stock for ${prod.name}. Available: ${prod.stock}`);
        }
        const cat = catMap[prod.categoryId];
        const unitPrice = getEffectivePrice(prod);
        const fin = calculateItemFinancials({
          discountedUnitPrice: unitPrice,
          quantity: cartItem.quantity,
          ownerType: prod.ownerType,
          categoryCommissionRate: cat?.commissionRate || 0,
          isCommissionActive: cat?.isCommissionActive ?? true
        });

        // Deduct inventory
        draft.products[prodIdx].stock -= cartItem.quantity;
        draft.products[prodIdx].soldCount = (draft.products[prodIdx].soldCount || 0) + cartItem.quantity;
        parentSubtotal = roundMoney(parentSubtotal + fin.lineTotal);
        const sellerKey = prod.ownerType === PRODUCT_OWNER_TYPE.PLATFORM ? 'PLATFORM' : prod.vendorId;
        if (!groups[sellerKey]) {
          groups[sellerKey] = {
            ownerType: prod.ownerType,
            vendorId: prod.vendorId,
            items: [],
            subtotal: 0,
            commissionAmount: 0,
            vendorEarnings: 0,
            platformRevenue: 0
          };
        }
        groups[sellerKey].items.push({
          id: `oi-${Date.now()}-${idx}`,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          image: prod.images?.[0],
          variant: cartItem.variant || prod.variants?.[0] || 'Standard',
          categoryId: prod.categoryId,
          categoryName: cat?.name || 'General',
          ownerType: prod.ownerType,
          vendorId: prod.vendorId,
          regularPrice: prod.regularPrice,
          unitPrice,
          quantity: cartItem.quantity,
          ...fin
        });
        groups[sellerKey].subtotal = roundMoney(groups[sellerKey].subtotal + fin.lineTotal);
        groups[sellerKey].commissionAmount = roundMoney(groups[sellerKey].commissionAmount + fin.commissionAmount);
        groups[sellerKey].vendorEarnings = roundMoney(groups[sellerKey].vendorEarnings + fin.vendorEarnings);
        groups[sellerKey].platformRevenue = roundMoney(groups[sellerKey].platformRevenue + fin.platformRevenue);
      });
      let discountTotal = 0;
      if (couponCode) {
        const coupon = draft.coupons.find(c => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.isActive);
        if (coupon && parentSubtotal >= (coupon.minOrderAmount || 0)) {
          if (coupon.discountPercent) {
            discountTotal = Math.min(roundMoney(parentSubtotal * coupon.discountPercent / 100), coupon.maxDiscount || Infinity);
          } else if (coupon.discountFlat) {
            discountTotal = coupon.discountFlat;
          }
        }
      }
      const shippingFee = parentSubtotal >= (settings.freeShippingThreshold || 5000) ? 0 : settings.standardShippingFee || 80;
      const totalAmount = Math.max(0, roundMoney(parentSubtotal - discountTotal + shippingFee));
      const orderNumber = 1031 + draft.orders.length;
      const orderId = `ORD-${orderNumber}`;
      const nowIso = new Date().toISOString();
      const isOnline = paymentMethod === PAYMENT_METHODS.ONLINE;
      const gateway = isOnline
        ? paymentGateway || PAYMENT_GATEWAYS.SSLCOMMERZ
        : PAYMENT_GATEWAYS.COD;
      const accounting = isOnline
        ? PAYMENT_ACCOUNTING.ONLINE_GATEWAY
        : PAYMENT_ACCOUNTING.COD_CASH;

      // Mock gateway: optional forced fail, else ~12% random fail for demo retry path
      let paymentStatus = PAYMENT_STATUS.PENDING;
      let paymentError = null;
      const attempt = {
        at: nowIso,
        gateway,
        outcome: 'PENDING',
      };
      if (isOnline) {
        const fail = Boolean(simulatePaymentFail) || Math.random() < 0.12;
        if (fail) {
          paymentStatus = PAYMENT_STATUS.FAILED;
          paymentError = `Mock ${gateway} payment declined. You can retry.`;
          attempt.outcome = 'FAILED';
          attempt.message = paymentError;
        } else {
          paymentStatus = PAYMENT_STATUS.PAID;
          attempt.outcome = 'PAID';
          attempt.message = `Mock ${gateway} capture successful (placeholder for Stripe/SSLCommerz).`;
        }
      } else {
        attempt.outcome = 'COD_PENDING';
        attempt.message = 'COD — cash to be collected on delivery (separate from gateway ledger).';
      }

      const suborderIds = [];
      Object.values(groups).forEach((grp, gIdx) => {
        const subId = `SUB-${orderNumber}-${gIdx + 1}`;
        suborderIds.push(subId);
        const isVendor = grp.ownerType === PRODUCT_OWNER_TYPE.VENDOR;
        const vendor = isVendor ? vndMap[grp.vendorId] : null;
        const sub = {
          id: subId,
          parentOrderId: orderId,
          customerId: customer.id,
          customerName: shippingAddress.fullName || customer.name,
          customerPhone: shippingAddress.phone || customer.phone,
          shippingAddress: `${shippingAddress.addressLine}, ${shippingAddress.area}, ${shippingAddress.city}`,
          shippingCity: shippingAddress.city,
          ownerType: grp.ownerType,
          vendorId: grp.vendorId,
          sellerName: isVendor ? vendor?.storeName || 'Vendor Store' : 'Pochondo Official',
          items: grp.items,
          subtotal: grp.subtotal,
          commissionAmount: grp.commissionAmount,
          vendorEarnings: grp.vendorEarnings,
          platformRevenue: grp.platformRevenue,
          status: ORDER_STATUS.PENDING,
          paymentMethod,
          paymentGateway: gateway,
          paymentAccounting: accounting,
          paymentStatus,
          refundStatus: REFUND_STATUS.NONE,
          hasDispute: false,
          cancellationReason: null,
          trackingCode: `BM-TRK-${orderNumber}${gIdx + 1}`,
          courierProvider: null,
          courierAwb: null,
          courierAssignedAt: null,
          createdAt: nowIso,
          deliveredAt: null,
          holdReleaseAt: null,
          earningsReleased: false,
          releasedAt: null,
        };
        draft.suborders.unshift(sub);
        if (isVendor && vendor?.userId) {
          pushNotice(draft, {
            userId: vendor.userId,
            title: `New Suborder ${subId}`,
            message: `Received new order from ${sub.customerName} worth ৳${sub.subtotal.toLocaleString()}.`,
          });
        }
      });
      createdOrder = {
        id: orderId,
        customerId: customer.id,
        customerName: shippingAddress.fullName || customer.name,
        customerEmail: customer.email,
        customerPhone: shippingAddress.phone || customer.phone,
        shippingAddress,
        suborderIds,
        subtotal: parentSubtotal,
        shippingFee,
        discountTotal,
        couponCode: couponCode || null,
        totalAmount,
        paymentMethod,
        paymentGateway: gateway,
        paymentAccounting: accounting,
        paymentStatus,
        paymentError,
        paymentAttempts: [attempt],
        refundStatus: REFUND_STATUS.NONE,
        status: ORDER_STATUS.PENDING,
        cancellationReason: null,
        notes: shippingAddress.notes || '',
        createdAt: nowIso,
        deliveredAt: null,
      };
      draft.orders.unshift(createdOrder);
      pushNotice(draft, {
        userId: customer.id,
        title:
          paymentStatus === PAYMENT_STATUS.FAILED
            ? `Payment failed for ${orderId}`
            : `Order ${orderId} Placed`,
        message:
          paymentStatus === PAYMENT_STATUS.FAILED
            ? paymentError
            : `Your order of ৳${totalAmount.toLocaleString()} has been placed (${gateway} / ${accounting}) into ${suborderIds.length} shipment(s).`,
      });
      return draft;
    });
    return createdOrder;
  },

  retryPayment: async (orderId, { simulatePaymentFail = false, paymentGateway } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/orders/${orderId}/retry-payment`, {
        simulatePaymentFail,
        paymentGateway,
      });
    }
    await simulateDelay(200);
    let updated = null;
    updateDb((draft) => {
      const idx = draft.orders.findIndex((o) => o.id === orderId);
      if (idx === -1) throw new Error('Order not found');
      const order = draft.orders[idx];
      if (order.paymentMethod !== PAYMENT_METHODS.ONLINE) {
        throw new Error('Only online orders can retry payment.');
      }
      if (order.paymentStatus === PAYMENT_STATUS.PAID) {
        throw new Error('Payment already completed.');
      }
      if (order.status === ORDER_STATUS.CANCELLED) {
        throw new Error('Cancelled orders cannot be paid.');
      }
      const gateway = paymentGateway || order.paymentGateway || PAYMENT_GATEWAYS.SSLCOMMERZ;
      const nowIso = new Date().toISOString();
      const fail = Boolean(simulatePaymentFail) || Math.random() < 0.15;
      const attempt = {
        at: nowIso,
        gateway,
        outcome: fail ? 'FAILED' : 'PAID',
        message: fail
          ? `Mock ${gateway} retry declined.`
          : `Mock ${gateway} retry successful.`,
      };
      order.paymentAttempts = [...(order.paymentAttempts || []), attempt];
      order.paymentGateway = gateway;
      order.paymentAccounting = PAYMENT_ACCOUNTING.ONLINE_GATEWAY;
      if (fail) {
        order.paymentStatus = PAYMENT_STATUS.FAILED;
        order.paymentError = attempt.message;
      } else {
        order.paymentStatus = PAYMENT_STATUS.PAID;
        order.paymentError = null;
        draft.suborders.forEach((s) => {
          if (s.parentOrderId === orderId) {
            s.paymentStatus = PAYMENT_STATUS.PAID;
            s.paymentGateway = gateway;
          }
        });
      }
      pushNotice(draft, {
        userId: order.customerId,
        title: fail ? `Retry failed ${orderId}` : `Payment received ${orderId}`,
        message: attempt.message,
      });
      updated = order;
      return draft;
    });
    return updated;
  },

  assignCourier: async (suborderId, { courierProvider, courierAwb } = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/suborders/${suborderId}/courier`, {
        courierProvider,
        courierAwb,
      });
    }
    await simulateDelay(120);
    if (!COURIER_PROVIDERS.includes(courierProvider)) {
      throw new Error('Select Pathao, RedX, Steadfast, or Platform Fleet.');
    }
    let updated = null;
    updateDb((draft) => {
      const idx = draft.suborders.findIndex((s) => s.id === suborderId);
      if (idx === -1) throw new Error('Suborder not found');
      const sub = draft.suborders[idx];
      if ([ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED].includes(sub.status)) {
        throw new Error(`Cannot assign courier when status is ${sub.status}.`);
      }
      const nowIso = new Date().toISOString();
      sub.courierProvider = courierProvider;
      sub.courierAwb =
        courierAwb?.trim() ||
        `${courierProvider.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-8)}`;
      sub.courierAssignedAt = nowIso;
      sub.trackingCode = sub.courierAwb;
      updated = sub;
      pushNotice(draft, {
        userId: sub.customerId,
        title: `Courier assigned ${sub.id}`,
        message: `${courierProvider} AWB ${sub.courierAwb} (mock logistics — real API later).`,
      });
      return draft;
    });
    return updated;
  },
  updateSuborderStatus: async (suborderId, nextStatus, reason = '') => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/suborders/${suborderId}/status`, {
        status: nextStatus,
        reason,
      });
    }
    await simulateDelay(150);
    let updatedSub = null;
    updateDb((draft) => {
      const idx = draft.suborders.findIndex((s) => s.id === suborderId);
      if (idx === -1) throw new Error('Suborder not found');
      const current = draft.suborders[idx];
      if (!isValidStatusTransition(current.status, nextStatus)) {
        throw new Error(`Invalid status transition from ${current.status} to ${nextStatus}.`);
      }
      const parent = draft.orders.find((o) => o.id === current.parentOrderId);
      if (
        parent?.paymentMethod === PAYMENT_METHODS.ONLINE &&
        parent?.paymentStatus === PAYMENT_STATUS.FAILED &&
        nextStatus !== ORDER_STATUS.CANCELLED
      ) {
        throw new Error('Online payment failed — customer must retry payment before fulfillment.');
      }
      if (current.vendorSuspendedHold && nextStatus !== ORDER_STATUS.CANCELLED) {
        throw new Error('Vendor is suspended — fulfillment is on hold until admin reactivates the store.');
      }
      if (nextStatus === ORDER_STATUS.SHIPPED && !current.courierProvider) {
        throw new Error('Assign a courier (Pathao / RedX / Steadfast / Platform Fleet) before shipping.');
      }
      const nowIso = new Date().toISOString();
      current.status = nextStatus;
      if (nextStatus === ORDER_STATUS.CANCELLED) {
        current.cancellationReason = reason || 'Cancelled by seller/admin';
        current.items.forEach((item) => {
          const pIdx = draft.products.findIndex((p) => p.id === item.productId);
          if (pIdx !== -1) draft.products[pIdx].stock += item.quantity;
        });
        if (current.paymentStatus === PAYMENT_STATUS.PAID) {
          current.paymentStatus = PAYMENT_STATUS.REFUNDED;
          current.refundStatus = REFUND_STATUS.PROCESSED;
        }
      }
      if (nextStatus === ORDER_STATUS.DELIVERED) {
        current.deliveredAt = nowIso;
        // COD cash collected at door — separate ledger from online gateway
        current.paymentStatus = PAYMENT_STATUS.PAID;
        if (current.paymentMethod === PAYMENT_METHODS.COD) {
          current.paymentAccounting = PAYMENT_ACCOUNTING.COD_CASH;
          current.codCollectedAt = nowIso;
        }
        if (current.ownerType === PRODUCT_OWNER_TYPE.VENDOR) {
          current.holdReleaseAt = computeHoldReleaseDate(nowIso);
        }
      }
      updatedSub = current;

      const pIdx = draft.orders.findIndex((o) => o.id === current.parentOrderId);
      if (pIdx !== -1) {
        const siblings = draft.suborders.filter((s) => s.parentOrderId === current.parentOrderId);
        draft.orders[pIdx].status = deriveParentStatus(siblings);
        if (draft.orders[pIdx].status === ORDER_STATUS.DELIVERED) {
          draft.orders[pIdx].deliveredAt = nowIso;
          draft.orders[pIdx].paymentStatus = PAYMENT_STATUS.PAID;
          if (draft.orders[pIdx].paymentMethod === PAYMENT_METHODS.COD) {
            draft.orders[pIdx].paymentAccounting = PAYMENT_ACCOUNTING.COD_CASH;
            draft.orders[pIdx].codCollectedAt = nowIso;
          }
        }
      }

      pushNotice(draft, {
        userId: current.customerId,
        title: `Shipment ${current.id} ${nextStatus}`,
        message: `Your items from ${current.sellerName} are now ${nextStatus}${
          current.courierProvider ? ` via ${current.courierProvider}` : ''
        }.`,
      });

      if (current.ownerType === PRODUCT_OWNER_TYPE.VENDOR && current.vendorId) {
        const vendor = draft.vendors.find((v) => v.id === current.vendorId);
        if (vendor?.userId) {
          pushNotice(draft, {
            userId: vendor.userId,
            title: `Suborder ${current.id} → ${nextStatus}`,
            message: reason || `Fulfillment updated for ${current.customerName}.`,
          });
        }
      }
      return draft;
    });
    return updatedSub;
  },

  cancelOrderByCustomer: async (orderId, reason) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/orders/${orderId}/cancel`, { reason });
    }
    await simulateDelay(160);
    if (!reason || !reason.trim()) {
      throw new Error('A cancellation reason is required.');
    }
    let cancelledOrder = null;
    updateDb((draft) => {
      const oIdx = draft.orders.findIndex((o) => o.id === orderId);
      if (oIdx === -1) throw new Error('Order not found');
      const order = draft.orders[oIdx];
      if (!canCustomerCancelOrder(order.status)) {
        throw new Error(
          `Orders in ${order.status} status cannot be cancelled. Cancellation is only allowed before processing begins.`,
        );
      }
      order.status = ORDER_STATUS.CANCELLED;
      order.cancellationReason = reason.trim();
      if (order.paymentStatus === PAYMENT_STATUS.PAID) {
        order.paymentStatus = PAYMENT_STATUS.REFUNDED;
        order.refundStatus = REFUND_STATUS.PROCESSED;
      }
      const vendorIds = new Set();
      draft.suborders.forEach((sub) => {
        if (sub.parentOrderId === orderId && canCustomerCancelOrder(sub.status)) {
          sub.status = ORDER_STATUS.CANCELLED;
          sub.cancellationReason = reason.trim();
          if (sub.paymentStatus === PAYMENT_STATUS.PAID) {
            sub.paymentStatus = PAYMENT_STATUS.REFUNDED;
            sub.refundStatus = REFUND_STATUS.PROCESSED;
          }
          if (sub.vendorId) vendorIds.add(sub.vendorId);
          sub.items.forEach((item) => {
            const pIdx = draft.products.findIndex((p) => p.id === item.productId);
            if (pIdx !== -1) draft.products[pIdx].stock += item.quantity;
          });
        }
      });
      pushNotice(draft, {
        userId: order.customerId,
        title: `Order ${orderId} cancelled`,
        message: reason.trim(),
      });
      vendorIds.forEach((vid) => {
        const vendor = draft.vendors.find((v) => v.id === vid);
        if (vendor?.userId) {
          pushNotice(draft, {
            userId: vendor.userId,
            title: `Order ${orderId} cancelled by customer`,
            message: reason.trim(),
          });
        }
      });
      cancelledOrder = order;
      return draft;
    });
    return cancelledOrder;
  },

  toggleSuborderDispute: async (suborderId, hasDispute) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/suborders/${suborderId}/dispute`, { hasDispute });
    }
    await simulateDelay(120);
    updateDb((draft) => {
      const idx = draft.suborders.findIndex((s) => s.id === suborderId);
      if (idx === -1) throw new Error('Suborder not found');
      draft.suborders[idx].hasDispute = hasDispute;
      draft.suborders[idx].refundStatus = hasDispute ? REFUND_STATUS.PENDING : REFUND_STATUS.NONE;
      return draft;
    });
    return { success: true };
  },
};

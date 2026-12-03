import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import {
  ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
  PRODUCT_OWNER_TYPE,
  REFUND_STATUS,
} from '@/constants/orderStatus';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import {
  calculateItemFinancials,
  canCustomerCancelOrder,
  computeHoldReleaseDate,
  isValidStatusTransition,
  roundMoney,
} from '@/utils/businessLogic';
import { getEffectivePrice } from '@/utils/formatters';

function deriveParentStatus(suborders) {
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
}

export const orderApi = {
  async getAllOrders(filters = {}) {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/orders', { params: filters });
    }
    await simulateDelay(100);
    const db = getDb();
    let list = db.orders.map((o) => ({
      ...o,
      suborders: db.suborders.filter((s) => s.parentOrderId === o.id),
    }));

    if (filters.customerId) {
      list = list.filter((o) => o.customerId === filters.customerId);
    }
    if (filters.status) {
      list = list.filter((o) => o.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.includes(q)
      );
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getOrderById(orderId) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/orders/${orderId}`);
    }
    const orders = await this.getAllOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) throw new Error('Order not found');
    return order;
  },

  async getSuborders(filters = {}) {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/suborders', { params: filters });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = [...db.suborders];
    if (filters.vendorId) {
      list = list.filter((s) => s.vendorId === filters.vendorId);
    }
    if (filters.status) {
      list = list.filter((s) => s.status === filters.status);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.id.toLowerCase().includes(q) ||
          s.parentOrderId.toLowerCase().includes(q) ||
          s.customerName.toLowerCase().includes(q) ||
          s.sellerName.toLowerCase().includes(q)
      );
    }
    return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },

  async getSuborderById(suborderId) {
    if (!USE_MOCK_API) {
      return axiosInstance.get(`/suborders/${suborderId}`);
    }
    const db = getDb();
    const sub = db.suborders.find((s) => s.id === suborderId);
    if (!sub) throw new Error('Suborder not found');
    return sub;
  },

  async placeOrder({ customer, shippingAddress, paymentMethod, items, couponCode }) {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/orders', {
        shippingAddress,
        paymentMethod,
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
          isCommissionActive: cat?.isCommissionActive ?? true,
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
            platformRevenue: 0,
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
          ...fin,
        });
        groups[sellerKey].subtotal = roundMoney(groups[sellerKey].subtotal + fin.lineTotal);
        groups[sellerKey].commissionAmount = roundMoney(
          groups[sellerKey].commissionAmount + fin.commissionAmount
        );
        groups[sellerKey].vendorEarnings = roundMoney(
          groups[sellerKey].vendorEarnings + fin.vendorEarnings
        );
        groups[sellerKey].platformRevenue = roundMoney(
          groups[sellerKey].platformRevenue + fin.platformRevenue
        );
      });

      let discountTotal = 0;
      if (couponCode) {
        const coupon = draft.coupons.find(
          (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase() && c.isActive
        );
        if (coupon && parentSubtotal >= (coupon.minOrderAmount || 0)) {
          if (coupon.discountPercent) {
            discountTotal = Math.min(
              roundMoney((parentSubtotal * coupon.discountPercent) / 100),
              coupon.maxDiscount || Infinity
            );
          } else if (coupon.discountFlat) {
            discountTotal = coupon.discountFlat;
          }
        }
      }

      const shippingFee =
        parentSubtotal >= (settings.freeShippingThreshold || 5000)
          ? 0
          : settings.standardShippingFee || 80;
      const totalAmount = Math.max(0, roundMoney(parentSubtotal - discountTotal + shippingFee));

      const orderNumber = 1031 + draft.orders.length;
      const orderId = `ORD-${orderNumber}`;
      const nowIso = new Date().toISOString();
      const paymentStatus =
        paymentMethod === PAYMENT_METHODS.ONLINE ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.PENDING;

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
          sellerName: isVendor ? vendor?.storeName || 'Vendor Store' : 'BanglaMart Official',
          items: grp.items,
          subtotal: grp.subtotal,
          commissionAmount: grp.commissionAmount,
          vendorEarnings: grp.vendorEarnings,
          platformRevenue: grp.platformRevenue,
          status: ORDER_STATUS.PENDING,
          paymentMethod,
          paymentStatus,
          refundStatus: REFUND_STATUS.NONE,
          hasDispute: false,
          cancellationReason: null,
          trackingCode: `BM-TRK-${orderNumber}${gIdx + 1}`,
          createdAt: nowIso,
          deliveredAt: null,
          holdReleaseAt: null,
          earningsReleased: false,
          releasedAt: null,
        };
        draft.suborders.unshift(sub);

        if (isVendor && vendor?.userId) {
          draft.notifications.unshift({
            id: `ntf-ord-${Date.now()}-${gIdx}`,
            userId: vendor.userId,
            title: `New Suborder ${subId}`,
            message: `Received new order from ${sub.customerName} worth ৳${sub.subtotal.toLocaleString()}.`,
            type: 'ORDER',
            isRead: false,
            createdAt: nowIso,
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
        paymentStatus,
        refundStatus: REFUND_STATUS.NONE,
        status: ORDER_STATUS.PENDING,
        cancellationReason: null,
        notes: shippingAddress.notes || '',
        createdAt: nowIso,
        deliveredAt: null,
      };
      draft.orders.unshift(createdOrder);

      draft.notifications.unshift({
        id: `ntf-cust-${Date.now()}`,
        userId: customer.id,
        title: `Order ${orderId} Placed`,
        message: `Your order of ৳${totalAmount.toLocaleString()} has been placed and split into ${suborderIds.length} shipment(s).`,
        type: 'ORDER',
        isRead: false,
        createdAt: nowIso,
      });

      return draft;
    });

    return createdOrder;
  },

  async updateSuborderStatus(suborderId, nextStatus, reason = '') {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/suborders/${suborderId}/status`, { status: nextStatus, reason });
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

      const nowIso = new Date().toISOString();
      current.status = nextStatus;

      if (nextStatus === ORDER_STATUS.CANCELLED) {
        current.cancellationReason = reason || 'Cancelled by seller/admin';
        // Restore inventory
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
        current.paymentStatus = PAYMENT_STATUS.PAID;
        if (current.ownerType === PRODUCT_OWNER_TYPE.VENDOR) {
          current.holdReleaseAt = computeHoldReleaseDate(nowIso);
        }
      }

      updatedSub = current;

      // Sync parent order status
      const pIdx = draft.orders.findIndex((o) => o.id === current.parentOrderId);
      if (pIdx !== -1) {
        const siblings = draft.suborders.filter((s) => s.parentOrderId === current.parentOrderId);
        draft.orders[pIdx].status = deriveParentStatus(siblings);
        if (draft.orders[pIdx].status === ORDER_STATUS.DELIVERED) {
          draft.orders[pIdx].deliveredAt = nowIso;
          draft.orders[pIdx].paymentStatus = PAYMENT_STATUS.PAID;
        }
      }

      draft.notifications.unshift({
        id: `ntf-sub-${Date.now()}`,
        userId: current.customerId,
        title: `Shipment ${current.id} ${nextStatus}`,
        message: `Your items from ${current.sellerName} are now ${nextStatus}.`,
        type: 'ORDER',
        isRead: false,
        createdAt: nowIso,
      });

      return draft;
    });
    return updatedSub;
  },

  async cancelOrderByCustomer(orderId, reason) {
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
          `Orders in ${order.status} status cannot be cancelled. Cancellation is only allowed before processing begins.`
        );
      }

      order.status = ORDER_STATUS.CANCELLED;
      order.cancellationReason = reason.trim();
      if (order.paymentStatus === PAYMENT_STATUS.PAID) {
        order.paymentStatus = PAYMENT_STATUS.REFUNDED;
        order.refundStatus = REFUND_STATUS.PROCESSED;
      }

      draft.suborders.forEach((sub) => {
        if (sub.parentOrderId === orderId && canCustomerCancelOrder(sub.status)) {
          sub.status = ORDER_STATUS.CANCELLED;
          sub.cancellationReason = reason.trim();
          if (sub.paymentStatus === PAYMENT_STATUS.PAID) {
            sub.paymentStatus = PAYMENT_STATUS.REFUNDED;
            sub.refundStatus = REFUND_STATUS.PROCESSED;
          }
          sub.items.forEach((item) => {
            const pIdx = draft.products.findIndex((p) => p.id === item.productId);
            if (pIdx !== -1) draft.products[pIdx].stock += item.quantity;
          });
        }
      });

      cancelledOrder = order;
      return draft;
    });
    return cancelledOrder;
  },

  async toggleSuborderDispute(suborderId, hasDispute) {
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

import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
export const notificationApi = {
  getForUser: async userId => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/notifications');
    }
    await simulateDelay(70);
    const db = getDb();
    return db.notifications.filter(n => n.userId === userId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  markAsRead: async notificationId => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/notifications/${notificationId}/read`);
    }
    updateDb(draft => {
      const idx = draft.notifications.findIndex(n => n.id === notificationId);
      if (idx !== -1) draft.notifications[idx].isRead = true;
      return draft;
    });
    return {
      success: true
    };
  },
  markAllRead: async userId => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/notifications/read-all');
    }
    updateDb(draft => {
      draft.notifications.forEach(n => {
        if (n.userId === userId) n.isRead = true;
      });
      return draft;
    });
    return {
      success: true
    };
  }
};
export const stockAlertApi = {
  getForCustomer: async customerId => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/stock-alerts');
    }
    await simulateDelay(70);
    const db = getDb();
    const prodMap = Object.fromEntries(db.products.map(p => [p.id, p]));
    return db.stockAlerts.filter(a => a.customerId === customerId).map(a => ({
      ...a,
      product: prodMap[a.productId] || null
    })).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  },
  subscribe: async (customerId, product) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/stock-alerts', {
        productId: product.id
      });
    }
    await simulateDelay(110);
    const db = getDb();
    const exists = db.stockAlerts.some(a => a.customerId === customerId && a.productId === product.id && !a.notified);
    if (exists) {
      return {
        alreadySubscribed: true
      };
    }
    const newAlert = {
      id: `sa-${Date.now()}`,
      customerId,
      productId: product.id,
      productName: product.name,
      notified: false,
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.stockAlerts.unshift(newAlert);
      return draft;
    });
    return newAlert;
  },
  remove: async alertId => {
    if (!USE_MOCK_API) {
      return axiosInstance.delete(`/stock-alerts/${alertId}`);
    }
    updateDb(draft => {
      draft.stockAlerts = draft.stockAlerts.filter(a => a.id !== alertId);
      return draft;
    });
    return {
      success: true
    };
  }
};

import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { roundMoney } from '@/utils/businessLogic';
export const customerApi = {
  getAll: async (filters = {}) => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/customers', {
        params: filters
      });
    }
    await simulateDelay(90);
    const db = getDb();
    let list = db.customers.map(c => {
      const custOrders = db.orders.filter(o => o.customerId === c.id);
      const totalSpent = roundMoney(custOrders.filter(o => o.status !== 'CANCELLED').reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0));
      return {
        ...c,
        orderCount: custOrders.length,
        totalSpent
      };
    });
    if (filters.status === 'BLOCKED') {
      list = list.filter(c => c.isBlocked);
    } else if (filters.status === 'ACTIVE') {
      list = list.filter(c => !c.isBlocked);
    }
    if (filters.city) {
      list = list.filter(c => c.city === filters.city);
    }
    if (filters.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(c => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.phone.includes(q) || c.city.toLowerCase().includes(q));
    }
    return list;
  },
  toggleBlock: async (customerId, isBlocked) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/customers/${customerId}/block`, {
        isBlocked
      });
    }
    await simulateDelay(130);
    let updated = null;
    updateDb(draft => {
      const idx = draft.customers.findIndex(c => c.id === customerId);
      if (idx !== -1) {
        draft.customers[idx].isBlocked = isBlocked;
        draft.customers[idx].isActive = !isBlocked;
        updated = draft.customers[idx];
      }
      const uIdx = draft.users.findIndex(u => u.id === customerId);
      if (uIdx !== -1) {
        draft.users[uIdx].isBlocked = isBlocked;
        draft.users[uIdx].isActive = !isBlocked;
      }
      return draft;
    });
    return updated;
  },
  saveAddress: async (customerId, address) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post(`/customers/${customerId}/addresses`, address);
    }
    await simulateDelay(120);
    let addresses = [];
    updateDb(draft => {
      const updateTarget = arr => {
        const idx = arr.findIndex(c => c.id === customerId);
        if (idx === -1) return;
        const list = arr[idx].addresses || [];
        const newAddr = {
          ...address,
          id: address.id || `addr-${Date.now()}`
        };
        const nextList = newAddr.isDefault ? list.map(a => ({
          ...a,
          isDefault: false
        })) : [...list];
        const existingIdx = nextList.findIndex(a => a.id === newAddr.id);
        if (existingIdx !== -1) nextList[existingIdx] = newAddr;else nextList.push(newAddr);
        arr[idx].addresses = nextList;
        addresses = nextList;
      };
      updateTarget(draft.customers);
      updateTarget(draft.users);
      return draft;
    });
    return addresses;
  },
  deleteAddress: async (customerId, addressId) => {
    if (!USE_MOCK_API) {
      return axiosInstance.delete(`/customers/${customerId}/addresses/${addressId}`);
    }
    await simulateDelay(100);
    updateDb(draft => {
      [draft.customers, draft.users].forEach(arr => {
        const idx = arr.findIndex(c => c.id === customerId);
        if (idx !== -1 && arr[idx].addresses) {
          arr[idx].addresses = arr[idx].addresses.filter(a => a.id !== addressId);
        }
      });
      return draft;
    });
    return {
      success: true
    };
  }
};

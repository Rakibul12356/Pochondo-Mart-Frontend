import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ROLES } from '@/constants/roles';
import { DEMO_PASSWORD } from '@/mocks/seedData';
import { getDb, resetDemoDatabase, simulateDelay, updateDb } from '@/mocks/mockDb';
export const adminApi = {
  getAdmins: async () => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/super-admin/admins');
    }
    await simulateDelay(80);
    const db = getDb();
    return db.users.filter(u => u.role === ROLES.ADMIN);
  },
  createAdmin: async (payload, actorName = 'Super Admin') => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/super-admin/admins', payload);
    }
    await simulateDelay(140);
    const db = getDb();
    if (db.users.some(u => u.email.toLowerCase() === payload.email.toLowerCase())) {
      throw new Error('Email already exists.');
    }
    const newAdmin = {
      id: `usr-admin-${Date.now()}`,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      department: payload.department,
      role: ROLES.ADMIN,
      isActive: payload.isActive ?? true,
      permissions: payload.permissions || [],
      password: DEMO_PASSWORD,
      city: 'Dhaka',
      address: 'Dhaka HQ',
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.users.push(newAdmin);
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorName,
        actorRole: ROLES.SUPER_ADMIN,
        action: `Created Admin account for ${payload.name} (${payload.email})`,
        module: 'Admins',
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return newAdmin;
  },
  updateAdmin: async (adminId, updates, actorName = 'Super Admin') => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch(`/super-admin/admins/${adminId}`, updates);
    }
    await simulateDelay(140);
    let updated = null;
    updateDb(draft => {
      const idx = draft.users.findIndex(u => u.id === adminId && u.role === ROLES.ADMIN);
      if (idx === -1) throw new Error('Admin account not found');
      draft.users[idx] = {
        ...draft.users[idx],
        ...updates
      };
      updated = draft.users[idx];
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorName,
        actorRole: ROLES.SUPER_ADMIN,
        action: `Updated Admin ${updated.name} (active: ${updated.isActive}, permissions: ${updated.permissions?.length || 0})`,
        module: 'Roles & Permissions',
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return updated;
  },
  getCoupons: async () => {
    if (!USE_MOCK_API) return axiosInstance.get('/coupons');
    await simulateDelay(70);
    return getDb().coupons;
  },
  createCoupon: async payload => {
    if (!USE_MOCK_API) return axiosInstance.post('/coupons', payload);
    await simulateDelay(120);
    const coupon = {
      id: `cpn-${Date.now()}`,
      code: payload.code.toUpperCase().trim(),
      discountPercent: payload.discountPercent ? Number(payload.discountPercent) : null,
      discountFlat: payload.discountFlat ? Number(payload.discountFlat) : null,
      maxDiscount: payload.maxDiscount ? Number(payload.maxDiscount) : null,
      minOrderAmount: Number(payload.minOrderAmount) || 0,
      isActive: true,
      expiresAt: payload.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString()
    };
    updateDb(draft => {
      draft.coupons.unshift(coupon);
      return draft;
    });
    return coupon;
  },
  toggleCoupon: async couponId => {
    if (!USE_MOCK_API) return axiosInstance.patch(`/coupons/${couponId}/toggle`);
    updateDb(draft => {
      const idx = draft.coupons.findIndex(c => c.id === couponId);
      if (idx !== -1) draft.coupons[idx].isActive = !draft.coupons[idx].isActive;
      return draft;
    });
    return {
      success: true
    };
  },
  getAuditLogs: async () => {
    if (!USE_MOCK_API) return axiosInstance.get('/super-admin/audit-logs');
    await simulateDelay(70);
    return getDb().auditLogs;
  },
  getSettings: async () => {
    if (!USE_MOCK_API) return axiosInstance.get('/settings');
    await simulateDelay(60);
    return getDb().settings;
  },
  updateSettings: async (updates, actorName = 'Super Admin') => {
    if (!USE_MOCK_API) return axiosInstance.patch('/settings', updates);
    await simulateDelay(120);
    let next = null;
    updateDb(draft => {
      draft.settings = {
        ...draft.settings,
        ...updates
      };
      next = draft.settings;
      draft.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        actorName,
        actorRole: ROLES.SUPER_ADMIN,
        action: 'Updated marketplace system & website settings',
        module: 'Settings',
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return next;
  },
  resetDemoData: async () => {
    await simulateDelay(150);
    return resetDemoDatabase();
  }
};

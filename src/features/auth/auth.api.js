import axiosInstance, { USE_MOCK_API } from '@/api/axiosInstance';
import { ROLES } from '@/constants/roles';
import { VENDOR_STATUS } from '@/constants/orderStatus';
import { DEMO_PASSWORD } from '@/mocks/seedData';
import { getDb, simulateDelay, updateDb } from '@/mocks/mockDb';
import { slugify } from '@/utils/formatters';
export const authApi = {
  login: async ({
    email,
    password
  }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/auth/login', {
        email,
        password
      });
    }
    await simulateDelay(180);
    const db = getDb();
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = db.users.find(u => u.email.toLowerCase() === normalizedEmail);
    if (!user) {
      throw new Error('No account found with this email address.');
    }
    const validPassword = user.password ? user.password === password : password === DEMO_PASSWORD;
    if (!validPassword) {
      throw new Error('Incorrect email or password.');
    }
    if (!user.isActive || user.isBlocked) {
      throw new Error('Your account has been deactivated or blocked. Contact support.');
    }
    let vendorProfile = null;
    if (user.role === ROLES.VENDOR) {
      vendorProfile = db.vendors.find(v => v.userId === user.id || v.id === user.vendorId) || null;
    }
    return {
      user: {
        ...user,
        vendorProfile
      },
      accessToken: `demo-jwt-${user.role.toLowerCase()}-${user.id}`
    };
  },
  registerCustomer: async payload => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/auth/register/customer', payload);
    }
    await simulateDelay(200);
    const db = getDb();
    const exists = db.users.some(u => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const id = `usr-cust-${Date.now()}`;
    const newCustomer = {
      id,
      name: payload.name,
      email: payload.email,
      phone: payload.phone,
      role: ROLES.CUSTOMER,
      city: payload.city,
      address: payload.address,
      password: payload.password,
      isActive: true,
      isBlocked: false,
      addresses: [{
        id: `addr-${Date.now()}`,
        label: 'Home',
        recipientName: payload.name,
        phone: payload.phone,
        city: payload.city,
        area: `${payload.city} Sadar`,
        addressLine: payload.address,
        isDefault: true
      }],
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.users.push(newCustomer);
      draft.customers.push(newCustomer);
      return draft;
    });
    return {
      user: newCustomer,
      accessToken: `demo-jwt-customer-${id}`
    };
  },
  registerVendor: async payload => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/auth/register/vendor', payload);
    }
    await simulateDelay(220);
    const db = getDb();
    const exists = db.users.some(u => u.email.toLowerCase() === payload.email.toLowerCase());
    if (exists) {
      throw new Error('An account with this email already exists.');
    }
    const userId = `usr-vendor-${Date.now()}`;
    const vendorId = `vnd-${Date.now()}`;
    const newVendor = {
      id: vendorId,
      userId,
      ownerName: payload.ownerName,
      email: payload.email,
      phone: payload.phone,
      storeName: payload.storeName,
      slug: slugify(payload.storeName),
      city: payload.city,
      address: payload.businessAddress,
      tradeLicense: payload.tradeLicense,
      status: VENDOR_STATUS.PENDING,
      rating: 0,
      totalReviews: 0,
      description: payload.description,
      payoutInfo: {
        method: 'bKash',
        accountNumber: payload.phone,
        accountName: payload.ownerName
      },
      payoutMethods: [
        {
          id: `pm-${vendorId}-1`,
          method: 'bKash',
          accountNumber: payload.phone,
          accountName: payload.ownerName,
          bankName: '',
          label: 'Primary bKash',
          isDefault: true,
        },
      ],
      joinedAt: new Date().toISOString()
    };
    const newUser = {
      id: userId,
      vendorId,
      name: payload.ownerName,
      email: payload.email,
      phone: payload.phone,
      role: ROLES.VENDOR,
      password: payload.password,
      isActive: true,
      city: payload.city,
      address: payload.businessAddress,
      createdAt: new Date().toISOString()
    };
    updateDb(draft => {
      draft.users.push(newUser);
      draft.vendors.push(newVendor);
      draft.notifications.unshift({
        id: `ntf-${Date.now()}`,
        userId: 'usr-admin-1',
        title: 'New Vendor Application',
        message: `${payload.storeName} applied to become a vendor.`,
        type: 'VENDOR',
        isRead: false,
        createdAt: new Date().toISOString()
      });
      return draft;
    });
    return {
      user: {
        ...newUser,
        vendorProfile: newVendor
      },
      accessToken: `demo-jwt-vendor-${userId}`
    };
  },
  refreshProfile: async userId => {
    if (!USE_MOCK_API) {
      return axiosInstance.get('/auth/me');
    }
    const db = getDb();
    const user = db.users.find(u => u.id === userId);
    if (!user) return null;
    const vendorProfile = user.role === ROLES.VENDOR ? db.vendors.find(v => v.userId === user.id || v.id === user.vendorId) || null : null;
    return {
      ...user,
      vendorProfile
    };
  },
  updateProfile: async (userId, updates) => {
    if (!USE_MOCK_API) {
      return axiosInstance.patch('/auth/profile', updates);
    }
    await simulateDelay(150);
    let updatedUser = null;
    updateDb(draft => {
      const idx = draft.users.findIndex(u => u.id === userId);
      if (idx !== -1) {
        draft.users[idx] = {
          ...draft.users[idx],
          ...updates
        };
        updatedUser = draft.users[idx];
      }
      const cIdx = draft.customers.findIndex(c => c.id === userId);
      if (cIdx !== -1) {
        draft.customers[cIdx] = {
          ...draft.customers[cIdx],
          ...updates
        };
      }
      return draft;
    });
    return updatedUser;
  },
  changePassword: async (userId, {
    currentPassword,
    newPassword
  }) => {
    if (!USE_MOCK_API) {
      return axiosInstance.post('/auth/change-password', {
        currentPassword,
        newPassword
      });
    }
    await simulateDelay(160);
    const db = getDb();
    const user = db.users.find(u => u.id === userId);
    if (!user) throw new Error('User not found.');
    const matches = user.password ? user.password === currentPassword : currentPassword === DEMO_PASSWORD;
    if (!matches) throw new Error('Current password is incorrect.');
    updateDb(draft => {
      const idx = draft.users.findIndex(u => u.id === userId);
      if (idx !== -1) draft.users[idx].password = newPassword;
      return draft;
    });
    return {
      success: true
    };
  }
};

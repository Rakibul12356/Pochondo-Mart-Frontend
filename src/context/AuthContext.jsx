import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '@/features/auth/auth.api';
import { ROLES } from '@/constants/roles';
import { adminApi } from '@/features/admin/admin.api';

const SESSION_KEY = 'bm_auth_session';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw).user || null;
    } catch {
      return null;
    }
    return null;
  });

  const [isInitializing, setIsInitializing] = useState(true);

  const persistSession = useCallback((userData, accessToken) => {
    setUser(userData);
    if (userData) {
      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ user: userData, accessToken: accessToken || 'demo-jwt-token' })
      );
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!user?.id) return null;
    const fresh = await authApi.refreshProfile(user.id);
    if (fresh) {
      const raw = localStorage.getItem(SESSION_KEY);
      const token = raw ? JSON.parse(raw).accessToken : 'demo-jwt-token';
      persistSession(fresh, token);
    }
    return fresh;
  }, [user?.id, persistSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (user?.id) {
        try {
          const fresh = await authApi.refreshProfile(user.id);
          if (active && fresh) {
            const raw = localStorage.getItem(SESSION_KEY);
            const token = raw ? JSON.parse(raw).accessToken : 'demo-jwt-token';
            persistSession(fresh, token);
          }
        } catch {
          // Ignore refresh failures
        }
      }
      if (active) setIsInitializing(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession]
  );

  const registerCustomer = useCallback(
    async (payload) => {
      const res = await authApi.registerCustomer(payload);
      persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession]
  );

  const registerVendor = useCallback(
    async (payload) => {
      const res = await authApi.registerVendor(payload);
      persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession]
  );

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === ROLES.SUPER_ADMIN) return true;
      if (user.role === ROLES.ADMIN) {
        return Array.isArray(user.permissions) && user.permissions.includes(permission);
      }
      return false;
    },
    [user]
  );

  const resetDemoData = useCallback(async () => {
    await adminApi.resetDemoData();
    if (user?.id) {
      await refreshUser();
    }
  }, [user?.id, refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user?.role || null,
        isAuthenticated: Boolean(user),
        isInitializing,
        login,
        logout,
        registerCustomer,
        registerVendor,
        refreshUser,
        hasPermission,
        resetDemoData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

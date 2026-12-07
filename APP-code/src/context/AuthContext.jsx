import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authApi } from '@/features/auth/auth.api';
import { ROLES } from '@/constants/roles';
import { adminApi } from '@/features/admin/admin.api';
import { initDb } from '@/mocks/mockDb';

const SESSION_KEY = 'bm_auth_session';
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);

  const persistSession = useCallback(async (userData, accessToken) => {
    setUser(userData);
    if (userData) {
      await AsyncStorage.setItem(
        SESSION_KEY,
        JSON.stringify({ user: userData, accessToken: accessToken || 'demo-jwt-token' }),
      );
    } else {
      await AsyncStorage.removeItem(SESSION_KEY);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!user?.id) return null;
    const fresh = await authApi.refreshProfile(user.id);
    if (fresh) {
      const raw = await AsyncStorage.getItem(SESSION_KEY);
      const token = raw ? JSON.parse(raw).accessToken : 'demo-jwt-token';
      await persistSession(fresh, token);
    }
    return fresh;
  }, [user?.id, persistSession]);

  useEffect(() => {
    let active = true;
    (async () => {
      await initDb();
      try {
        const raw = await AsyncStorage.getItem(SESSION_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw);
          if (parsed?.user?.id) {
            const fresh = await authApi.refreshProfile(parsed.user.id);
            if (active) await persistSession(fresh || parsed.user, parsed.accessToken);
          }
        }
      } catch {
        // ignore
      }
      if (active) setIsInitializing(false);
    })();
    return () => {
      active = false;
    };
  }, [persistSession]);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      await persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession],
  );

  const registerCustomer = useCallback(
    async (payload) => {
      const res = await authApi.registerCustomer(payload);
      await persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession],
  );

  const registerVendor = useCallback(
    async (payload) => {
      const res = await authApi.registerVendor(payload);
      await persistSession(res.user, res.accessToken);
      return res.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    persistSession(null, null);
  }, [persistSession]);

  const hasPermission = useCallback(
    (permission) => {
      if (!user) return false;
      if (user.role === ROLES.SUPER_ADMIN) return true;
      if (user.role !== ROLES.ADMIN) return false;
      return (user.permissions || []).includes(permission);
    },
    [user],
  );

  const resetDemo = useCallback(async () => {
    await adminApi.resetDemoData();
    await persistSession(null, null);
  }, [persistSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        login,
        logout,
        registerCustomer,
        registerVendor,
        refreshUser,
        hasPermission,
        resetDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

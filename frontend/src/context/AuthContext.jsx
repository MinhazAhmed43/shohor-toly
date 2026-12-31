import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import apiClient, {
  setAccessToken,
  registerSessionInvalidatedHandler
} from '../api/apiClient';

const AuthContext = createContext(null);

// The refresh token works only once, so two calls at the same time must share one request
// (React StrictMode runs effects twice in development)
let refreshing = null;
const refreshOnce = () => {
  refreshing ||= apiClient.post('/auth/refresh').finally(() => { refreshing = null; });
  return refreshing;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    setAccessToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    registerSessionInvalidatedHandler(clearAuthState);
  }, [clearAuthState]);

  // Restore session securely on page reload via HttpOnly refresh cookie
  const restoreSession = useCallback(async () => {
    try {
      setAuthLoading(true);
      const res = await refreshOnce();
      if (res?.data?.accessToken && res?.data?.user) {
        setAccessToken(res.data.accessToken);
        setUser(res.data.user);
      } else {
        clearAuthState();
      }
    } catch {
      clearAuthState();
    } finally {
      setAuthLoading(false);
    }
  }, [clearAuthState]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const register = async (formData) => {
    const res = await apiClient.post('/auth/register', formData);
    return res;
  };

  const login = async ({ email, password }) => {
    const res = await apiClient.post('/auth/login', { email, password });
    if (res?.data?.accessToken && res?.data?.user) {
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
    }
    return res;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch {
      // Clear local state even if network call fails
    } finally {
      clearAuthState();
    }
  };

  const logoutAll = async () => {
    try {
      await apiClient.post('/auth/logout-all');
    } finally {
      clearAuthState();
    }
  };

  const refreshUser = async () => {
    const res = await apiClient.get('/auth/me');
    if (res?.data?.user) {
      setUser(res.data.user);
    }
    return res?.data?.user;
  };

  const hasRole = (...roles) => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        authLoading,
        register,
        login,
        logout,
        logoutAll,
        refreshUser,
        setUser,
        hasRole
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
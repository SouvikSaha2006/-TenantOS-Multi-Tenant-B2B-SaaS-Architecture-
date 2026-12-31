import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useTenant } from './TenantContext';
import { clearStoredToken, getStoredToken, setStoredToken } from '../services/api';
import { loginRequest, meRequest, registerRequest } from '../services/authService';
import { decodeJwtPayload } from '../utils/jwt';
import { roleHasPermission } from '../utils/permissions';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { subdomain, isMainDomain } = useTenant();

  const [token, setToken] = useState(() => (isMainDomain ? null : getStoredToken(subdomain)));
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => !isMainDomain && Boolean(getStoredToken(subdomain)));

  const tokenPayload = useMemo(() => decodeJwtPayload(token), [token]);

  const clearSession = useCallback(() => {
    clearStoredToken(subdomain);
    setToken(null);
    setUser(null);
  }, [subdomain]);

  // Verify any persisted subdomain-scoped JWT against live GET /api/auth/me on mount
  useEffect(() => {
    let active = true;

    async function verifySession() {
      if (isMainDomain || !subdomain) {
        setAuthLoading(false);
        return;
      }

      const savedToken = getStoredToken(subdomain);
      if (!savedToken) {
        setUser(null);
        setToken(null);
        setAuthLoading(false);
        return;
      }

      setAuthLoading(true);
      try {
        const data = await meRequest(savedToken);
        if (!active) return;
        if (data?.user) {
          setToken(savedToken);
          setUser(data.user);
        } else {
          clearSession();
        }
      } catch {
        if (!active) return;
        // Token invalid, expired, or belongs to another tenant (403)
        clearSession();
      } finally {
        if (active) setAuthLoading(false);
      }
    }

    verifySession();
    return () => {
      active = false;
    };
  }, [isMainDomain, subdomain, clearSession]);

  const login = useCallback(
    async ({ email, password }) => {
      const data = await loginRequest({ email, password });
      if (!data?.token || !data?.user) {
        throw new Error('Malformed login response from server.');
      }
      setStoredToken(data.token, subdomain);
      setToken(data.token);
      setUser(data.user);
      return data;
    },
    [subdomain]
  );

  const register = useCallback(
    async ({ name, email, password, role }) => {
      const data = await registerRequest({ name, email, password, role });
      if (!data?.token || !data?.user) {
        throw new Error('Malformed registration response from server.');
      }
      setStoredToken(data.token, subdomain);
      setToken(data.token);
      setUser(data.user);
      return data;
    },
    [subdomain]
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const hasPermission = useCallback(
    (permission) => {
      if (!permission) return true;
      if (!user) return false;
      if (String(user.role || '').trim().toLowerCase() === 'owner') return true;
      if (Array.isArray(user.permissions) && user.permissions.length > 0) {
        return user.permissions.includes('*:*') || user.permissions.includes(permission);
      }
      return roleHasPermission(user.role, permission);
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token,
      tokenPayload,
      authLoading,
      isAuthenticated: Boolean(user && token),
      login,
      register,
      logout,
      hasPermission,
    }),
    [user, token, tokenPayload, authLoading, login, register, logout, hasPermission]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return ctx;
}

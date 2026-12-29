import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getSubdomain, isMainDomain as checkIsMainDomain } from '../utils/subdomain';
import { fetchTenantContext } from '../services/tenantService';

const TenantContext = createContext(null);

export function TenantProvider({ children }) {
  const subdomain = useMemo(() => getSubdomain(), []);
  const mainDomain = useMemo(() => checkIsMainDomain(), []);

  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(!mainDomain);
  const [error, setError] = useState(null);
  const [errorCode, setErrorCode] = useState(null);

  const loadTenant = useCallback(async () => {
    if (mainDomain || !subdomain) {
      setTenant(null);
      setError(null);
      setErrorCode(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    setError(null);
    setErrorCode(null);

    try {
      const data = await fetchTenantContext(subdomain);
      setTenant(data);
      return data;
    } catch (err) {
      setTenant(null);
      if (err?.isNetworkError || err?.status === 0) {
        setErrorCode(0);
        setError(err.message || 'Backend API is unreachable.');
      } else {
        setErrorCode(err?.status || 500);
        setError(err?.message || 'Unable to load tenant workspace.');
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [mainDomain, subdomain]);

  useEffect(() => {
    loadTenant();
  }, [loadTenant]);

  const value = useMemo(
    () => ({
      tenant,
      subdomain,
      isMainDomain: mainDomain,
      loading,
      error,
      errorCode,
      refreshTenant: loadTenant,
    }),
    [tenant, subdomain, mainDomain, loading, error, errorCode, loadTenant]
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) {
    throw new Error('useTenant must be used inside a TenantProvider.');
  }
  return ctx;
}

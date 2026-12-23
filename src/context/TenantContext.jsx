import { createContext, useContext, useEffect, useState } from 'react';
import { getSubdomainFromHost } from '../utils/subdomain';

const TenantContext = createContext(null);

const MOCK_TENANTS = {
  'company-a': {
    name: 'Company A',
    subdomain: 'company-a',
    branding: {
      primaryColor: '#2563eb',
      secondaryColor: '#1e40af',
      logoUrl: '',
    },
  },
  'company-b': {
    name: 'Company B',
    subdomain: 'company-b',
    branding: {
      primaryColor: '#059669',
      secondaryColor: '#047857',
      logoUrl: '',
    },
  },
};

export const TenantProvider = ({ children }) => {
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const subdomain = getSubdomainFromHost();

    if (!subdomain) {
      setError('Subdomain missing. Visit e.g. http://company-a.localhost:5173');
      setLoading(false);
      return;
    }

    const foundTenant = MOCK_TENANTS[subdomain];
    if (!foundTenant) {
      setError(`Tenant "${subdomain}" not found.`);
      setLoading(false);
      return;
    }

    setTenant(foundTenant);
    setLoading(false);
  }, []);

  return (
    <TenantContext.Provider value={{ tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  );
};

export const useTenant = () => useContext(TenantContext);
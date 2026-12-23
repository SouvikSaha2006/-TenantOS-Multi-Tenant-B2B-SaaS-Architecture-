import { useEffect } from 'react';
import { useTenant } from '../context/TenantContext';

export default function ThemeWrapper({ children }) {
  const { tenant } = useTenant();

  useEffect(() => {
    const root = document.documentElement;
    const branding = tenant?.branding;

    if (branding?.primaryColor) {
      root.style.setProperty('--brand-primary', branding.primaryColor);
    }
    if (branding?.secondaryColor) {
      root.style.setProperty('--brand-secondary', branding.secondaryColor);
    }
    if (tenant?.name) {
      document.title = `${tenant.name} | TenantOS`;
    }
  }, [tenant]);

  return children;
}
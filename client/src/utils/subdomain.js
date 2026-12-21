export const getSubdomainFromHost = () => {
  const host = window.location.hostname?.toLowerCase() || '';
  const baseDomain = (import.meta.env.VITE_BASE_DOMAIN || 'localhost').toLowerCase();

  if (!host || host === 'localhost' || host === '127.0.0.1') {
    return localStorage.getItem('dev_tenant_subdomain') || null;
  }

  const suffix = `.${baseDomain}`;
  if (host.endsWith(suffix)) {
    const candidate = host.slice(0, -suffix.length);
    if (!candidate || candidate.includes('.')) return null;
    return candidate;
  }

  const parts = host.split('.');
  if (parts.length >= 3) {
    return parts[0];
  }

  return null;
};
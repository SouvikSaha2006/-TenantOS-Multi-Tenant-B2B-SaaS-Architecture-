const BASE_DOMAIN = (import.meta.env.VITE_BASE_DOMAIN || 'localhost').toLowerCase();
const API_PORT = import.meta.env.VITE_API_PORT || '5000';

/**
 * Resolves the tenant subdomain from window.location.host (or a supplied host string).
 * Examples:
 * - "company-a.localhost:5173" -> "company-a"
 * - "company-b.tenantos.com"   -> "company-b"
 * - "localhost:5173"           -> null (root Control Plane Hub)
 * - "127.0.0.1:5173"           -> null
 */
export function getSubdomain(hostInput) {
  const rawHost =
    typeof hostInput === 'string'
      ? hostInput
      : typeof window !== 'undefined'
        ? window.location.host
        : '';

  const hostname = rawHost.split(':')[0].trim().toLowerCase();
  if (!hostname) return null;

  // Bare IPv4 or IPv6 addresses are treated as main domain
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.includes('[')) {
    return null;
  }

  // Exact root domains
  if (hostname === BASE_DOMAIN || hostname === 'localhost' || hostname === 'www.localhost') {
    return null;
  }

  // Check suffix against configured BASE_DOMAIN or .localhost
  const suffixes = Array.from(new Set([`.${BASE_DOMAIN}`, '.localhost', '.tenantos.com']));
  for (const suffix of suffixes) {
    if (hostname.endsWith(suffix)) {
      const candidate = hostname.slice(0, -suffix.length);
      if (!candidate || candidate === 'www') return null;
      // Only take first label if nested
      const parts = candidate.split('.');
      return parts[0] || null;
    }
  }

  // Generic 3+ part domain fallback (e.g. acme.example.com)
  const parts = hostname.split('.');
  if (parts.length >= 3 && parts[0] !== 'www') {
    return parts[0];
  }

  return null;
}

/**
 * Backwards-compatibility alias for frontend-feature imports.
 */
export const getSubdomainFromHost = getSubdomain;

/**
 * Returns true when running on the root Control Plane Hub domain.
 */
export function isMainDomain(hostInput) {
  return !getSubdomain(hostInput);
}

/**
 * Builds the frontend URL for a given tenant subdomain (or null for root hub).
 */
export function buildTenantUrl(subdomain, path = '/') {
  if (typeof window === 'undefined') return path;
  const { protocol, port } = window.location;
  const portSegment = port ? `:${port}` : '';
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const host = subdomain ? `${subdomain}.${BASE_DOMAIN}` : BASE_DOMAIN;
  return `${protocol}//${host}${portSegment}${cleanPath}`;
}

/**
 * Builds the live backend API base URL targeting the specified subdomain.
 * Root hub hits http://localhost:${API_PORT}/api; tenant hits http://${subdomain}.localhost:${API_PORT}/api
 */
export function getTenantApiBaseUrl(subdomain) {
  const effectiveSubdomain = subdomain === undefined ? getSubdomain() : subdomain;

  // Allow explicit non-subdomain override only when root hub and env is set
  const envBase = import.meta.env.VITE_API_BASE_URL;
  if (!effectiveSubdomain && envBase) {
    return envBase.replace(/\/+$/, '');
  }

  const protocol =
    typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'https:' : 'http:';
  const host = effectiveSubdomain ? `${effectiveSubdomain}.${BASE_DOMAIN}` : BASE_DOMAIN;
  return `${protocol}//${host}:${API_PORT}/api`;
}

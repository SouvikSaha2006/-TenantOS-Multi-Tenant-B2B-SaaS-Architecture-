/**
 * Extracts the tenant subdomain from the current browser hostname.
 * Handles localhost, IP addresses, empty hostnames, and www prefixes safely.
 *
 * @param {string} [hostname=window.location.hostname] - Hostname to parse.
 * @returns {string|null} The tenant subdomain in lowercase, or null for the root domain.
 */
export const getSubdomain = (hostname = window.location.hostname) => {
  if (!hostname || typeof hostname !== 'string') {
    return null;
  }

  const normalizedHost = hostname.trim().toLowerCase();

  // Ignore local IPv4/IPv6 addresses and plain localhost
  const isIpAddress = /^(\d{1,3}\.){3}\d{1,3}$/.test(normalizedHost) || normalizedHost.includes(':');
  if (normalizedHost === 'localhost' || isIpAddress) {
    return null;
  }

  // Handle local development subdomains like acme.localhost
  if (normalizedHost.endsWith('.localhost')) {
    const localSub = normalizedHost.replace('.localhost', '');
    return localSub && localSub !== 'www' ? localSub : null;
  }

  const parts = normalizedHost.split('.');
  if (parts.length < 3) {
    return null;
  }

  const candidate = parts[0];
  return candidate === 'www' ? null : candidate;
};

/**
 * Checks whether the user is currently on the main (non-tenant) domain.
 *
 * @param {string} [hostname=window.location.hostname] - Hostname to check.
 * @returns {boolean} True if no tenant subdomain is present.
 */
export const isMainDomain = (hostname = window.location.hostname) => {
  return getSubdomain(hostname) === null;
};
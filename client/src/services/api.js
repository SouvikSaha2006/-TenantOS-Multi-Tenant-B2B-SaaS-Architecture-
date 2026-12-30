import { getSubdomain, getTenantApiBaseUrl } from '../utils/subdomain';

export class ApiError extends Error {
  constructor(message, { status = 0, data = null, url = '', latencyMs = 0, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.url = url;
    this.latencyMs = latencyMs;
    this.isNetworkError = isNetworkError;
  }
}

export function getApiBaseUrl(subdomainOverride) {
  return getTenantApiBaseUrl(subdomainOverride);
}

function getTokenStorageKey(subdomainOverride) {
  const sub = subdomainOverride === undefined ? getSubdomain() : subdomainOverride;
  return `tenantos_token_${sub || 'root'}`;
}

export function getStoredToken(subdomainOverride) {
  try {
    return localStorage.getItem(getTokenStorageKey(subdomainOverride)) || null;
  } catch {
    return null;
  }
}

export function setStoredToken(token, subdomainOverride) {
  try {
    const key = getTokenStorageKey(subdomainOverride);
    if (!token) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, token);
    }
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function clearStoredToken(subdomainOverride) {
  try {
    localStorage.removeItem(getTokenStorageKey(subdomainOverride));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Tenant-aware fetch client.
 * - Scopes base URL and x-tenant-subdomain header to the active (or overridden) subdomain.
 * - Automatically attaches the subdomain-scoped Bearer JWT unless disabled or overridden.
 * - Safely destructures custom keys before calling native fetch().
 */
export async function apiFetch(path, options = {}) {
  const {
    subdomain: subdomainOverride,
    token: tokenOverride,
    skipAuth = false,
    headers: customHeaders = {},
    body,
    ...fetchOptions
  } = options;

  const activeSubdomain = subdomainOverride === undefined ? getSubdomain() : subdomainOverride;
  const baseUrl = getApiBaseUrl(activeSubdomain);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${cleanPath}`;

  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (body !== undefined && body !== null && !(body instanceof FormData)) {
    if (!headers['Content-Type'] && !headers['content-type']) {
      headers['Content-Type'] = 'application/json';
    }
  }

  if (activeSubdomain) {
    headers['x-tenant-subdomain'] = activeSubdomain;
  }

  if (!skipAuth) {
    const resolvedToken = tokenOverride !== undefined ? tokenOverride : getStoredToken(activeSubdomain);
    if (resolvedToken) {
      headers['Authorization'] = `Bearer ${resolvedToken}`;
    }
  }

  const serializedBody =
    body !== undefined && body !== null && typeof body === 'object' && !(body instanceof FormData)
      ? JSON.stringify(body)
      : body;

  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();

  let response;
  try {
    response = await fetch(url, {
      ...fetchOptions,
      headers,
      body: serializedBody,
    });
  } catch (err) {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    throw new ApiError(
      'Unable to reach the TenantOS backend API. Confirm the server is running on port 5000.',
      {
        status: 0,
        data: null,
        url,
        latencyMs: Math.round(end - start),
        isNetworkError: true,
      }
    );
  }

  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const latencyMs = Math.round(end - start);

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  } else {
    try {
      const text = await response.text();
      data = text ? { message: text } : null;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const message =
      (data && (data.message || data.error)) ||
      `Request failed with HTTP ${response.status}`;
    throw new ApiError(message, {
      status: response.status,
      data,
      url,
      latencyMs,
      isNetworkError: false,
    });
  }

  return data;
}
/**
 * Extracts a clean, user-friendly error message from an ApiError or generic Error.
 * Used across feature pages (Login, Projects, RoleManagement) for Toast notifications.
 *
 * @param {ApiError|Error|Object} error - The caught error.
 * @param {string} [fallback='Something went wrong. Please try again.'] - Default message.
 * @returns {string} Readable error message for the UI.
 */
export function getApiErrorMessage(
  error,
  fallback = 'Something went wrong. Please try again.'
) {
  if (!error) return fallback;

  if (error.isNetworkError) {
    return 'Unable to reach the server. Please check your connection.';
  }

  if (error.data?.message || error.data?.error) {
    return error.data.message || error.data.error;
  }

  if (Array.isArray(error.data?.errors) && error.data.errors.length > 0) {
    return error.data.errors[0].message || fallback;
  }

  return error.message || fallback;
}

/**
 * Checks whether an API error represents an unauthorized or expired JWT session.
 *
 * @param {ApiError|Error|Object} error - The caught API error.
 * @returns {boolean} True if HTTP status is 401.
 */
export function isUnauthorizedError(error) {
  return error?.status === 401;
}
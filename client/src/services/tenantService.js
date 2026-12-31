import { apiFetch, getApiBaseUrl } from './api';

export async function fetchTenantContext(subdomainOverride) {
  const res = await apiFetch('/tenant/context', {
    method: 'GET',
    subdomain: subdomainOverride,
    skipAuth: true,
  });
  return res?.data ?? null;
}

export async function fetchHealth() {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const data = await apiFetch('/health', {
    method: 'GET',
    subdomain: null,
    skipAuth: true,
  });
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
  return {
    ...data,
    latencyMs: Math.round(end - start),
  };
}

/**
 * Low-level probe helper used by SecurityLab so reviewers see exact
 * HTTP status code, latency ms, target URL, and raw JSON (even for 403/404).
 */
export async function runRawProbe(path, { method = 'GET', subdomain, token, body } = {}) {
  const baseUrl = getApiBaseUrl(subdomain);
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${baseUrl}${cleanPath}`;

  const headers = { Accept: 'application/json' };
  if (subdomain) {
    headers['x-tenant-subdomain'] = subdomain;
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

    let json = null;
    try {
      json = await response.json();
    } catch {
      json = { raw: await response.text().catch(() => '') };
    }

    return {
      ok: response.ok,
      status: response.status,
      statusText: response.statusText,
      latencyMs: Math.round(end - start),
      url,
      method,
      subdomain: subdomain || null,
      headers: Object.fromEntries(response.headers.entries()),
      data: json,
      networkError: false,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      ok: false,
      status: 0,
      statusText: 'NETWORK_ERROR',
      latencyMs: Math.round(end - start),
      url,
      method,
      subdomain: subdomain || null,
      headers: {},
      data: { error: err?.message || 'Failed to connect to backend API' },
      networkError: true,
      timestamp: new Date().toISOString(),
    };
  }
}

import { apiFetch } from './api';

/**
 * Fetches live tenant connection pool & security event telemetry from
 * GET /api/tenant/telemetry (backend-core Week 4 Commit 5).
 * Returns { available: false, pools: [], events: [], idleTtlMs: 0 } cleanly on 404/501.
 */
export async function fetchTenantTelemetry() {
  try {
    const res = await apiFetch('/tenant/telemetry', {
      method: 'GET',
      skipAuth: true,
    });
    const payload = res?.data ?? res ?? {};
    const pools = Array.isArray(payload.pools)
      ? payload.pools
      : Array.isArray(payload.connections)
        ? payload.connections
        : [];
    const events = Array.isArray(payload.securityEvents)
      ? payload.securityEvents
      : Array.isArray(payload.events)
        ? payload.events
        : [];
    const idleTtlMs = Number(
      payload.idleTtlMs ?? payload.poolIdleTtlMs ?? pools[0]?.idleTtlMs ?? 0
    );

    return {
      available: true,
      pools: pools.map((p, idx) => ({
        id: p.dbName || p.subdomain || `pool-${idx}`,
        subdomain: p.subdomain || '—',
        dbName: p.dbName || '—',
        hits: Number(p.hits ?? p.requestCount ?? 0),
        lastAccessedAt: p.lastAccessedAt || p.lastUsedAt || null,
        idleTtlMs: Number(p.idleTtlMs ?? idleTtlMs ?? 0),
        readyState: p.readyState ?? 1,
      })),
      events: events.map((ev, idx) => ({
        id: ev._id || ev.id || `evt-${idx}`,
        eventType: ev.eventType || ev.type || 'SECURITY_EVENT',
        statusCode: Number(ev.statusCode ?? ev.status ?? 0),
        subdomain: ev.subdomain || '—',
        path: ev.path || '—',
        method: ev.method || 'GET',
        createdAt: ev.createdAt || ev.timestamp || null,
        message: ev.message || '',
      })),
      idleTtlMs,
    };
  } catch (err) {
    if (err?.status === 404 || err?.status === 501 || err?.isNetworkError) {
      return {
        available: false,
        pools: [],
        events: [],
        idleTtlMs: 0,
        status: err?.status || 0,
      };
    }
    return {
      available: false,
      pools: [],
      events: [],
      idleTtlMs: 0,
      status: err?.status || 0,
      error: err?.message,
    };
  }
}

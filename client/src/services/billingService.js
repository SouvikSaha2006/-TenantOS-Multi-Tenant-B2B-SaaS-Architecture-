import { apiFetch } from './api';

/**
 * Normalizes /api/billing/usage responses defensively so slight backend field
 * naming differences (e.g. buckets vs hourlySeries, stripeMode vs mode) map cleanly.
 */
function normalizeUsagePayload(raw) {
  const payload = raw?.data ?? raw ?? {};

  const rawBuckets = Array.isArray(payload.buckets)
    ? payload.buckets
    : Array.isArray(payload.hourlySeries)
      ? payload.hourlySeries
      : Array.isArray(payload.series)
        ? payload.series
        : Array.isArray(payload.hourlyBuckets)
          ? payload.hourlyBuckets
          : [];

  const buckets = rawBuckets.map((b, idx) => ({
    id: b._id || b.id || b.bucketStart || b.hour || `bucket-${idx}`,
    bucketStart: b.bucketStart || b.hour || b.timestamp || b.start || null,
    requestCount: Number(b.requestCount ?? b.requests ?? b.count ?? 0),
    synced: Boolean(b.synced ?? b.stripeSynced ?? b.status === 'synced'),
  }));

  const computedTotal = buckets.reduce((sum, b) => sum + b.requestCount, 0);
  const totalRequests = Number(
    payload.totalRequests ?? payload.cycleRequests ?? payload.cycleTotalRequests ?? payload.usage ?? computedTotal
  );
  const includedQuota = Number(
    payload.includedQuota ?? payload.quota ?? payload.quotaLimit ?? payload.limit ?? 0
  );
  const rawQuotaPct =
    payload.quotaPercent ??
    payload.usagePercent ??
    (includedQuota > 0 ? (totalRequests / includedQuota) * 100 : 0);
  const quotaPercent = Number.isFinite(Number(rawQuotaPct)) ? Number(rawQuotaPct) : 0;

  const warningThreshold = Number(payload.warningThreshold ?? payload.quotaWarningThreshold ?? 80);
  const isWarning = Boolean(payload.warning ?? payload.quotaWarning ?? quotaPercent >= warningThreshold);

  const syncedBuckets = Number(
    payload.syncedBuckets ??
      payload.syncedCount ??
      buckets.filter((b) => b.synced).length
  );
  const pendingBuckets = Number(
    payload.pendingBuckets ??
      payload.pendingCount ??
      buckets.filter((b) => !b.synced).length
  );

  const overageRateUsd = Number(
    payload.overageRateUsd ?? payload.overageRate ?? payload.unitPriceUsd ?? 0
  );
  const overageEstimateUsd = Number(
    payload.overageEstimateUsd ?? payload.overageCostUsd ?? payload.estimatedOverageUsd ?? 0
  );

  const rawMode = String(payload.stripeMode ?? payload.mode ?? 'dry-run').toLowerCase();
  const stripeMode = rawMode === 'live' || rawMode === 'test' || rawMode === 'stripe' ? rawMode : 'dry-run';

  return {
    available: true,
    planName: payload.planName || payload.plan || payload.tier || 'Standard',
    cycleStart: payload.cycleStart || payload.periodStart || null,
    cycleEnd: payload.cycleEnd || payload.periodEnd || null,
    totalRequests,
    includedQuota,
    quotaPercent,
    warningThreshold,
    isWarning,
    overageRateUsd,
    overageEstimateUsd,
    stripeMode,
    syncedBuckets,
    pendingBuckets,
    buckets,
    lastSyncedAt: payload.lastSyncedAt || null,
    raw: payload,
  };
}

export async function fetchBillingUsage() {
  try {
    const res = await apiFetch('/billing/usage', { method: 'GET' });
    return normalizeUsagePayload(res);
  } catch (err) {
    if (err?.status === 404 || err?.status === 501) {
      return { available: false, status: err.status };
    }
    throw err;
  }
}

export async function triggerBillingSync() {
  const res = await apiFetch('/billing/sync', { method: 'POST' });
  const payload = res?.data ?? res ?? {};
  return {
    syncedBuckets: Number(payload.syncedBuckets ?? payload.synced ?? payload.count ?? 0),
    mode: payload.mode || payload.stripeMode || 'dry-run',
    message: res?.message || payload.message || null,
    raw: payload,
  };
}

export async function createBillingCheckout(payload = {}) {
  const res = await apiFetch('/billing/checkout', {
    method: 'POST',
    body: payload,
  });
  const data = res?.data ?? res ?? {};
  return {
    url: data.url || data.checkoutUrl || null,
    mode: data.mode || data.stripeMode || 'dry-run',
    message: res?.message || data.message || null,
    raw: data,
  };
}

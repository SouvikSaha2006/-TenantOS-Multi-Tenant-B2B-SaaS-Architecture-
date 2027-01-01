import cron from 'node-cron';
import { getTenantModel } from '../models/master/Tenant.model.js';
import { getUsageLogModel, getUtcHourBucket } from '../models/master/UsageLog.model.js';
import {
    buildMeterEventIdentifier,
    getStripeMode,
    reportMeterUsage,
} from '../services/stripeService.js';

const DEFAULT_CRON_EXPRESSION = '*/5 * * * *';
const DEFAULT_TIMEZONE = 'UTC';
const DEFAULT_MAX_ATTEMPTS = 5;

let scheduledTask = null;
let isSyncRunning = false;
let lastRunSummary = null;
let activeCronExpression = DEFAULT_CRON_EXPRESSION;
let activeTimezone = DEFAULT_TIMEZONE;

const resolveCronExpression = () => {
    const candidate = (process.env.USAGE_SYNC_CRON || DEFAULT_CRON_EXPRESSION).trim();
    if (cron.validate(candidate)) {
        return candidate;
    }
    console.warn(
        `[UsageSync] Invalid USAGE_SYNC_CRON '${candidate}'. Falling back to '${DEFAULT_CRON_EXPRESSION}'.`
    );
    return DEFAULT_CRON_EXPRESSION;
};

const resolveMaxAttempts = () => {
    const parsed = Number.parseInt(process.env.USAGE_SYNC_MAX_ATTEMPTS || '', 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MAX_ATTEMPTS;
};

/**
 * Flushes unsynced UsageLog hourly buckets to Stripe Billing Meters (or dry-run mode).
 * Safe to invoke from both the cron scheduler and Commit 3's manual POST /api/billing/sync route.
 */
export const syncPendingUsage = async ({
    includeCurrentHour = false,
    subdomain = null,
    limit = 200,
} = {}) => {
    if (isSyncRunning) {
        return {
            skipped: true,
            reason: 'sync_already_in_progress',
            mode: getStripeMode(),
            scannedBuckets: 0,
            syncedBuckets: 0,
            skippedBuckets: 0,
            failedBuckets: 0,
            totalRequestsSynced: 0,
            tenantsAffected: [],
            tenantTotals: {},
        };
    }

    isSyncRunning = true;
    const startedAt = new Date().toISOString();
    const maxAttempts = resolveMaxAttempts();

    let scannedBuckets = 0;
    let syncedBuckets = 0;
    let skippedBuckets = 0;
    let failedBuckets = 0;
    let totalRequestsSynced = 0;
    const tenantTotals = new Map();

    try {
        const UsageLog = getUsageLogModel();
        const Tenant = getTenantModel();

        const query = {
            synced: false,
            syncAttempts: { $lt: maxAttempts },
        };

        if (!includeCurrentHour) {
            query.bucketStart = { $lt: getUtcHourBucket(new Date()) };
        }

        if (subdomain) {
            query.subdomain = String(subdomain).trim().toLowerCase();
        }

        const pendingBuckets = await UsageLog.find(query)
            .sort({ bucketStart: 1 })
            .limit(Math.max(1, Math.min(Number(limit) || 200, 1000)))
            .lean();

        scannedBuckets = pendingBuckets.length;

        if (scannedBuckets === 0) {
            const summary = {
                skipped: false,
                mode: getStripeMode(),
                includeCurrentHour,
                scannedBuckets: 0,
                syncedBuckets: 0,
                skippedBuckets: 0,
                failedBuckets: 0,
                totalRequestsSynced: 0,
                tenantsAffected: [],
                tenantTotals: {},
                startedAt,
                completedAt: new Date().toISOString(),
            };
            lastRunSummary = summary;
            return summary;
        }

        // Batch-load tenant Stripe customer IDs in a single Master DB query
        const uniqueSubdomains = Array.from(new Set(pendingBuckets.map((b) => b.subdomain)));
        const tenants = await Tenant.find(
            { subdomain: { $in: uniqueSubdomains } },
            'subdomain billing.stripeCustomerId status'
        ).lean();
        const tenantMap = new Map(tenants.map((t) => [t.subdomain, t]));

        for (const bucket of pendingBuckets) {
            const tenant = tenantMap.get(bucket.subdomain);
            const stripeCustomerId = tenant?.billing?.stripeCustomerId || null;
            const identifier = buildMeterEventIdentifier(bucket.subdomain, bucket.bucketStart);

            try {
                const result = await reportMeterUsage({
                    subdomain: bucket.subdomain,
                    stripeCustomerId,
                    quantity: bucket.requestCount,
                    bucketStart: bucket.bucketStart,
                    identifier,
                });

                const now = new Date();

                // Guard on requestCount so a request arriving mid-flight leaves synced=false
                await UsageLog.updateOne(
                    { _id: bucket._id, requestCount: bucket.requestCount },
                    {
                        $set: {
                            synced: true,
                            syncedAt: now,
                            stripeEventId: result.eventId || null,
                            syncMode: result.mode || getStripeMode(),
                            lastError: null,
                        },
                        $inc: { syncAttempts: 1 },
                    }
                );

                if (result.skipped) {
                    skippedBuckets += 1;
                } else {
                    syncedBuckets += 1;
                    totalRequestsSynced += bucket.requestCount;
                    tenantTotals.set(
                        bucket.subdomain,
                        (tenantTotals.get(bucket.subdomain) || 0) + bucket.requestCount
                    );
                }
            } catch (error) {
                failedBuckets += 1;
                await UsageLog.updateOne(
                    { _id: bucket._id },
                    {
                        $set: {
                            lastError: String(error?.message || error).slice(0, 500),
                        },
                        $inc: { syncAttempts: 1 },
                    }
                );
                console.error(
                    `[UsageSync] Failed bucket [${bucket.subdomain} @ ${new Date(bucket.bucketStart).toISOString()}]:`,
                    error.message
                );
            }
        }

        const summary = {
            skipped: false,
            mode: getStripeMode(),
            includeCurrentHour,
            scannedBuckets,
            syncedBuckets,
            skippedBuckets,
            failedBuckets,
            totalRequestsSynced,
            tenantsAffected: Array.from(tenantTotals.keys()),
            tenantTotals: Object.fromEntries(tenantTotals),
            startedAt,
            completedAt: new Date().toISOString(),
        };

        lastRunSummary = summary;
        console.log(
            `[UsageSync] Completed (${summary.mode}): synced=${syncedBuckets}, skipped=${skippedBuckets}, failed=${failedBuckets}, requests=${totalRequestsSynced}`
        );

        return summary;
    } finally {
        isSyncRunning = false;
    }
};

export const startUsageSyncJob = () => {
    if (scheduledTask) {
        return scheduledTask;
    }

    activeCronExpression = resolveCronExpression();
    activeTimezone = (process.env.USAGE_SYNC_TIMEZONE || DEFAULT_TIMEZONE).trim();
    const includeCurrentHour = process.env.USAGE_SYNC_INCLUDE_CURRENT_HOUR === 'true';

    scheduledTask = cron.schedule(
        activeCronExpression,
        async () => {
            try {
                await syncPendingUsage({ includeCurrentHour });
            } catch (error) {
                console.error('[UsageSync] Scheduled run failed:', error.message);
            }
        },
        {
            name: 'tenantos-usage-sync',
            timezone: activeTimezone,
            noOverlap: true,
        }
    );

    scheduledTask.on('execution:overlap', () => {
        console.warn('[UsageSync] Previous sync still running; skipped overlapping tick.');
    });

    scheduledTask.on('execution:failed', (ctx) => {
        console.error('[UsageSync] Cron execution error:', ctx?.error?.message || ctx);
    });

    console.log(
        `Usage sync cron scheduled (${activeCronExpression} ${activeTimezone}, mode=${getStripeMode()}, includeCurrentHour=${includeCurrentHour})`
    );

    return scheduledTask;
};

export const stopUsageSyncJob = () => {
    if (scheduledTask) {
        scheduledTask.stop();
        scheduledTask = null;
        console.log('Usage sync cron stopped.');
    }
};

export const getUsageSyncStatus = () => ({
    running: Boolean(scheduledTask),
    isSyncing: isSyncRunning,
    cronExpression: activeCronExpression,
    timezone: activeTimezone,
    mode: getStripeMode(),
    includeCurrentHourDefault: process.env.USAGE_SYNC_INCLUDE_CURRENT_HOUR === 'true',
    lastRunSummary,
});
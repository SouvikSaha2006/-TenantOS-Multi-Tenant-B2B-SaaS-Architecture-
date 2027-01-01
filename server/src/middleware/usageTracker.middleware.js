import { getUsageLogModel, getUtcHourBucket } from '../models/master/UsageLog.model.js';

const EXCLUDED_PATHS = new Set([
    '/api/health',
    '/api/billing/webhook',
    '/api/tenant/telemetry',
]);

const shouldSkipTracking = (req) => {
    if (req.method === 'OPTIONS') return true;
    const path = (req.originalUrl || req.url || '').split('?')[0].replace(/\/+$/, '') || '/';
    if (EXCLUDED_PATHS.has(path)) return true;
    return false;
};

const incrementUsageBucket = async (tenantId, subdomain, bucketStart) => {
    let UsageLog;
    try {
        UsageLog = getUsageLogModel();
    } catch {
        // Master DB may already be closing during graceful shutdown
        return;
    }

    const filter = { subdomain, bucketStart };
    const update = {
        $inc: { requestCount: 1 },
        $set: {
            synced: false,
            tenantId,
        },
        $setOnInsert: {
            syncedAt: null,
            stripeEventId: null,
            syncMode: null,
            syncAttempts: 0,
            lastError: null,
        },
    };

    try {
        await UsageLog.findOneAndUpdate(filter, update, { upsert: true });
    } catch (error) {
        // Two simultaneous requests at a brand-new UTC hour can race on the unique index;
        // retry once without upsert now that the winning document exists.
        if (error?.code === 11000) {
            await UsageLog.updateOne(filter, {
                $inc: { requestCount: 1 },
                $set: { synced: false, tenantId },
            });
            return;
        }
        throw error;
    }
};

export const usageTracker = (req, res, next) => {
    if (shouldSkipTracking(req)) {
        return next();
    }

    res.once('finish', () => {
        const tenantId = req.tenant?.id || req.tenant?._id;
        const subdomain = req.tenant?.subdomain;

        // Only meter requests that resolved to an active tenant workspace
        if (!tenantId || !subdomain) {
            return;
        }

        const bucketStart = getUtcHourBucket(new Date());

        incrementUsageBucket(tenantId, String(subdomain).toLowerCase(), bucketStart).catch(
            (error) => {
                console.error(
                    `[UsageTracker] Failed to record usage for '${subdomain}':`,
                    error.message
                );
            }
        );
    });

    return next();
};

export default usageTracker;
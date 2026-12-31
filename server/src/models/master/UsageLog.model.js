import mongoose from 'mongoose';
import { getMasterDb } from '../../config/masterDb.js';

const usageLogSchema = new mongoose.Schema(
    {
        tenantId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Tenant',
            required: true,
            index: true,
        },
        subdomain: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
        },
        // Truncated to start of the UTC hour (e.g., 2026-12-31T14:00:00.000Z)
        bucketStart: {
            type: Date,
            required: true,
        },
        requestCount: {
            type: Number,
            default: 0,
            min: 0,
        },
        synced: {
            type: Boolean,
            default: false,
            index: true,
        },
        syncedAt: {
            type: Date,
            default: null,
        },
        stripeEventId: {
            type: String,
            default: null,
        },
        syncMode: {
            type: String,
            enum: ['live', 'dry-run', null],
            default: null,
        },
        syncAttempts: {
            type: Number,
            default: 0,
        },
        lastError: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

// One atomic counter document per tenant per UTC hour
usageLogSchema.index({ subdomain: 1, bucketStart: 1 }, { unique: true });
// Fast cron lookup for unsynced buckets
usageLogSchema.index({ synced: 1, bucketStart: 1 });

export const getUtcHourBucket = (date = new Date()) => {
    const d = new Date(date);
    d.setUTCMinutes(0, 0, 0);
    return d;
};

export const getCurrentBillingCycleStart = (date = new Date()) => {
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1, 0, 0, 0, 0));
};

export const getUsageLogModel = () => {
    const masterDb = getMasterDb();
    return masterDb.models.UsageLog || masterDb.model('UsageLog', usageLogSchema);
};

export default usageLogSchema;
import mongoose from 'mongoose';
import { getTenantModel } from '../models/master/Tenant.model.js';
import {
    getCurrentBillingCycleStart,
    getUsageLogModel,
} from '../models/master/UsageLog.model.js';
import {
    VALID_PLANS,
    calculateEstimatedOverage,
    getPlanConfig,
} from '../config/plans.js';
import {
    constructWebhookEvent,
    createMeteredCheckoutSession,
    getMeterEventName,
    getStripeMode,
    isStripeConfigured,
} from '../services/stripeService.js';
import { getUsageSyncStatus, syncPendingUsage } from '../jobs/usageSync.job.js';

const getCycleBounds = (date = new Date()) => {
    const start = getCurrentBillingCycleStart(date);
    const end = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1, 0, 0, 0, 0));
    return { start, end };
};

const isValidHttpUrl = (value) => {
    if (typeof value !== 'string' || !value.trim()) return false;
    try {
        const parsed = new URL(value.trim());
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
};

const buildDefaultRedirectUrl = (subdomain, statusParam) => {
    const baseDomain = (process.env.BASE_DOMAIN || 'localhost').trim().toLowerCase();
    const clientPort = process.env.CLIENT_PORT || '5173';
    const isLocal = baseDomain === 'localhost';
    const protocol = isLocal ? 'http' : 'https';
    const portSuffix = isLocal ? `:${clientPort}` : '';
    const extra = statusParam === 'success' ? '&session_id={CHECKOUT_SESSION_ID}' : '';
    return `${protocol}://${subdomain}.${baseDomain}${portSuffix}/billing?checkout=${statusParam}${extra}`;
};

const resolvePlanFromPriceId = (priceId) => {
    if (!priceId) return null;
    for (const planId of VALID_PLANS) {
        const cfg = getPlanConfig(planId);
        const configuredPriceId = process.env[cfg.stripePriceEnvKey]?.trim();
        if (configuredPriceId && configuredPriceId === priceId) {
            return planId;
        }
    }
    return null;
};

const findTenantForWebhook = async ({ tenantId, subdomain, customerId, subscriptionId }) => {
    const Tenant = getTenantModel();

    if (tenantId && mongoose.Types.ObjectId.isValid(tenantId)) {
        const byId = await Tenant.findById(tenantId);
        if (byId) return byId;
    }

    if (subdomain) {
        const bySub = await Tenant.findOne({ subdomain: String(subdomain).trim().toLowerCase() });
        if (bySub) return bySub;
    }

    if (subscriptionId) {
        const bySubId = await Tenant.findOne({ 'billing.stripeSubscriptionId': subscriptionId });
        if (bySubId) return bySubId;
    }

    if (customerId) {
        const byCustomerId = await Tenant.findOne({ 'billing.stripeCustomerId': customerId });
        if (byCustomerId) return byCustomerId;
    }

    return null;
};

// GET /api/billing/usage
export const getBillingUsage = async (req, res, next) => {
    try {
        const Tenant = getTenantModel();
        const UsageLog = getUsageLogModel();

        const tenantDoc = await Tenant.findById(req.tenant.id, 'name subdomain billing').lean();
        if (!tenantDoc) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found in Master Registry',
            });
        }

        const planId = tenantDoc.billing?.plan || 'free';
        const plan = getPlanConfig(planId);
        const { start: cycleStart, end: cycleEnd } = getCycleBounds(new Date());

        const buckets = await UsageLog.find({
            subdomain: tenantDoc.subdomain,
            bucketStart: { $gte: cycleStart, $lt: cycleEnd },
        })
            .sort({ bucketStart: 1 })
            .lean();

        let totalRequests = 0;
        let syncedBuckets = 0;
        let pendingBuckets = 0;
        let failedBuckets = 0;
        let syncedRequests = 0;
        let pendingRequests = 0;

        const hourlySeries = buckets.map((b) => {
            const count = Number(b.requestCount || 0);
            totalRequests += count;

            if (b.synced) {
                syncedBuckets += 1;
                syncedRequests += count;
            } else {
                pendingBuckets += 1;
                pendingRequests += count;
                if (b.lastError) {
                    failedBuckets += 1;
                }
            }

            return {
                bucketStart: b.bucketStart,
                requestCount: count,
                synced: Boolean(b.synced),
                syncMode: b.syncMode || null,
                syncedAt: b.syncedAt || null,
                stripeEventId: b.stripeEventId || null,
                syncAttempts: Number(b.syncAttempts || 0),
                lastError: b.lastError || null,
            };
        });

        const totals = {
            totalRequests,
            ...calculateEstimatedOverage(plan.id, totalRequests),
        };

        return res.status(200).json({
            success: true,
            data: {
                tenant: {
                    id: tenantDoc._id,
                    name: tenantDoc.name,
                    subdomain: tenantDoc.subdomain,
                },
                plan: {
                    id: plan.id,
                    name: plan.name,
                    monthlyIncludedRequests: plan.monthlyIncludedRequests,
                    overageRateUsd: plan.overageRateUsd,
                    rateLimitPerMinute: plan.rateLimitPerMinute,
                    quotaWarningThreshold: plan.quotaWarningThreshold,
                },
                stripeMode: getStripeMode(),
                stripeCustomerId: tenantDoc.billing?.stripeCustomerId || null,
                stripeSubscriptionId: tenantDoc.billing?.stripeSubscriptionId || null,
                hasActiveSubscription: Boolean(tenantDoc.billing?.stripeSubscriptionId),
                meterEventName: getMeterEventName(),
                cycle: {
                    start: cycleStart.toISOString(),
                    end: cycleEnd.toISOString(),
                },
                totals,
                sync: {
                    totalBuckets: buckets.length,
                    syncedBuckets,
                    pendingBuckets,
                    failedBuckets,
                    syncedRequests,
                    pendingRequests,
                    cron: getUsageSyncStatus(),
                },
                hourlySeries,
            },
        });
    } catch (error) {
        return next(error);
    }
};

// POST /api/billing/sync
export const triggerUsageSync = async (req, res, next) => {
    try {
        const body = req.body || {};
        const includeCurrentHour =
            body.includeCurrentHour !== undefined ? Boolean(body.includeCurrentHour) : true;

        const summary = await syncPendingUsage({
            includeCurrentHour,
            subdomain: req.tenant.subdomain,
        });

        if (summary.skipped && summary.reason === 'sync_already_in_progress') {
            return res.status(409).json({
                success: false,
                message: 'A usage sync job is already running. Please retry in a moment.',
                data: summary,
            });
        }

        return res.status(200).json({
            success: true,
            message:
                summary.syncedBuckets > 0
                    ? `Synced ${summary.syncedBuckets} bucket(s) (${summary.totalRequestsSynced} requests) in ${summary.mode} mode`
                    : `No pending usage buckets to sync for '${req.tenant.subdomain}'`,
            data: summary,
        });
    } catch (error) {
        return next(error);
    }
};

// POST /api/billing/checkout
export const createCheckout = async (req, res, next) => {
    try {
        const body = req.body || {};
        const requestedPlan = String(body.plan || 'pro').trim().toLowerCase();

        if (!VALID_PLANS.includes(requestedPlan)) {
            return res.status(400).json({
                success: false,
                message: `Invalid plan '${body.plan}'. Allowed: ${VALID_PLANS.join(', ')}`,
            });
        }

        if (requestedPlan === 'free') {
            return res.status(400).json({
                success: false,
                message: 'The free plan does not require a Stripe Checkout session.',
            });
        }

        if (!isStripeConfigured()) {
            return res.status(503).json({
                success: false,
                message:
                    'Stripe Checkout is unavailable in dry-run mode. Set STRIPE_SECRET_KEY in server/.env to enable live test Checkout.',
            });
        }

        const plan = getPlanConfig(requestedPlan);
        const priceId = process.env[plan.stripePriceEnvKey]?.trim();
        if (!priceId) {
            return res.status(503).json({
                success: false,
                message: `Missing environment variable ${plan.stripePriceEnvKey} for plan '${plan.id}'.`,
            });
        }

        const Tenant = getTenantModel();
        const tenantDoc = await Tenant.findById(req.tenant.id, 'subdomain billing').lean();
        if (!tenantDoc) {
            return res.status(404).json({
                success: false,
                message: 'Tenant not found in Master Registry',
            });
        }

        const successUrl = isValidHttpUrl(body.successUrl)
            ? body.successUrl.trim()
            : buildDefaultRedirectUrl(tenantDoc.subdomain, 'success');
        const cancelUrl = isValidHttpUrl(body.cancelUrl)
            ? body.cancelUrl.trim()
            : buildDefaultRedirectUrl(tenantDoc.subdomain, 'canceled');

        const session = await createMeteredCheckoutSession({
            stripeCustomerId: tenantDoc.billing?.stripeCustomerId || undefined,
            priceId,
            successUrl,
            cancelUrl,
            metadata: {
                tenantId: String(tenantDoc._id),
                subdomain: tenantDoc.subdomain,
                plan: plan.id,
            },
        });

        return res.status(200).json({
            success: true,
            data: {
                sessionId: session.id,
                url: session.url,
                plan: plan.id,
            },
        });
    } catch (error) {
        return next(error);
    }
};

// POST /api/billing/webhook (must receive raw Buffer via express.raw BEFORE express.json)
export const handleStripeWebhook = async (req, res, next) => {
    try {
        const signature = req.headers['stripe-signature'];
        if (!signature) {
            return res.status(400).json({
                success: false,
                message: 'Missing stripe-signature header',
            });
        }

        if (!Buffer.isBuffer(req.body)) {
            return res.status(400).json({
                success: false,
                message: 'Webhook requires raw request body buffer',
            });
        }

        let event;
        try {
            event = constructWebhookEvent(req.body, signature);
        } catch (err) {
            if (err.statusCode === 503) {
                return res.status(503).json({
                    success: false,
                    message: err.message,
                });
            }
            return res.status(400).json({
                success: false,
                message: `Webhook signature verification failed: ${err.message}`,
            });
        }

        const Tenant = getTenantModel();
        const obj = event.data?.object || {};

        switch (event.type) {
            case 'checkout.session.completed': {
                const customerId = typeof obj.customer === 'string' ? obj.customer : obj.customer?.id;
                const subscriptionId =
                    typeof obj.subscription === 'string' ? obj.subscription : obj.subscription?.id;
                const tenant = await findTenantForWebhook({
                    tenantId: obj.metadata?.tenantId,
                    subdomain: obj.metadata?.subdomain,
                    customerId,
                    subscriptionId,
                });

                if (tenant) {
                    const updates = {};
                    if (customerId) updates['billing.stripeCustomerId'] = customerId;
                    if (subscriptionId) updates['billing.stripeSubscriptionId'] = subscriptionId;

                    // Only upgrade plan immediately when paid or zero-initial metered signup
                    const isSettled =
                        obj.payment_status === 'paid' ||
                        obj.payment_status === 'no_payment_required';
                    if (isSettled && VALID_PLANS.includes(obj.metadata?.plan)) {
                        updates['billing.plan'] = obj.metadata.plan;
                    }

                    if (Object.keys(updates).length > 0) {
                        await Tenant.updateOne({ _id: tenant._id }, { $set: updates });
                    }
                    console.log(`[StripeWebhook] Linked checkout session for [${tenant.subdomain}]`);
                }
                break;
            }

            case 'customer.subscription.created':
            case 'customer.subscription.updated': {
                const customerId = typeof obj.customer === 'string' ? obj.customer : obj.customer?.id;
                const subscriptionId = obj.id;
                const item = obj.items?.data?.[0];
                const priceId = item?.price?.id || null;
                const matchedPlan = resolvePlanFromPriceId(priceId);
                // Stripe 2025-03-31.basil+ stores period bounds on subscription items
                const itemPeriodEnd = item?.current_period_end || null;

                const tenant = await findTenantForWebhook({
                    tenantId: obj.metadata?.tenantId,
                    subdomain: obj.metadata?.subdomain,
                    customerId,
                    subscriptionId,
                });

                if (tenant) {
                    const updates = {};
                    if (customerId) updates['billing.stripeCustomerId'] = customerId;
                    if (subscriptionId) updates['billing.stripeSubscriptionId'] = subscriptionId;

                    const activeStatuses = new Set(['active', 'trialing']);
                    if (matchedPlan && activeStatuses.has(obj.status)) {
                        updates['billing.plan'] = matchedPlan;
                    }

                    if (Object.keys(updates).length > 0) {
                        await Tenant.updateOne({ _id: tenant._id }, { $set: updates });
                    }
                    console.log(
                        `[StripeWebhook] ${event.type} [${tenant.subdomain}] status=${obj.status} plan=${matchedPlan || 'unchanged'} itemPeriodEnd=${itemPeriodEnd || 'n/a'}`
                    );
                }
                break;
            }

            case 'customer.subscription.deleted': {
                const customerId = typeof obj.customer === 'string' ? obj.customer : obj.customer?.id;
                const subscriptionId = obj.id;
                const tenant = await findTenantForWebhook({
                    tenantId: obj.metadata?.tenantId,
                    subdomain: obj.metadata?.subdomain,
                    customerId,
                    subscriptionId,
                });

                if (tenant) {
                    await Tenant.updateOne(
                        { _id: tenant._id },
                        {
                            $set: {
                                'billing.stripeSubscriptionId': null,
                                'billing.plan': 'free',
                            },
                        }
                    );
                    console.log(
                        `[StripeWebhook] Subscription canceled for [${tenant.subdomain}]; reverted to free`
                    );
                }
                break;
            }

            case 'invoice.paid':
            case 'invoice.payment_failed': {
                const customerId = typeof obj.customer === 'string' ? obj.customer : obj.customer?.id;
                // Basil+ API uses invoice.parent.subscription_details.subscription; fall back for older versions
                const subscriptionId =
                    obj.parent?.subscription_details?.subscription ||
                    (typeof obj.subscription === 'string' ? obj.subscription : null);
                const tenant = await findTenantForWebhook({ customerId, subscriptionId });
                console.log(
                    `[StripeWebhook] ${event.type} tenant=${tenant?.subdomain || 'unknown'} invoice=${obj.id || 'n/a'}`
                );
                break;
            }

            default:
                break;
        }

        return res.status(200).json({
            received: true,
            eventId: event.id,
            eventType: event.type,
        });
    } catch (error) {
        return next(error);
    }
};
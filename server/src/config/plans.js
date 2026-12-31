export const PLAN_CONFIG = {
    free: {
        id: 'free',
        name: 'Free',
        monthlyIncludedRequests: 1000,
        overageRateUsd: 0,
        rateLimitPerMinute: 30,
        quotaWarningThreshold: 0.8,
        stripePriceEnvKey: 'STRIPE_PRICE_ID_FREE',
    },
    pro: {
        id: 'pro',
        name: 'Pro',
        monthlyIncludedRequests: 10000,
        overageRateUsd: 0.002,
        rateLimitPerMinute: 120,
        quotaWarningThreshold: 0.8,
        stripePriceEnvKey: 'STRIPE_PRICE_ID_PRO',
    },
    enterprise: {
        id: 'enterprise',
        name: 'Enterprise',
        monthlyIncludedRequests: 100000,
        overageRateUsd: 0.001,
        rateLimitPerMinute: 300,
        quotaWarningThreshold: 0.8,
        stripePriceEnvKey: 'STRIPE_PRICE_ID_ENTERPRISE',
    },
};

export const VALID_PLANS = Object.keys(PLAN_CONFIG);

export const getPlanConfig = (plan = 'free') => {
    const key = String(plan || 'free').trim().toLowerCase();
    return PLAN_CONFIG[key] || PLAN_CONFIG.free;
};

export const calculateEstimatedOverage = (plan, totalRequests) => {
    const cfg = getPlanConfig(plan);
    const overageRequests = Math.max(0, Number(totalRequests || 0) - cfg.monthlyIncludedRequests);
    const estimatedOverageUsd = Number((overageRequests * cfg.overageRateUsd).toFixed(4));
    const quotaPercent =
        cfg.monthlyIncludedRequests > 0
            ? Number(((Number(totalRequests || 0) / cfg.monthlyIncludedRequests) * 100).toFixed(2))
            : 0;

    return {
        includedRequests: cfg.monthlyIncludedRequests,
        overageRequests,
        overageRateUsd: cfg.overageRateUsd,
        estimatedOverageUsd,
        quotaPercent,
        warningTriggered: quotaPercent >= cfg.quotaWarningThreshold * 100,
    };
};
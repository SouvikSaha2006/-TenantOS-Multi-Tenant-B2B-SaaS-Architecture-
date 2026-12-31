import Stripe from 'stripe';

let stripeInstance = null;

export const getMeterEventName = () =>
    process.env.STRIPE_METER_EVENT_NAME || 'tenantos_api_requests';

export const isStripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY?.trim());

export const getStripeMode = () => (isStripeConfigured() ? 'live' : 'dry-run');

export const getStripeClient = () => {
    if (!isStripeConfigured()) {
        return null;
    }
    if (!stripeInstance) {
        stripeInstance = new Stripe(process.env.STRIPE_SECRET_KEY.trim());
    }
    return stripeInstance;
};

// Keeps Stripe's identifier <= 100 chars and deterministic across retries
export const buildMeterEventIdentifier = (subdomain, bucketStart) => {
    const epochSec = Math.floor(new Date(bucketStart).getTime() / 1000);
    return `tenantos-${String(subdomain).toLowerCase()}-${epochSec}`.slice(0, 100);
};

// Stripe accepts timestamps within past 35 days up to 5 minutes in the future
const clampStripeTimestamp = (date = new Date()) => {
    const nowSec = Math.floor(Date.now() / 1000);
    const minSec = nowSec - 34 * 24 * 60 * 60;
    const maxSec = nowSec + 4 * 60;
    const targetSec = Math.floor(new Date(date).getTime() / 1000);
    if (!Number.isFinite(targetSec)) return nowSec;
    return Math.min(maxSec, Math.max(minSec, targetSec));
};

export const reportMeterUsage = async ({
    subdomain,
    stripeCustomerId,
    quantity,
    bucketStart,
    identifier,
}) => {
    const count = Math.max(0, Math.round(Number(quantity || 0)));
    if (count === 0) {
        return {
            skipped: true,
            mode: getStripeMode(),
            eventId: null,
            identifier: null,
            reason: 'zero_quantity',
        };
    }

    const eventName = getMeterEventName();
    const eventIdentifier = (identifier || buildMeterEventIdentifier(subdomain, bucketStart)).slice(
        0,
        100
    );
    const timestamp = clampStripeTimestamp(bucketStart);

    const stripe = getStripeClient();
    if (!stripe || !stripeCustomerId) {
        return {
            skipped: false,
            mode: 'dry-run',
            eventId: `dryrun_${eventIdentifier}`,
            eventName,
            identifier: eventIdentifier,
            timestamp,
            value: String(count),
            reason: !stripe ? 'stripe_key_not_configured' : 'missing_stripe_customer_id',
        };
    }

    const meterEvent = await stripe.billing.meterEvents.create({
        event_name: eventName,
        identifier: eventIdentifier,
        timestamp,
        payload: {
            stripe_customer_id: stripeCustomerId,
            value: String(count),
        },
    });

    return {
        skipped: false,
        mode: 'live',
        eventId: meterEvent.identifier || eventIdentifier,
        eventName: meterEvent.event_name,
        identifier: eventIdentifier,
        timestamp: meterEvent.timestamp,
        value: String(count),
        reason: null,
    };
};

// Note: metered prices do NOT accept a `quantity` field on Checkout line_items
export const createMeteredCheckoutSession = async ({
    stripeCustomerId,
    priceId,
    successUrl,
    cancelUrl,
    metadata = {},
}) => {
    const stripe = getStripeClient();
    if (!stripe) {
        const err = new Error('STRIPE_SECRET_KEY is not configured for live Checkout');
        err.statusCode = 503;
        throw err;
    }

    return stripe.checkout.sessions.create({
        mode: 'subscription',
        ...(stripeCustomerId ? { customer: stripeCustomerId } : {}),
        line_items: [{ price: priceId }],
        success_url: successUrl,
        cancel_url: cancelUrl,
        metadata,
    });
};

export const constructWebhookEvent = (rawBody, signature) => {
    const stripe = getStripeClient();
    const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!stripe || !secret) {
        const err = new Error('Stripe webhook secret or API key is not configured');
        err.statusCode = 503;
        throw err;
    }
    return stripe.webhooks.constructEvent(rawBody, signature, secret);
};
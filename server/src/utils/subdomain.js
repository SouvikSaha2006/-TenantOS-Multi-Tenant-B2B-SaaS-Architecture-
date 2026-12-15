const SUBDOMAIN_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,61}[a-z0-9])?$/;
const IPV4_REGEX = /^(\d{1,3}\.){3}\d{1,3}$/;
const RESERVED_SUBDOMAINS = new Set(['www', 'api', 'admin', 'app', 'mail']);

const normalizeHost = (rawHost = '') => {
    if (typeof rawHost !== 'string') return '';
    return rawHost.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
};

export const isValidSubdomain = (subdomain) => {
    if (typeof subdomain !== 'string') return false;
    const cleaned = subdomain.trim().toLowerCase();
    return SUBDOMAIN_REGEX.test(cleaned) && !RESERVED_SUBDOMAINS.has(cleaned);
};

export const extractSubdomainFromHost = (
    rawHost,
    baseDomain = process.env.BASE_DOMAIN || 'localhost'
) => {
    const host = normalizeHost(rawHost);
    const normalizedBase = normalizeHost(baseDomain);

    if (!host || IPV4_REGEX.test(host) || host === normalizedBase) {
        return null;
    }

    const suffix = `.${normalizedBase}`;
    if (!host.endsWith(suffix)) {
        return null;
    }

    const candidate = host.slice(0, -suffix.length);

    // Reject multi-level subdomains (e.g., "a.b.tenantos.com") and reserved/invalid names
    if (!candidate || candidate.includes('.') || !isValidSubdomain(candidate)) {
        return null;
    }

    return candidate;
};

export const resolveSubdomainFromRequest = (req) => {
    const rawHost = req.headers['x-forwarded-host'] || req.headers.host || '';
    const fromHost = extractSubdomainFromHost(rawHost);
    if (fromHost) {
        return fromHost;
    }

    // Dev-only header fallback for easier Postman/Thunder Client testing
    if (process.env.NODE_ENV !== 'production') {
        const headerSubdomain = req.headers['x-tenant-subdomain'];
        if (typeof headerSubdomain === 'string') {
            const cleaned = headerSubdomain.trim().toLowerCase();
            if (isValidSubdomain(cleaned)) {
                return cleaned;
            }
        }
    }

    return null;
};
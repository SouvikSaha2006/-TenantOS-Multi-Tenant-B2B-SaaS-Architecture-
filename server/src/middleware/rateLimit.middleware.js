// In-memory sliding-window rate limiter scoped per tenant + client IP
// Note: For multi-instance production deployments, replace the Map store with Redis.
export const createRateLimiter = ({
  windowMs = 15 * 60 * 1000, // 15 minutes
  maxRequests = 100,
  message = 'Too many requests. Please try again later.',
} = {}) => {
  const hits = new Map();

  return (req, res, next) => {
    const tenantKey = req.tenant?.subdomain || 'master';
    const clientIp = req.ip || req.socket?.remoteAddress || 'unknown';
    const key = `${tenantKey}:${clientIp}`;

    const now = Date.now();
    const record = hits.get(key) || { timestamps: [] };

    // Keep only timestamps inside the active sliding window
    record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

    if (record.timestamps.length >= maxRequests) {
      return res.status(429).json({
        success: false,
        message,
      });
    }

    record.timestamps.push(now);
    hits.set(key, record);

    return next();
  };
};
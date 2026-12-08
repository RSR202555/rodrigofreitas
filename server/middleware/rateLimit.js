const buckets = new Map();

/**
 * Creates a lightweight in-memory sliding-window rate limiter middleware keyed by client IP.
 */
export function createRateLimiter({ windowMs = 60_000, max = 30, message = 'Muitas tentativas. Aguarde alguns instantes e tente novamente.' } = {}) {
  return (req, res, next) => {
    const forwarded = req.headers['x-forwarded-for'];
    const clientIp =
      (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : null) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown';

    const key = `${req.baseUrl}:${req.path}:${clientIp}`;
    const now = Date.now();
    const entry = buckets.get(key);

    if (!entry || now - entry.windowStart > windowMs) {
      buckets.set(key, { windowStart: now, count: 1 });
      return next();
    }

    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: message });
    }

    // Periodic cleanup to avoid unbounded map growth in long-running instances
    if (buckets.size > 5000) {
      for (const [k, v] of buckets.entries()) {
        if (now - v.windowStart > windowMs) {
          buckets.delete(k);
        }
      }
    }

    return next();
  };
}

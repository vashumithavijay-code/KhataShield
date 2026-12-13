/**
 * Configurable in-memory fixed-window rate limiter middleware.
 * Protects authentication routes against brute-force and credential stuffing attacks.
 */

const activeStores = new Set();

const createRateLimiter = ({
  windowMs,
  max,
  message = 'Too many requests. Please try again later.',
  keyGenerator = (req) => req.ip || req.socket?.remoteAddress || 'unknown',
} = {}) => {
  const hits = new Map();
  activeStores.add(hits);

  // Periodically prune expired rate-limit buckets without holding Node event loop open
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }, 60 * 1000);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const resolvedWindowMs =
      typeof windowMs === 'function' ? windowMs() : windowMs;
    const resolvedMax = typeof max === 'function' ? max() : max;

    const effectiveWindow = Math.max(1000, Number(resolvedWindowMs) || 15 * 60 * 1000);
    const effectiveMax = Math.max(1, Number(resolvedMax) || 25);

    const key = keyGenerator(req);
    const now = Date.now();
    let record = hits.get(key);

    if (!record || record.resetAt <= now) {
      record = {
        count: 0,
        resetAt: now + effectiveWindow,
      };
    }

    record.count += 1;
    hits.set(key, record);

    const remaining = Math.max(0, effectiveMax - record.count);
    const retryAfterSeconds = Math.max(1, Math.ceil((record.resetAt - now) / 1000));

    res.setHeader('RateLimit-Limit', String(effectiveMax));
    res.setHeader('RateLimit-Remaining', String(remaining));
    res.setHeader('RateLimit-Reset', String(retryAfterSeconds));

    if (record.count > effectiveMax) {
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        message,
      });
    }

    return next();
  };
};

const authRateLimiter = createRateLimiter({
  windowMs: () => Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: () => {
    if (process.env.AUTH_RATE_LIMIT_MAX) {
      return Number(process.env.AUTH_RATE_LIMIT_MAX);
    }
    return process.env.NODE_ENV === 'production' ? 20 : 100;
  },
  message: 'Too many authentication attempts. Please wait a few minutes before retrying.',
});

const resetRateLimiters = () => {
  activeStores.forEach((store) => store.clear());
};

module.exports = {
  createRateLimiter,
  authRateLimiter,
  resetRateLimiters,
};

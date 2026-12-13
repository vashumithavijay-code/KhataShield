/**
 * Safe HTTP request logger.
 * Logs only method, path (without query strings), status code, and latency.
 * Never logs request bodies, headers, JWTs, passwords, or financial payloads.
 */
const requestLogger = (req, res, next) => {
  const shouldLog =
    process.env.LOG_REQUESTS === 'true' ||
    (process.env.NODE_ENV !== 'test' && process.env.LOG_REQUESTS !== 'false');

  if (!shouldLog) {
    return next();
  }

  const startedAt = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - startedAt;
    console.log(
      `[${new Date().toISOString()}] ${req.method} ${req.path} ${res.statusCode} ${durationMs}ms`
    );
  });

  return next();
};

module.exports = { requestLogger };

const buckets = new Map();

export function createRateLimit({ windowMs, max }) {
  return (request, response, next) => {
    const key = request.ip || "unknown";
    const now = Date.now();
    const current = buckets.get(key);
    if (!current || current.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    current.count += 1;
    if (current.count > max) return response.status(429).json({ error: "Too many requests. Try again later." });
    return next();
  };
}

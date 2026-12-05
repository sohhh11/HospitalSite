// Simple in-memory rate limiter: at most `max` requests per `windowMs` from one IP address.
// Counters reset when the server restarts, which is fine for a small site.
export function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // ip -> [timestamps]

  // Forget old entries now and then so memory does not grow.
  setInterval(() => {
    const now = Date.now();
    for (const [ip, list] of hits) {
      const recent = list.filter((t) => now - t < windowMs);
      if (recent.length) hits.set(ip, recent);
      else hits.delete(ip);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const recent = (hits.get(req.ip) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      res.set('Retry-After', String(Math.ceil(windowMs / 1000)));
      return res.status(429).json({ errors: [message] });
    }
    recent.push(now);
    hits.set(req.ip, recent);
    next();
  };
}

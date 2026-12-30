// Sliding-window limiter: allow(key) is true at most `max` times per `windowMs`.
function createLimiter({ max = 15, windowMs = 60000 } = {}) {
  const hits = new Map();
  return {
    allow(key) {
      const now = Date.now();
      const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
      if (list.length >= max) { hits.set(key, list); return false; }
      list.push(now);
      hits.set(key, list);
      if (hits.size > 2000) hits.delete(hits.keys().next().value);
      return true;
    },
  };
}
module.exports = { createLimiter };

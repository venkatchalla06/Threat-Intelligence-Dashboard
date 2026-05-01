const store = new Map<string, number[]>();

export function rateLimit(
  key: string,
  limit = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const hits = (store.get(key) ?? []).filter(t => now - t < windowMs);
  if (hits.length >= limit) return { allowed: false, remaining: 0 };
  hits.push(now);
  store.set(key, hits);
  if (store.size > 5_000) {
    for (const [k, ts] of store) {
      if (ts.every(t => now - t >= windowMs)) store.delete(k);
    }
  }
  return { allowed: true, remaining: limit - hits.length };
}

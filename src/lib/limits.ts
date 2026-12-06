// Shared limit primitives (D-10). The Rate Limiting binding is the approximate burst layer (10 or 60 s periods only);
// hour and day caps are exact D1 counters. Pure functions, dependencies injected, no module state.

/** ISO UTC start of the current hour or day, e.g. 2026-12-06T13:00:00Z. */
export function windowStart(now: Date, unit: 'hour' | 'day'): string {
  return now.toISOString().slice(0, unit === 'hour' ? 13 : 10) + (unit === 'hour' ? ':00:00Z' : 'T00:00:00Z');
}

/** One conditional upsert: true admits the call, false means the cap is reached. D1 serialises writes, so the edge is exact. */
export async function hit(db: D1Database, key: string, window: string, max: number): Promise<boolean> {
  const r = await db
    .prepare('INSERT INTO rate_counter (key, window, n) VALUES (?1, ?2, 1) ON CONFLICT(key, window) DO UPDATE SET n = n + 1 WHERE n < ?3')
    .bind(key, window, max)
    .run();
  return r.meta.changes === 1;
}

export async function count(db: D1Database, key: string, window: string): Promise<number> {
  const r = await db.prepare('SELECT n FROM rate_counter WHERE key = ?1 AND window = ?2').bind(key, window).first<{ n: number }>();
  return r?.n ?? 0;
}

/** Burst layer: the binding's success flag, key passed through unchanged. */
export async function burst(limiter: RateLimit, key: string): Promise<boolean> {
  return (await limiter.limit({ key })).success;
}

/** `kind:` + 32 hex chars of HMAC-SHA256(secret, `rl:` + raw): never the raw email or IP (the tombstone hash uses `tomb:`). */
export async function counterKey(secret: string, kind: string, raw: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode('rl:' + raw)));
  return kind + ':' + Array.from(mac.slice(0, 16), (b) => b.toString(16).padStart(2, '0')).join('');
}

import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { burst, count, counterKey, hit, windowStart } from '../src/lib/limits';

const W1 = '2026-12-06T13:00:00Z';
const W2 = '2026-12-06T14:00:00Z';

describe('hit', () => {
  it('admits calls 1..max, refuses max+1, and starts again in a new window', async () => {
    const key = 'seq';
    const results = [];
    for (let i = 0; i < 4; i++) results.push(await hit(env.DB, key, W1, 3));
    expect(results).toEqual([true, true, true, false]);
    expect(await count(env.DB, key, W1)).toBe(3);
    expect(await hit(env.DB, key, W2, 3)).toBe(true);
    expect(await count(env.DB, key, W2)).toBe(1);
  });

  it('admits exactly one of two parallel calls at the edge', async () => {
    const key = 'edge';
    await hit(env.DB, key, W1, 3);
    await hit(env.DB, key, W1, 3);
    const both = await Promise.all([hit(env.DB, key, W1, 3), hit(env.DB, key, W1, 3)]);
    expect(both.filter(Boolean)).toHaveLength(1);
    expect(await count(env.DB, key, W1)).toBe(3);
  });
});

describe('count', () => {
  it('is 0 for an unseen key', async () => {
    expect(await count(env.DB, 'never-seen', W1)).toBe(0);
  });
});

describe('windowStart', () => {
  it('truncates to the hour or the day in UTC', () => {
    const now = new Date('2026-12-06T13:47:12Z');
    expect(windowStart(now, 'hour')).toBe('2026-12-06T13:00:00Z');
    expect(windowStart(now, 'day')).toBe('2026-12-06T00:00:00Z');
  });
});

describe('counterKey', () => {
  const secret = 'test-only-fake-secret';
  it('is stable, differs per kind, and hides the raw value', async () => {
    const a = await counterKey(secret, 'otp-email', 'ann@example.com');
    expect(await counterKey(secret, 'otp-email', 'ann@example.com')).toBe(a);
    expect(await counterKey(secret, 'otp-ip', 'ann@example.com')).not.toBe(a);
    expect(await counterKey('other-secret', 'otp-email', 'ann@example.com')).not.toBe(a);
    expect(a).toMatch(/^otp-email:[0-9a-f]{32}$/);
    const ip = await counterKey(secret, 'otp-ip', '203.0.113.7');
    for (const k of [a, ip]) expect(k).not.toMatch(/ann|example|203|113/);
  });
});

describe('burst', () => {
  it('returns the limiter success flag and passes the key through unchanged', async () => {
    const seen: string[] = [];
    const fake = (success: boolean) => ({ limit: async ({ key }: { key: string }) => (seen.push(key), { success }) }) as RateLimit;
    expect(await burst(fake(true), 'k1')).toBe(true);
    expect(await burst(fake(false), 'k2')).toBe(false);
    expect(seen).toEqual(['k1', 'k2']);
  });
});

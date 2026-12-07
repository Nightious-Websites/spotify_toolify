import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import fixture from './fixtures/city-norm.json';
import { handleCities, lookupCity, normalizeCity, searchCities } from '../src/lib/cities';
import { needsSession } from '../src/lib/session-paths';
import { openLimiter } from './helpers/seed';

const middlewareSource = import.meta.glob('../src/middleware.ts', { query: '?raw', import: 'default', eager: true })['../src/middleware.ts'] as string;

const ROWS: [number, string, string, string | null, number, number, number][] = [
  [3128760, 'ES', 'Barcelona', 'Catalonia', 41.38879, 2.15899, 1_620_343],
  [3129168, 'ES', 'Badalona', 'Catalonia', 41.45004, 2.24741, 223_166],
  [3448439, 'BR', 'São Paulo', 'São Paulo', -23.5475, -46.63611, 10_021_295],
  ...Array.from({ length: 10 }, (_, i): [number, string, string, string | null, number, number, number] => [
    9000 + i, 'ES', `Bar${String.fromCharCode(97 + i)}town`, null, 40, -3, 1000 + i,
  ]),
];

beforeAll(async () => {
  await env.DB.batch(
    ROWS.map(([id, cc, name, region, lat, lon, pop]) =>
      env.DB.prepare('INSERT INTO cities (geoname_id, cc, name, name_norm, region, lat, lon, population) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(id, cc, name, normalizeCity(name), region, lat, lon, pop),
    ),
  );
});

describe('normalizeCity', () => {
  it.each(fixture)('normalises $in', ({ in: input, out }) => {
    expect(normalizeCity(input)).toBe(out);
  });
});

describe('searchCities', () => {
  it('returns at most 8 cities ordered by population', async () => {
    const hits = await searchCities(env.DB, 'ES', 'bar');
    expect(hits).toHaveLength(8);
    expect(hits[0]).toEqual({ geonameId: 3128760, name: 'Barcelona', region: 'Catalonia' });
    expect(hits.map((h) => h.geonameId).slice(1)).toEqual([9009, 9008, 9007, 9006, 9005, 9004, 9003]);
  });
  it('matches accent- and case-insensitively', async () => {
    expect((await searchCities(env.DB, 'BR', 'SAO')).map((h) => h.name)).toEqual(['São Paulo']);
    expect((await searchCities(env.DB, 'BR', 'são p')).map((h) => h.name)).toEqual(['São Paulo']);
  });
  it('is scoped to the country', async () => {
    expect(await searchCities(env.DB, 'BR', 'bar')).toEqual([]);
  });
  it('returns nothing for a prefix under 2 characters', async () => {
    expect(await searchCities(env.DB, 'ES', 'b')).toEqual([]);
    expect(await searchCities(env.DB, 'ES', ' b ')).toEqual([]);
  });
});

describe('lookupCity', () => {
  it('returns coordinates, and null for an unknown id', async () => {
    expect(await lookupCity(env.DB, 3129168)).toEqual({
      geonameId: 3129168, cc: 'ES', name: 'Badalona', region: 'Catalonia', lat: 41.45004, lon: 2.24741,
    });
    expect(await lookupCity(env.DB, 1)).toBeNull();
  });
});

describe('handleCities', () => {
  const get = (qs: string) => handleCities(new URL(`https://x.test/api/finder/cities?${qs}`), env.DB, { limiter: openLimiter(), ip: '203.0.113.7' });

  it('returns { ok, cities: [{ id, name, region }] } with at most 8 entries and safe headers', async () => {
    const r = await get('cc=ES&q=barce');
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toBe('application/json');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(await r.json()).toEqual({ ok: true, cities: [{ id: 3128760, name: 'Barcelona', region: 'Catalonia' }] });
    expect(((await (await get('cc=ES&q=bar')).json()) as { cities: unknown[] }).cities).toHaveLength(8);
  });
  it.each(['q=barc', 'cc=zz&q=barc', 'cc=ESP&q=barc', 'cc=ZZ&q=barc', 'cc=&q=barc'])('rejects an unknown country (%s)', async (qs) => {
    const r = await get(qs);
    expect(r.status).toBe(400);
    expect(await r.json()).toEqual({ ok: false, code: 'bad_request' });
  });
  it('returns an empty list for a short or missing q, and never errors on a long q', async () => {
    for (const qs of ['cc=ES', 'cc=ES&q=b', 'cc=ES&q=']) {
      const r = await get(qs);
      expect([r.status, await r.json()]).toEqual([200, { ok: true, cities: [] }]);
    }
    expect((await get(`cc=ES&q=${'a'.repeat(500)}`)).status).toBe(200);
  });
  it('treats a quote in q as data', async () => {
    expect((await get("cc=ES&q=ba'; DROP TABLE cities;--")).status).toBe(200);
    expect(await lookupCity(env.DB, 3128760)).not.toBeNull();
  });
});

// IN-07: the public typeahead has a burst limit per IP bucket and never loads a session.
describe('the cities endpoint limit', () => {
  const url = new URL('https://x.test/api/finder/cities?cc=ES&q=barce');

  it('answers 429 rate_limited without touching the database when the burst is spent, keyed by the IP bucket', async () => {
    const keys: string[] = [];
    const limiter = { limit: async ({ key }: { key: string }) => (keys.push(key), { success: false }) } as RateLimit;
    const touched = vi.spyOn(env.DB, 'prepare');
    const r = await handleCities(url, env.DB, { limiter, ip: '2001:db8:1:2:3:4:5:6' });
    expect([r.status, await r.json()]).toEqual([429, { ok: false, code: 'rate_limited' }]);
    expect(keys).toEqual(['cities:2001:db8:1:2::/64']);
    expect(touched).not.toHaveBeenCalled();
    touched.mockRestore();
  });

  it('with the real CITIES_READ binding the call past the limit is refused and another IP bucket is unaffected', async () => {
    const who = (n: number) => ({ limiter: env.CITIES_READ, ip: `198.51.100.${n}` });
    const statuses = [];
    for (let i = 0; i < 5; i++) statuses.push((await handleCities(url, env.DB, who(200))).status);
    expect(statuses).toContain(429);
    expect(statuses[0]).toBe(200);
    expect((await handleCities(url, env.DB, who(201))).status).toBe(200);
  });

  it('the middleware loads no session for the cities path and still does for every other finder, admin and api path', () => {
    expect(needsSession('/api/finder/cities')).toBe(false);
    for (const p of ['/finder', '/finder/post', '/admin/reports', '/api/finder/post', '/api/admin/report-action']) expect(needsSession(p)).toBe(true);
    for (const p of ['/', '/privacy', '/finderx', '/api/auth/get-session', '/api/finder/cities/extra-not-public']) expect(needsSession(p)).toBe(p.endsWith('extra-not-public'));
    expect(middlewareSource).toMatch(/if \(needsSession\(pathname\)\)/);
  });
});

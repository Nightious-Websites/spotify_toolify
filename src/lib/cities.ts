import { isCountry } from '../config/countries';
import { burst } from './limits';
import { ipBucket } from './waitlist';

// City lookup over the GeoNames `cities` table (D-11). Seed: scripts/seed-cities.py. Data: GeoNames, CC BY 4.0.

/** Same algorithm as norm() in scripts/seed-cities.py (shared fixture: test/fixtures/city-norm.json). */
export function normalizeCity(s: string): string {
  const t = s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
  return Array.from(t).slice(0, 80).join('');
}

export type CityHit = { geonameId: number; name: string; region: string | null };

/** At most 8 cities of one country whose normalised name starts with q, biggest first. Under 2 code points: none. */
export async function searchCities(db: D1Database, cc: string, q: string): Promise<CityHit[]> {
  const n = normalizeCity(q);
  if (Array.from(n).length < 2) return [];
  const { results } = await db
    .prepare(
      'SELECT geoname_id, name, region FROM cities WHERE cc = ?1 AND name_norm >= ?2 AND name_norm < ?3 ORDER BY population DESC LIMIT 8',
    )
    .bind(cc, n, n + '￿')
    .all<{ geoname_id: number; name: string; region: string | null }>();
  return results.map((r) => ({ geonameId: r.geoname_id, name: r.name, region: r.region }));
}

export type City = { geonameId: number; cc: string; name: string; region: string | null; lat: number; lon: number };

export async function lookupCity(db: D1Database, id: number): Promise<City | null> {
  const r = await db
    .prepare('SELECT geoname_id, cc, name, region, lat, lon FROM cities WHERE geoname_id = ?1')
    .bind(id)
    .first<{ geoname_id: number; cc: string; name: string; region: string | null; lat: number; lon: number }>();
  return r ? { geonameId: r.geoname_id, cc: r.cc, name: r.name, region: r.region, lat: r.lat, lon: r.lon } : null;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'x-content-type-options': 'nosniff' } });

/** GET /api/finder/cities?cc=ES&q=barc: public, read-only; bound parameters, cc allow-listed. One burst limit per IP bucket (IN-07), no session. */
export async function handleCities(url: URL, db: D1Database, gate: { limiter: RateLimit; ip: string | null }): Promise<Response> {
  if (!(await burst(gate.limiter, `cities:${ipBucket(gate.ip)}`))) return json({ ok: false, code: 'rate_limited' }, 429);
  const cc = (url.searchParams.get('cc') ?? '').toUpperCase();
  if (!isCountry(cc)) return json({ ok: false, code: 'bad_request' }, 400);
  try {
    const hits = await searchCities(db, cc, url.searchParams.get('q') ?? '');
    return json({ ok: true, cities: hits.map((h) => ({ id: h.geonameId, name: h.name, region: h.region })) });
  } catch (e) {
    console.error('cities_error', e instanceof Error ? e.name : 'unknown');
    return json({ ok: false, code: 'server_error' }, 500);
  }
}

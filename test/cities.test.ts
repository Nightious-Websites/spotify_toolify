import { env } from 'cloudflare:workers';
import { beforeAll, describe, expect, it } from 'vitest';
import fixture from './fixtures/city-norm.json';
import { lookupCity, normalizeCity, searchCities } from '../src/lib/cities';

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

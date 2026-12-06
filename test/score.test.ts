import { describe, expect, it } from 'vitest';
import { CITY_RADIUS_KM } from '../src/config/finder';
import { normalizeCity } from '../src/lib/cities';
import { cityAgrees, compareClues, compareRanked, haversineKm, scoreCandidate, type Place, type ScoreSide } from '../src/lib/score';

const KM_PER_DEG = (2 * Math.PI * 6371.0088) / 360;
const BARCELONA = { lat: 41.38879, lon: 2.15899 };
const BADALONA = { lat: 41.45004, lon: 2.24741 };

const city = (over: Partial<Place> = {}): Place => ({ geonameId: 1, norm: '', lat: 10, lon: 20, ...over });
// A point exactly `km` due north along a meridian.
const northOf = (p: Place, km: number): Place => city({ geonameId: 2, lat: p.lat! + km / KM_PER_DEG, lon: p.lon });
const text = (name: string): Place => city({ geonameId: null, norm: normalizeCity(name), lat: null, lon: null });

const side = (over: Partial<ScoreSide> = {}): ScoreSide => ({
  cc: 'ES', geonameId: null, cityNorm: '', lat: null, lon: null, age: null, sign: null, listens: null, listensOther: null,
  joinedMonth: null, joinedYear: null, artists: null, genreNorm: null, songNorm: null, ...over,
});
const barcelona = (over: Partial<ScoreSide> = {}) => side({ geonameId: 3128760, cityNorm: 'barcelona', ...BARCELONA, ...over });
const madrid = (over: Partial<ScoreSide> = {}) => side({ geonameId: 3117735, cityNorm: 'madrid', lat: 40.4165, lon: -3.70256, ...over });

describe('city agreement (D-08)', () => {
  it('Barcelona to Badalona is 10.0 km and agrees', () => {
    expect(haversineKm(BARCELONA, BADALONA).toFixed(1)).toBe('10.0');
    expect(cityAgrees(city({ ...BARCELONA }), city({ geonameId: 2, ...BADALONA }))).toBe(true);
  });

  it('a point 60.0 km away agrees', () => {
    const a = city({ lat: 41, lon: 2 });
    expect(haversineKm({ lat: 41, lon: 2 }, northOf(a, 60) as { lat: number; lon: number }).toFixed(1)).toBe('60.0');
    expect(cityAgrees(a, northOf(a, 60))).toBe(true);
  });

  it('a point 60.1 km away does not agree', () => {
    const a = city({ lat: 41, lon: 2 });
    expect(cityAgrees(a, northOf(a, 60.1))).toBe(false);
  });

  it('the default radius equals CITY_RADIUS_KM', () => {
    const a = city({ lat: 41, lon: 2 });
    expect(CITY_RADIUS_KM).toBe(60);
    expect(cityAgrees(a, northOf(a, CITY_RADIUS_KM))).toBe(true);
    expect(cityAgrees(a, northOf(a, CITY_RADIUS_KM + 0.1))).toBe(false);
    const cand = (km: number) => {
      const p = northOf(city({ ...BARCELONA }), km);
      return { own: side({ geonameId: 2, cityNorm: 'x', lat: p.lat, lon: p.lon }), twin: madrid() };
    };
    // Scorer default radius: a candidate whose own city is just inside or outside of the viewer twin's.
    const v = { own: madrid(), twin: barcelona() };
    expect(scoreCandidate(v, cand(CITY_RADIUS_KM)).forwardCity).toBe(true);
    expect(scoreCandidate(v, cand(CITY_RADIUS_KM + 0.1)).forwardCity).toBe(false);
  });

  it('the same geoname id agrees even with missing coordinates', () => {
    expect(cityAgrees(city({ geonameId: 7, lat: null, lon: null }), city({ geonameId: 7, lat: null, lon: null }))).toBe(true);
  });

  it('two different GeoNames cities without coordinates do not agree', () => {
    expect(cityAgrees(city({ geonameId: 7, lat: null, lon: null }), city({ geonameId: 8 }))).toBe(false);
  });

  it('free text agrees with equal normalised free text: case, accent, width and spacing', () => {
    expect(cityAgrees(text('Springfield'), text('springfield '))).toBe(true);
    expect(cityAgrees(text('Málaga'), text('MALAGA'))).toBe(true);
    expect(cityAgrees(text('Ｓpringfield'), text('springfield'))).toBe(true);
    expect(cityAgrees(text('New   York'), text('new york'))).toBe(true);
  });

  it('free text matches exactly only: a near miss does not agree', () => {
    expect(cityAgrees(text('Springfield'), text('Springfiel'))).toBe(false);
    expect(cityAgrees(text('Springfield'), text('Springfields'))).toBe(false);
  });

  it('empty free text never agrees', () => {
    expect(cityAgrees(text(''), text('   '))).toBe(false);
  });

  it('free text never agrees with a GeoNames city, even with the same name', () => {
    const geo = city({ geonameId: 5, norm: 'springfield', lat: 39.8, lon: -89.65 });
    expect(cityAgrees(text('Springfield'), geo)).toBe(false);
    expect(cityAgrees(geo, text('Springfield'))).toBe(false);
  });

  it('equal city in two countries does not agree in scoreCandidate', () => {
    const v = { own: madrid(), twin: barcelona() };
    const c = { own: barcelona({ cc: 'PT' }), twin: madrid() };
    expect(scoreCandidate(v, c).forwardCity).toBe(false);
  });
});

describe('tiers (D-08)', () => {
  const v = { own: madrid(), twin: barcelona() };
  it('both directions agree on city is mutual (0)', () => {
    expect(scoreCandidate(v, { own: barcelona(), twin: madrid() }).tier).toBe(0);
  });
  it('one direction is one-way (1), forward or reverse', () => {
    expect(scoreCandidate(v, { own: barcelona(), twin: barcelona() }).tier).toBe(1);
    expect(scoreCandidate(v, { own: madrid(), twin: madrid() }).tier).toBe(1);
  });
  it('neither direction is country only (2)', () => {
    expect(scoreCandidate(v, { own: madrid(), twin: barcelona() }).tier).toBe(2);
  });
});

describe('clue comparison (D-08)', () => {
  it('artists overlap agrees, no overlap differs, an empty side is missing', () => {
    expect(compareClues(side({ artists: ['a', 'b'] }), side({ artists: ['b', 'c'] })).artists).toBe('agrees');
    expect(compareClues(side({ artists: ['a'] }), side({ artists: ['c'] })).artists).toBe('differs');
    expect(compareClues(side({ artists: ['a'] }), side({ artists: null })).artists).toBe('missing');
  });
  it('joined: same month and year agrees, same month with another year differs, one side null is missing', () => {
    const j = (m: number | null, y: number | null) => side({ joinedMonth: m, joinedYear: y });
    expect(compareClues(j(5, 2020), j(5, 2020)).joined).toBe('agrees');
    expect(compareClues(j(5, 2020), j(5, 2021)).joined).toBe('differs');
    expect(compareClues(j(5, 2020), j(null, null)).joined).toBe('missing');
  });
  it('a clue one side did not give is missing, and scores zero', () => {
    expect(compareClues(side({ age: 30 }), side()).age).toBe('missing');
    expect(scoreCandidate({ own: side({ cc: 'ES' }), twin: side({ age: 30 }) }, { own: side(), twin: side() }).score).toBe(0);
  });
});

describe('ranking (D-08)', () => {
  const r = (over: Partial<{ tier: number; score: number; publishedAt: string; id: string }> = {}) => ({ tier: 0, score: 0, publishedAt: '2026-12-01T00:00:00Z', id: 'b', ...over });
  it('tier first, then score descending', () => {
    expect(compareRanked(r({ tier: 0 }), r({ tier: 1, score: 9 }))).toBeLessThan(0);
    expect(compareRanked(r({ score: 3 }), r({ score: 1 }))).toBeLessThan(0);
  });
  it('equal tier and score: newer publishedAt first', () => {
    expect(compareRanked(r({ publishedAt: '2026-12-02T00:00:00Z' }), r())).toBeLessThan(0);
  });
  it('equal tier, score and time: id ascending, and equal only for the same id', () => {
    expect(compareRanked(r({ id: 'a' }), r({ id: 'b' }))).toBeLessThan(0);
    expect(compareRanked(r({ id: 'c' }), r({ id: 'b' }))).toBeGreaterThan(0);
    expect(compareRanked(r(), r())).toBe(0);
  });
  it('sorting any permutation gives one order', () => {
    const rows = [r({ id: 'a' }), r({ id: 'b', score: 2 }), r({ id: 'c', tier: 1 }), r({ id: 'd', publishedAt: '2026-12-05T00:00:00Z' }), r({ id: 'e' })];
    const want = [...rows].sort(compareRanked).map((x) => x.id);
    expect(want).toEqual(['b', 'd', 'a', 'e', 'c']);
    expect([...rows].reverse().sort(compareRanked).map((x) => x.id)).toEqual(want);
  });
});

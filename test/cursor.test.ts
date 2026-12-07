import { describe, expect, it } from 'vitest';
import { CURSOR_TTL_MINUTES } from '../src/config/finder';
import { decodeCursor, encodeCursor, filterTag } from '../src/lib/cursor';

const KEY = 'test-only-fake-cursor-key';
const NOW = new Date('2026-12-06T12:00:00Z');
const TAG = filterTag({});
const POS = { tier: 1 as const, score: 2, publishedAt: '2026-12-06T10:00:00.000Z', id: 'post-1' };

describe('cursor', () => {
  it('decodes what it encoded', async () => {
    expect(await decodeCursor(await encodeCursor(POS, KEY, TAG, NOW), KEY, TAG, NOW)).toEqual(POS);
  });

  it('is opaque url-safe text', async () => {
    expect(await encodeCursor(POS, KEY, TAG, NOW)).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it('a flipped character in the payload or the signature decodes to null', async () => {
    const c = await encodeCursor(POS, KEY, TAG, NOW);
    const flip = (i: number) => c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1);
    expect(await decodeCursor(flip(3), KEY, TAG, NOW)).toBeNull();
    expect(await decodeCursor(flip(c.length - 2), KEY, TAG, NOW)).toBeNull();
  });

  it('another key decodes to null', async () => {
    expect(await decodeCursor(await encodeCursor(POS, KEY, TAG, NOW), KEY + 'x', TAG, NOW)).toBeNull();
  });

  it('a validly signed payload of the wrong shape decodes to null', async () => {
    expect(await decodeCursor(await encodeCursor({ ...POS, tier: 7 as never }, KEY, TAG, NOW), KEY, TAG, NOW)).toBeNull();
    expect(await decodeCursor(await encodeCursor({ ...POS, id: 5 as never }, KEY, TAG, NOW), KEY, TAG, NOW)).toBeNull();
  });

  it('non-base64, empty and structureless strings decode to null and never throw', async () => {
    for (const s of ['', '.', '!!!.???', 'abc', 'a.b.c', '%%%', 'e30.e30']) expect(await decodeCursor(s, KEY, TAG, NOW)).toBeNull();
  });

  it('is bound to its filter set: another set decodes to null, the same set in any order does not (WR-03)', async () => {
    const c = await encodeCursor(POS, KEY, filterTag({ tier: 'city', mutualOnly: true }), NOW);
    expect(await decodeCursor(c, KEY, filterTag({ mutualOnly: true, tier: 'city' }), NOW)).toEqual(POS);
    for (const other of [{}, { tier: 'city' as const }, { tier: 'country' as const, mutualOnly: true }, { mutualOnly: true }]) {
      expect(await decodeCursor(c, KEY, filterTag(other), NOW)).toBeNull();
    }
  });

  it(`expires after ${CURSOR_TTL_MINUTES} minutes and is refused from the future (WR-03)`, async () => {
    const c = await encodeCursor(POS, KEY, TAG, NOW);
    const at = (min: number) => new Date(NOW.getTime() + min * 60_000);
    expect(await decodeCursor(c, KEY, TAG, at(CURSOR_TTL_MINUTES))).toEqual(POS);
    expect(await decodeCursor(c, KEY, TAG, at(CURSOR_TTL_MINUTES + 1))).toBeNull();
    expect(await decodeCursor(c, KEY, TAG, at(-1))).toBeNull();
  });
});

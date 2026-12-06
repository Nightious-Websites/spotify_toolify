import { describe, expect, it } from 'vitest';
import { decodeCursor, encodeCursor } from '../src/lib/cursor';

const KEY = 'test-only-fake-cursor-key';
const POS = { tier: 1 as const, score: 2, publishedAt: '2026-12-06T10:00:00.000Z', id: 'post-1' };

describe('cursor', () => {
  it('decodes what it encoded', async () => {
    expect(await decodeCursor(await encodeCursor(POS, KEY), KEY)).toEqual(POS);
  });

  it('is opaque url-safe text', async () => {
    expect(await encodeCursor(POS, KEY)).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it('a flipped character in the payload or the signature decodes to null', async () => {
    const c = await encodeCursor(POS, KEY);
    const flip = (i: number) => c.slice(0, i) + (c[i] === 'A' ? 'B' : 'A') + c.slice(i + 1);
    expect(await decodeCursor(flip(3), KEY)).toBeNull();
    expect(await decodeCursor(flip(c.length - 2), KEY)).toBeNull();
  });

  it('another key decodes to null', async () => {
    expect(await decodeCursor(await encodeCursor(POS, KEY), KEY + 'x')).toBeNull();
  });

  it('a validly signed payload of the wrong shape decodes to null', async () => {
    expect(await decodeCursor(await encodeCursor({ ...POS, tier: 7 as never }, KEY), KEY)).toBeNull();
    expect(await decodeCursor(await encodeCursor({ ...POS, id: 5 as never }, KEY), KEY)).toBeNull();
  });

  it('non-base64, empty and structureless strings decode to null and never throw', async () => {
    for (const s of ['', '.', '!!!.???', 'abc', 'a.b.c', '%%%', 'e30.e30']) expect(await decodeCursor(s, KEY)).toBeNull();
  });
});

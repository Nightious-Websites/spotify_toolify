import { describe, expect, it } from 'vitest';
import { safeNext } from '../src/lib/next-path';

describe('safeNext', () => {
  it('keeps internal finder and admin paths', () => {
    for (const p of ['/finder/requests', '/finder?x=1', '/finder', '/admin/reports', '/finder/settings#top'])
      expect(safeNext(p)).toBe(p);
  });

  it('falls back to /finder for everything else', () => {
    const bad = [
      '//evil.example',
      '/\\evil',
      'https://evil.example',
      '/finder//x',
      '/finder/\\x',
      'javascript:alert(1)',
      '/finderx',
      '/other',
      '/finder/../evil',
      '/finder/\u0000',
      '/finder/' + 'a'.repeat(200),
      '',
      null,
      undefined,
    ];
    for (const p of bad) expect(safeNext(p)).toBe('/finder');
  });
});

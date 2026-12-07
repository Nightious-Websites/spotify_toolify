import { describe, expect, it } from 'vitest';

// Security audit note: a caught error object can carry a D1 message with an address, an id or a SQL fragment. Pages and routes log its name only.
const files = import.meta.glob('../src/**/*.{ts,astro}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

describe('server logging', () => {
  it('no console call in src passes a caught error object (or its message or stack); only the name or a code is logged', () => {
    const offenders: string[] = [];
    for (const [file, text] of Object.entries(files)) {
      text.split('\n').forEach((line, i) => {
        if (!/console\.(error|warn|log|info)\(/.test(line)) return;
        if (/,\s*(e|err|error)\s*\)/.test(line) || /\b(e|err|error)\.(message|stack|cause)\b/.test(line)) offenders.push(`${file.replace('../', '')}:${i + 1}`);
      });
    }
    expect(offenders).toEqual([]);
  });

  it('the finder pages name the error and say nothing more', () => {
    for (const f of ['../src/pages/finder/index.astro', '../src/pages/finder/requests.astro']) {
      expect(files[f]).toMatch(/console\.error\('[a-z ]+ failed', e instanceof Error \? e\.name : 'unknown'\)/);
    }
  });
});

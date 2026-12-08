import { describe, expect, it, vi } from 'vitest';
// Astro's own origin-check middleware, the code that runs for every on-demand route when `security.checkOrigin` is true. It is not a public
// export, so it is imported by path; the version is pinned in package.json, and this test is what notices an upgrade that moves it.
import { createOriginCheckMiddleware } from '../node_modules/astro/dist/core/app/origin-check.js';

const config = import.meta.glob('../astro.config.mjs', { query: '?raw', import: 'default', eager: true })['../astro.config.mjs'] as string;
const SITE = 'https://toolify.services';
const FORM = 'application/x-www-form-urlencoded';

const through = async (path: string, init: { method?: string; type?: string; origin?: string; site?: string }) => {
  const headers = new Headers({ 'content-type': init.type ?? FORM });
  if (init.origin) headers.set('origin', init.origin);
  if (init.site) headers.set('sec-fetch-site', init.site);
  const request = new Request(`${SITE}${path}`, { method: init.method ?? 'POST', headers, body: init.method === 'GET' ? null : 'x=1' });
  const next = vi.fn(async () => new Response('reached'));
  const res = await (createOriginCheckMiddleware() as unknown as (c: unknown, n: () => Promise<Response>) => Promise<Response>)({ request, url: new URL(request.url), isPrerendered: false }, next);
  return { res, next };
};

describe('security.checkOrigin', () => {
  it('is stated as true in astro.config.mjs', () => {
    expect(config).toMatch(/security:\s*\{\s*checkOrigin:\s*true\s*\}/);
  });

  it.each(['/api/finder/decide', '/api/finder/data-request', '/api/admin/report-action', '/api/auth/sign-out', '/finder/settings'])(
    'a cross-origin form POST to %s is a 403 and never reaches the route',
    async (path) => {
      for (const h of [{ origin: 'https://evil.test' }, { origin: 'https://evil.test', site: 'cross-site' }, { site: 'same-site' }]) {
        const { res, next } = await through(path, h);
        expect(res.status).toBe(403);
        expect(next).not.toHaveBeenCalled();
      }
      for (const type of ['multipart/form-data; boundary=x', 'text/plain']) expect((await through(path, { type, origin: 'https://evil.test' })).res.status).toBe(403);
    },
  );

  it('the same-origin form POST and a safe GET pass through', async () => {
    expect((await through('/api/finder/decide', { origin: SITE, site: 'same-origin' })).res.status).toBe(200);
    expect((await through('/api/finder/decide', { origin: SITE })).res.status).toBe(200);
    expect((await through('/finder', { method: 'GET', origin: 'https://evil.test' })).res.status).toBe(200);
  });

  // RFC 8058 (02.1-18, RESEARCH Open Question 3): the one-click POST to the unsubscribe route needs no exemption.
  describe('/finder/unsubscribe', () => {
    const PATH = '/finder/unsubscribe?t=x';
    const MULTIPART = 'multipart/form-data; boundary=x';

    it('a one-click POST with no Origin and no Sec-Fetch-Site passes', async () => {
      expect((await through(PATH, {})).res.status).toBe(200);
    });

    it('a same-origin form POST passes', async () => {
      expect((await through(PATH, { origin: SITE, site: 'same-origin' })).res.status).toBe(200);
    });

    it('a cross-site form POST (the Origin of another site) is refused and never reaches the route', async () => {
      const { res, next } = await through(PATH, { origin: 'https://evil.test' });
      expect(`${res.status} ${next.mock.calls.length}`).toBe('403 0');
    });

    it('a POST with Sec-Fetch-Site cross-site and no Origin is refused', async () => {
      const { res, next } = await through(PATH, { site: 'cross-site' });
      expect(`${res.status} ${next.mock.calls.length}`).toBe('403 0');
    });

    it('a cross-site multipart POST is refused, and a no-Origin multipart one-click passes', async () => {
      expect((await through(PATH, { type: MULTIPART, origin: 'https://evil.test' })).res.status).toBe(403);
      expect((await through(PATH, { type: MULTIPART })).res.status).toBe(200);
    });
  });
});

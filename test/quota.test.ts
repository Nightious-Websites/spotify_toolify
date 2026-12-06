import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { CARD_VIEWS_PER_DAY, FILTERS_PER_HOUR } from '../src/config/finder';
import { admitCards, admitFilter, flagRepeatOffender } from '../src/lib/quota';
import { bulkPosts, clearBulk, createUser, truncate } from './helpers/seed';

const NOW = new Date('2026-12-06T12:00:00Z');
const DAY = 86_400_000;
const newUser = () => createUser(env.DB, { email: `u${crypto.randomUUID()}@example.com` });
const ids = (n: number) => Array.from({ length: n }, (_, i) => `bp${i}`);

beforeEach(async () => {
  await truncate(env.DB, ['card_view', 'rate_counter', 'reports', 'post_contacts', 'posts']);
  await clearBulk(env.DB);
});

describe('admitFilter', () => {
  it('admits 60 per hour with a falling remaining count, refuses the 61st, and resets next hour', async () => {
    const u = await newUser();
    let last = { ok: true, remaining: -1 };
    for (let i = 0; i < FILTERS_PER_HOUR; i++) last = await admitFilter(env.DB, u, NOW);
    expect(last).toEqual({ ok: true, remaining: 0 });
    expect(await admitFilter(env.DB, u, NOW)).toEqual({ ok: false, remaining: 0 });
    expect((await admitFilter(env.DB, u, new Date(NOW.getTime() + 3_600_000))).ok).toBe(true);
  });

  it('counts each viewer separately', async () => {
    const [a, b] = [await newUser(), await newUser()];
    for (let i = 0; i < FILTERS_PER_HOUR; i++) await admitFilter(env.DB, a, NOW);
    expect((await admitFilter(env.DB, b, NOW)).remaining).toBe(FILTERS_PER_HOUR - 1);
  });
});

describe('admitCards', () => {
  it('admits up to 300 distinct cards a day and refuses the 301st', async () => {
    const u = await newUser();
    await bulkPosts(env.DB, CARD_VIEWS_PER_DAY + 1, NOW);
    const first = await admitCards(env.DB, u, ids(CARD_VIEWS_PER_DAY), NOW);
    expect(first).toHaveLength(CARD_VIEWS_PER_DAY);
    expect(await admitCards(env.DB, u, [`bp${CARD_VIEWS_PER_DAY}`], NOW)).toEqual([]);
  });

  it('re-viewing a seen card does not count again, even at the cap', async () => {
    const u = await newUser();
    await bulkPosts(env.DB, CARD_VIEWS_PER_DAY + 1, NOW);
    await admitCards(env.DB, u, ids(CARD_VIEWS_PER_DAY), NOW);
    expect(await admitCards(env.DB, u, ['bp0', 'bp1'], NOW)).toEqual(['bp0', 'bp1']);
    const n = await env.DB.prepare('SELECT count(*) AS n FROM card_view WHERE viewer_id = ?').bind(u).first<{ n: number }>();
    expect(n!.n).toBe(CARD_VIEWS_PER_DAY);
  });

  it('a partial page admits only what fits, in order', async () => {
    const u = await newUser();
    await bulkPosts(env.DB, CARD_VIEWS_PER_DAY + 1, NOW);
    await admitCards(env.DB, u, ids(CARD_VIEWS_PER_DAY - 1), NOW);
    expect(await admitCards(env.DB, u, ['bp299', 'bp300'], NOW)).toEqual(['bp299']);
  });

  it('the next UTC day starts a fresh count', async () => {
    const u = await newUser();
    await bulkPosts(env.DB, CARD_VIEWS_PER_DAY + 1, NOW);
    await admitCards(env.DB, u, ids(CARD_VIEWS_PER_DAY), NOW);
    expect(await admitCards(env.DB, u, ['bp300'], new Date(NOW.getTime() + DAY))).toEqual(['bp300']);
  });
});

describe('flagRepeatOffender', () => {
  const reports = (u: string) =>
    env.DB.prepare(`SELECT reason, reporter_id, resolved_at FROM reports WHERE reported_user_id = ?`).bind(u).all<{ reason: string; reporter_id: string | null; resolved_at: string | null }>();

  it('creates exactly one open scraping report on the third distinct day within seven and none on a fourth', async () => {
    const u = await newUser();
    for (const d of [0, 1]) await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + d * DAY));
    expect((await reports(u)).results).toHaveLength(0);
    await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + 2 * DAY));
    expect((await reports(u)).results).toEqual([{ reason: 'scraping', reporter_id: null, resolved_at: null }]);
    await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + 3 * DAY));
    expect((await reports(u)).results).toHaveLength(1);
  });

  it('several hits on one day count as one day', async () => {
    const u = await newUser();
    for (let i = 0; i < 5; i++) await flagRepeatOffender(env.DB, u, NOW);
    expect((await reports(u)).results).toHaveLength(0);
  });

  it('days more than seven apart do not add up', async () => {
    const u = await newUser();
    for (const d of [0, 1, 8]) await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + d * DAY));
    expect((await reports(u)).results).toHaveLength(0);
  });

  it('files a new report once the earlier one is resolved', async () => {
    const u = await newUser();
    for (const d of [0, 1, 2]) await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + d * DAY));
    await env.DB.prepare(`UPDATE reports SET resolved_at = ?, resolution = 'dismissed' WHERE reported_user_id = ?`).bind(NOW.toISOString(), u).run();
    await flagRepeatOffender(env.DB, u, new Date(NOW.getTime() + 3 * DAY));
    expect((await reports(u)).results).toHaveLength(2);
  });
});

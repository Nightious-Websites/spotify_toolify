import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { livePostById, livePreviewWhere, liveWhere } from '../src/lib/dal/live';
import { banUser, blockPair, createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date();
const HOUR = 3_600_000;
const ago = (h: number) => new Date(NOW.getTime() - h * HOUR).toISOString();
const ahead = (h: number) => new Date(NOW.getTime() + h * HOUR).toISOString();

beforeEach(() => truncate(env.DB, ['post_contacts', 'posts', 'blocks', 'account_state']));

const newUser = () => createUser(env.DB, { email: `u${crypto.randomUUID()}@example.com` });

// One viewer and one candidate owner per case; `setup` makes the case's post and relations.
type Case = { name: string; setup: (viewer: string, owner: string) => Promise<string>; preview: boolean };
const CASES: Case[] = [
  { name: 'live', preview: true, setup: (_v, o) => createPost(env.DB, o) },
  { name: 'expired', preview: false, setup: (_v, o) => createPost(env.DB, o, { expires_at: ago(1) }) },
  { name: 'not yet published', preview: false, setup: (_v, o) => createPost(env.DB, o, { published_at: ahead(1) }) },
  { name: 'hidden', preview: false, setup: (_v, o) => createPost(env.DB, o, { hidden_at: ago(1) }) },
  { name: 'other season', preview: false, setup: (_v, o) => createPost(env.DB, o, { season: '2025' }) },
  { name: 'banned owner', preview: false, setup: async (_v, o) => { const id = await createPost(env.DB, o); await banUser(env.DB, o); return id; } },
  { name: 'viewer blocked the owner', preview: true, setup: async (v, o) => { const id = await createPost(env.DB, o); await blockPair(env.DB, v, o); return id; } },
  { name: 'owner blocked the viewer', preview: true, setup: async (v, o) => { const id = await createPost(env.DB, o); await blockPair(env.DB, o, v); return id; } },
  { name: "the viewer's own", preview: true, setup: (v) => createPost(env.DB, v) },
];

const select = async (w: { sql: string; binds: unknown[] }) =>
  (await env.DB.prepare(`SELECT p.id FROM posts p WHERE ${w.sql}`).bind(...w.binds).all<{ id: string }>()).results.map((r) => r.id);

describe('live predicate', () => {
  it('liveWhere returns exactly the live post among nine candidates', async () => {
    const viewer = await newUser();
    const ids: Record<string, string> = {};
    for (const c of CASES) ids[c.name] = await c.setup(viewer, await newUser());
    expect(await select(liveWhere('p', viewer, NOW))).toEqual([ids.live]);
  });

  for (const c of CASES) {
    it(`livePostById: ${c.name}`, async () => {
      const viewer = await newUser();
      const owner = await newUser();
      const id = await c.setup(viewer, owner);
      const got = await livePostById(env.DB, viewer, id, NOW);
      if (c.name === 'live') expect(got).toEqual({ id, userId: owner, handle: 'Amber Heron 07' });
      else expect(got).toBeNull();
    });
  }

  it('livePreviewWhere drops only the viewer and block clauses', async () => {
    const viewer = await newUser();
    const ids: Record<string, string> = {};
    for (const c of CASES) ids[c.name] = await c.setup(viewer, await newUser());
    const want = CASES.filter((c) => c.preview).map((c) => ids[c.name]).sort();
    expect((await select(livePreviewWhere('p', NOW))).sort()).toEqual(want);
  });

  it('rejects an alias that is not a plain identifier', () => {
    expect(() => liveWhere('p; DROP TABLE posts', 'x', NOW)).toThrow();
  });
});

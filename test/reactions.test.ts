import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { REACTION_KINDS, REACTIONS_PER_DAY } from '../src/config/finder';
import { reactionCounts, setReaction } from '../src/lib/dal/reactions';
import { hit, windowStart } from '../src/lib/limits';
import type { Viewer } from '../src/lib/viewer';
import { handleReact } from '../src/pages/api/finder/react';
import { blockPair, createPost, createUser, openLimiter, react, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';

beforeEach(() => truncate(env.DB, ['reaction', 'notification', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};
// A viewer with a live post, and someone else's live post to react to.
const pair = async () => {
  const a = await newViewer();
  const b = await newViewer();
  await createPost(env.DB, a.id, { handle: 'Alder Fox 01' });
  const bPost = await createPost(env.DB, b.id, { handle: 'Birch Owl 02' });
  return { a, b, bPost };
};
const post = (viewer: Viewer | null, body: Record<string, unknown>, over: { limiter?: RateLimit; form?: boolean } = {}) =>
  handleReact(
    new Request(`${ORIGIN}/api/finder/react`, {
      method: 'POST',
      headers: { 'content-type': over.form ? 'application/x-www-form-urlencoded' : 'application/json' },
      body: over.form ? new URLSearchParams(body as Record<string, string>).toString() : JSON.stringify(body),
    }),
    { viewer, db: env.DB, reactionWrite: over.limiter ?? openLimiter(), now: () => NOW },
  );
const rows = (postId: string) => env.DB.prepare('SELECT user_id, kind FROM reaction WHERE post_id = ?').bind(postId).all<{ user_id: string; kind: string }>().then((r) => r.results);
const n = (table: string) => env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>().then((r) => r!.n);

describe('react tracer', () => {
  it('sets, switches and removes one reaction per user and post, answering anonymous counts', async () => {
    const { a, bPost } = await pair();
    let res = await post(a, { postId: bPost, kind: 'heart' });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, reactions: { counts: { headphones: 0, heart: 1, fire: 0, sparkles: 0, cheer: 0 }, mine: 'heart' } });

    res = await post(a, { postId: bPost, kind: 'fire' });
    expect(((await res.json()) as any).reactions).toEqual({ counts: { headphones: 0, heart: 0, fire: 1, sparkles: 0, cheer: 0 }, mine: 'fire' });
    expect(await rows(bPost)).toEqual([{ user_id: a.id, kind: 'fire' }]);

    res = await post(a, { postId: bPost, kind: '' });
    expect(((await res.json()) as any).reactions).toEqual({ counts: { headphones: 0, heart: 0, fire: 0, sparkles: 0, cheer: 0 }, mine: null });
    expect(await rows(bPost)).toEqual([]);
  });

  it('answers 401 signed out and 400 for a bad kind, a missing post id or a non-string kind', async () => {
    const { a, bPost } = await pair();
    expect((await post(null, { postId: bPost, kind: 'heart' })).status).toBe(401);
    for (const body of [{ postId: bPost, kind: 'thumbs' }, { postId: bPost }, { kind: 'heart' }, { postId: bPost, kind: 5 }]) {
      const res = await post(a, body);
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, code: 'invalid' });
    }
    expect(await n('reaction')).toBe(0);
  });

  it('403 react_no_post for a viewer without a live post of their own', async () => {
    const { bPost } = await pair();
    const lonely = await newViewer();
    const res = await post(lonely, { postId: bPost, kind: 'heart' });
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, code: 'react_no_post' });
    expect(await n('reaction')).toBe(0);

    const expired = await newViewer();
    await createPost(env.DB, expired.id, { published_at: new Date(NOW.getTime() - 40 * 86_400_000).toISOString(), expires_at: new Date(NOW.getTime() - 86_400_000).toISOString() });
    expect((await post(expired, { postId: bPost, kind: 'heart' })).status).toBe(403);
  });

  it('404 react_unavailable for an unknown, expired, hidden, own or blocked target', async () => {
    const { a, b, bPost } = await pair();
    const aPost = (await env.DB.prepare('SELECT id FROM posts WHERE user_id = ?').bind(a.id).first<{ id: string }>())!.id;
    const gone = await createPost(env.DB, (await newViewer()).id, { expires_at: new Date(NOW.getTime() - 1000).toISOString() });
    const hidden = await createPost(env.DB, (await newViewer()).id, { hidden_at: NOW.toISOString() });
    const blockedOwner = await newViewer();
    const blockedPost = await createPost(env.DB, blockedOwner.id);
    await blockPair(env.DB, a.id, blockedOwner.id);
    for (const id of ['no-such-post', gone, hidden, aPost, blockedPost]) {
      const res = await post(a, { postId: id, kind: 'heart' });
      expect(res.status).toBe(404);
      expect(await res.json()).toEqual({ ok: false, code: 'react_unavailable' });
    }
    expect(await n('reaction')).toBe(0);
    expect((await post(b, { postId: aPost, kind: 'heart' })).status).toBe(200); // the pair itself works
    expect(bPost).toBeTruthy();
  });

  it('caps reactions per UTC day: the 100th is allowed and the 101st refused', async () => {
    const { a, bPost } = await pair();
    const key = `react:${a.id}`;
    const day = windowStart(NOW, 'day');
    await env.DB.prepare('INSERT INTO rate_counter (key, window, n) VALUES (?, ?, ?)').bind(key, day, REACTIONS_PER_DAY - 1).run();
    expect((await post(a, { postId: bPost, kind: 'heart' })).status).toBe(200);
    const res = await post(a, { postId: bPost, kind: 'fire' });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, code: 'react_limit' });
    expect((await rows(bPost))[0]?.kind).toBe('heart');
    expect(await hit(env.DB, key, day, REACTIONS_PER_DAY)).toBe(false);
  });

  it('refuses the third call inside the burst window', async () => {
    const { a, bPost } = await pair();
    const results = [];
    for (let i = 0; i < 3; i++) results.push((await post(a, { postId: bPost, kind: 'heart' }, { limiter: env.REACTION_WRITE })).status);
    expect(results).toEqual([200, 200, 429]);
  });

  it('sends a script-off burst refusal back to its own card', async () => {
    const { a, bPost } = await pair();
    const refuse: RateLimit = { limit: async () => ({ success: false }) };
    const res = await post(a, { postId: bPost, kind: 'heart', next: '/finder' }, { form: true, limiter: refuse });
    expect([res.status, res.headers.get('location')]).toEqual([303, `/finder?status=reactLimit#card-${bPost}`]);
    expect((await rows(bPost)).length).toBe(0);
  });

  it('answers five integer counts plus mine, and no user id or handle', async () => {
    const { a, b, bPost } = await pair();
    const c = await newViewer();
    await createPost(env.DB, c.id, { handle: 'Cedar Wren 03' });
    await react(env.DB, bPost, c.id, 'cheer');
    const res = await post(a, { postId: bPost, kind: 'headphones' });
    const text = await res.text();
    const body = JSON.parse(text);
    expect(Object.keys(body.reactions).sort()).toEqual(['counts', 'mine']);
    expect(Object.keys(body.reactions.counts)).toEqual([...REACTION_KINDS]);
    for (const k of REACTION_KINDS) expect(Number.isInteger(body.reactions.counts[k])).toBe(true);
    expect(body.reactions.counts).toMatchObject({ headphones: 1, cheer: 1 });
    for (const secret of [a.id, b.id, c.id, a.email, 'Alder Fox 01', 'Cedar Wren 03']) expect(text).not.toContain(secret);
  });

  it('never writes a notification or an email', async () => {
    const { a, bPost } = await pair();
    await post(a, { postId: bPost, kind: 'heart' });
    await post(a, { postId: bPost, kind: '' });
    expect(await n('notification')).toBe(0);
    expect(await n('email_outbox')).toBe(0);
  });

  it('setReaction refuses without writing when the own-post guard fails after target resolution', async () => {
    const { bPost } = await pair();
    const lonely = await newViewer();
    expect(await setReaction(env.DB, lonely.id, bPost, 'heart', NOW)).toEqual({ ok: false, code: 'react_no_post' });
    expect(await rows(bPost)).toEqual([]);
  });

  it('reactionCounts reads every id, chunked past 90, with all-zero for the unreacted', async () => {
    const { a, bPost } = await pair();
    await react(env.DB, bPost, a.id, 'sparkles');
    const ids = [bPost, ...Array.from({ length: 120 }, (_, i) => `none${i}`)];
    const m = await reactionCounts(env.DB, a.id, ids);
    expect(m.size).toBe(121);
    expect(m.get(bPost)).toEqual({ counts: { headphones: 0, heart: 0, fire: 0, sparkles: 1, cheer: 0 }, mine: 'sparkles' });
    expect(m.get('none119')).toEqual({ counts: { headphones: 0, heart: 0, fire: 0, sparkles: 0, cheer: 0 }, mine: null });
    expect((await reactionCounts(env.DB, a.id, [])).size).toBe(0);
  });
});

describe('script-off form post', () => {
  it('303s to the safe next path with the card anchor and no status on success', async () => {
    const { a, bPost } = await pair();
    const res = await post(a, { postId: bPost, kind: 'heart', next: '/finder?tier=city' }, { form: true });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(`/finder?tier=city#card-${bPost}`);
    expect((await rows(bPost)).length).toBe(1);
  });

  it('falls back to the default path for an unsafe next', async () => {
    const { a, bPost } = await pair();
    for (const next of ['//evil.example', 'https://evil.example/finder', '/\\evil', '']) {
      const res = await post(a, { postId: bPost, kind: 'heart', next }, { form: true });
      expect(res.headers.get('location')).toBe(`/finder#card-${bPost}`);
    }
  });

  it('adds a status key by failure kind, never echoed', async () => {
    const { a, bPost } = await pair();
    const lonely = await newViewer();
    const loc = async (viewer: Viewer, body: Record<string, string>) => (await post(viewer, { next: '/finder', ...body }, { form: true })).headers.get('location');
    expect(await loc(lonely, { postId: bPost, kind: 'heart' })).toBe(`/finder?status=reactNoPost#card-${bPost}`);
    expect(await loc(a, { postId: 'nope', kind: 'heart' })).toBe('/finder?status=reactFailed#card-nope');
    expect(await loc(a, { postId: bPost, kind: 'thumbs' })).toBe(`/finder?status=reactFailed#card-${bPost}`);
    expect(await loc(a, { postId: '<script>', kind: 'heart' })).toBe('/finder?status=reactFailed');
    await env.DB.prepare('INSERT OR REPLACE INTO rate_counter (key, window, n) VALUES (?, ?, ?)').bind(`react:${a.id}`, windowStart(NOW, 'day'), REACTIONS_PER_DAY).run();
    expect(await loc(a, { postId: bPost, kind: 'heart' })).toBe(`/finder?status=reactLimit#card-${bPost}`);
  });
});

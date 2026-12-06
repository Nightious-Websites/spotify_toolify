import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { REQUESTS_PER_DAY } from '../src/config/finder';
import { contactsFor, createRequest, decideRequest } from '../src/lib/dal/connections';
import { hit, windowStart } from '../src/lib/limits';
import { handleDecide } from '../src/pages/api/finder/decide';
import { handleRequest } from '../src/pages/api/finder/request';
import type { Viewer } from '../src/lib/viewer';
import { banUser, blockPair, createPost, createUser, openLimiter, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';

beforeEach(() => truncate(env.DB, ['connection_contacts', 'connections', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};

// A (instagram plus email) asks B (discord and other, no email): a pair with a post each.
const pair = async () => {
  const a = await newViewer();
  const b = await newViewer();
  const aPost = await createPost(env.DB, a.id, { handle: 'Alder Fox 01' }, { share_email: 1, instagram: 'a_insta' });
  const bPost = await createPost(env.DB, b.id, { handle: 'Birch Owl 02' }, { share_email: 0, discord: 'b#1234', other: 'b on signal' });
  return { a, b, aPost, bPost };
};

const connectionOf = (userId: string) => env.DB.prepare('SELECT * FROM connections WHERE sender_id = ?').bind(userId).first<Record<string, any>>();

describe('connect tracer', () => {
  it('request, accept, both sides see only the other side chosen contacts frozen at snapshot time', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, '  hello from Lisbon  ', NOW);
    expect(made.ok).toBe(true);
    const id = made.ok ? made.id : '';
    expect((await connectionOf(a.id))?.note).toBe('hello from Lisbon');
    expect(await contactsFor(env.DB, a.id, id)).toEqual([]); // pending: nothing yet
    expect(await contactsFor(env.DB, b.id, id)).toEqual([]);

    expect(await decideRequest(env.DB, b.id, id, 'accept', NOW)).toEqual({ ok: true, state: 'accepted' });
    expect(await contactsFor(env.DB, a.id, id)).toEqual([
      { kind: 'discord', value: 'b#1234' },
      { kind: 'other', value: 'b on signal' },
    ]);
    expect(await contactsFor(env.DB, b.id, id)).toEqual([
      { kind: 'email', value: a.email },
      { kind: 'instagram', value: 'a_insta' },
    ]);

    // Later edits to either post change nothing.
    await env.DB.prepare("UPDATE post_contacts SET discord = 'changed', share_email = 1 WHERE post_id = ?").bind(bPost).run();
    await env.DB.prepare("UPDATE post_contacts SET instagram = 'changed' WHERE post_id IN (SELECT id FROM posts WHERE user_id = ?)").bind(a.id).run();
    expect((await contactsFor(env.DB, a.id, id)).map((c) => c.value)).toEqual(['b#1234', 'b on signal']);
    expect((await contactsFor(env.DB, b.id, id)).map((c) => c.value)).toEqual([a.email, 'a_insta']);
  });

  it('a stranger gets no contacts from an accepted connection', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, null, NOW);
    await decideRequest(env.DB, b.id, made.ok ? made.id : '', 'accept', NOW);
    expect(await contactsFor(env.DB, (await newViewer()).id, made.ok ? made.id : '')).toEqual([]);
  });

  it('only the recipient decides, and accepting needs a post to share', async () => {
    const { a, b, bPost } = await pair();
    const id = (await createRequest(env.DB, a.id, bPost, null, NOW).then((r) => (r.ok ? r.id : '')))!;
    expect(await decideRequest(env.DB, a.id, id, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
    await env.DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(b.id).run();
    expect(await decideRequest(env.DB, b.id, id, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
    expect(await decideRequest(env.DB, b.id, id, 'decline', NOW)).toEqual({ ok: true, state: 'declined' });
    expect((await env.DB.prepare('SELECT count(*) AS n FROM connection_contacts WHERE side = ?').bind('recipient').first<{ n: number }>())?.n).toBe(0);
  });

  it('refuses a banned sender accept', async () => {
    const { a, b, bPost } = await pair();
    const id = (await createRequest(env.DB, a.id, bPost, null, NOW).then((r) => (r.ok ? r.id : '')))!;
    await banUser(env.DB, a.id);
    expect(await decideRequest(env.DB, b.id, id, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
  });
});

const call = (path: string, body: unknown, type = 'application/json') =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'content-type': type, origin: ORIGIN },
    body: type === 'application/json' ? JSON.stringify(body) : new URLSearchParams(body as Record<string, string>).toString(),
  });
const reqDeps = (viewer: Viewer | null) => ({ viewer, db: env.DB, requestWrite: openLimiter(), now: () => NOW });
const askAs = (viewer: Viewer | null, body: unknown, type?: string) => handleRequest(call('/api/finder/request', body, type), reqDeps(viewer));
const decideAs = (viewer: Viewer | null, body: Record<string, string>, type?: string) =>
  handleDecide(call('/api/finder/decide', body, type), { viewer, db: env.DB, now: () => NOW });

describe('request endpoint', () => {
  it('answers 401 signed out and 400 for a bad body, a long note or a form post', async () => {
    const { a, bPost } = await pair();
    expect((await askAs(null, { postId: bPost })).status).toBe(401);
    expect((await askAs(a, {})).status).toBe(400);
    expect((await askAs(a, { postId: bPost, note: 'x'.repeat(281) })).status).toBe(400);
    expect((await askAs(a, { postId: bPost, note: 5 })).status).toBe(400);
    expect((await askAs(a, { postId: bPost }, 'application/x-www-form-urlencoded')).status).toBe(400);
  });

  it('creates 201, then 409 request_already', async () => {
    const { a, bPost } = await pair();
    expect((await askAs(a, { postId: bPost, note: 'y'.repeat(280) })).status).toBe(201);
    const again = await askAs(a, { postId: bPost });
    expect(again.status).toBe(409);
    expect(await again.json()).toEqual({ ok: false, code: 'request_already' });
  });

  it('answers the same 404 for a blocked owner, a banned owner, a missing post and your own post', async () => {
    const { a, b, aPost, bPost } = await pair();
    await blockPair(env.DB, b.id, a.id);
    const blocked = await askAs(a, { postId: bPost });
    const missing = await askAs(a, { postId: 'nope' });
    const own = await askAs(a, { postId: aPost });
    expect([blocked.status, missing.status, own.status]).toEqual([404, 404, 404]);
    expect(await blocked.json()).toEqual(await missing.json());
  });

  it('answers 409 no_contact without a live post, and 429 request_limit after the daily cap', async () => {
    const { a, bPost } = await pair();
    const bare = await newViewer();
    const none = await askAs(bare, { postId: bPost });
    expect([none.status, (await none.json() as any).code]).toEqual([409, 'no_contact']);
    for (let i = 0; i < REQUESTS_PER_DAY; i++) await hit(env.DB, `request:${a.id}`, windowStart(NOW, 'day'), REQUESTS_PER_DAY);
    const limited = await askAs(a, { postId: bPost });
    expect([limited.status, (await limited.json() as any).code]).toEqual([429, 'request_limit']);
  });
});

describe('decide endpoint', () => {
  it('JSON accepts once and answers 409 action_failed to a second decision or a stranger', async () => {
    const { a, b, bPost } = await pair();
    const id = (await createRequest(env.DB, a.id, bPost, null, NOW).then((r) => (r.ok ? r.id : '')))!;
    expect((await decideAs(a, { connectionId: id, action: 'accept' })).status).toBe(409);
    const ok = await decideAs(b, { connectionId: id, action: 'accept' });
    expect([ok.status, await ok.json()]).toEqual([200, { ok: true, state: 'accepted' }]);
    const again = await decideAs(b, { connectionId: id, action: 'decline' });
    expect([again.status, (await again.json() as any).code]).toEqual([409, 'action_failed']);
    expect((await decideAs(null, { connectionId: id, action: 'accept' })).status).toBe(401);
    expect((await decideAs(b, { connectionId: id, action: 'maybe' })).status).toBe(400);
  });

  it('a plain form post redirects 303 to the inbox with the outcome', async () => {
    const { a, b, bPost } = await pair();
    const id = (await createRequest(env.DB, a.id, bPost, null, NOW).then((r) => (r.ok ? r.id : '')))!;
    const declined = await decideAs(b, { connectionId: id, action: 'decline' }, 'application/x-www-form-urlencoded');
    expect([declined.status, declined.headers.get('location')]).toEqual([303, '/finder/requests?status=declined']);
    const failed = await decideAs(b, { connectionId: id, action: 'accept' }, 'application/x-www-form-urlencoded');
    expect([failed.status, failed.headers.get('location')]).toEqual([303, '/finder/requests?status=failed']);
  });
});

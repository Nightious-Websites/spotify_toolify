import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { REQUESTS_PER_DAY } from '../src/config/finder';
import { connectionStates, contactsFor, createRequest, decideRequest, getInbox, pendingCount } from '../src/lib/dal/connections';
import { cardsByPostId } from '../src/lib/dal/feed';
import { deletePost } from '../src/lib/dal/posts';
import { hit, windowStart } from '../src/lib/limits';
import { handleDecide } from '../src/pages/api/finder/decide';
import { handleRequest } from '../src/pages/api/finder/request';
import type { Viewer } from '../src/lib/viewer';
import { banUser, blockPair, bulkPosts, clearBulk, createPost, createUser, openLimiter, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';

beforeEach(() => truncate(env.DB, ['notification', 'connection_contacts', 'connections', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));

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

const idOf = async (r: ReturnType<typeof createRequest>) => {
  const made = await r;
  if (!made.ok) throw new Error(made.code);
  return made.id;
};

const connectionOf = (userId: string) => env.DB.prepare('SELECT * FROM connections WHERE sender_id = ?').bind(userId).first<Record<string, any>>();

describe('connect notifications', () => {
  it('request and accept each add one notification row in their own batch', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect((await env.DB.prepare('SELECT count(*) AS n FROM notification').first<{ n: number }>())!.n).toBe(1);
    await decideRequest(env.DB, b.id, id, 'accept', NOW);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM notification').first<{ n: number }>())!.n).toBe(2);
  });
});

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

// WR-06: the sender's contacts are copied when the request is made, so the copy must go as soon as the request can no longer be accepted.
describe('the sender copy does not outlive the request', () => {
  const senderRows = async (id: string) => (await env.DB.prepare("SELECT count(*) AS n FROM connection_contacts WHERE connection_id = ? AND side = 'sender'").bind(id).first<{ n: number }>())!.n;

  it('a decline deletes it in the same batch; an accept that lost to a decline leaves nothing', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect(await senderRows(id)).toBe(2);
    expect(await decideRequest(env.DB, b.id, id, 'decline', NOW)).toEqual({ ok: true, state: 'declined' });
    expect(await senderRows(id)).toBe(0);
    expect(await decideRequest(env.DB, b.id, id, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
    expect(await senderRows(id)).toBe(0);
  });

  it('a decline that lost the race (already accepted) deletes nothing', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    await decideRequest(env.DB, b.id, id, 'accept', NOW);
    expect(await decideRequest(env.DB, b.id, id, 'decline', NOW)).toEqual({ ok: false, code: 'action_failed' });
    expect(await senderRows(id)).toBe(2);
    expect((await contactsFor(env.DB, b.id, id)).map((c) => c.value)).toEqual([a.email, 'a_insta']);
  });

  it('deleting the recipient post drops it, and a later post cannot accept a request with no copy', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect(await deletePost(env.DB, b.id, NOW)).toBe(true);
    expect(await senderRows(id)).toBe(0);
    await createPost(env.DB, b.id, { handle: 'Birch Owl 03' }, { share_email: 1 });
    expect(await decideRequest(env.DB, b.id, id, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
  });

  it('deleting the sender post drops it too; an accepted connection keeps both copies', async () => {
    const { a, b, bPost } = await pair();
    const pending = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    const c = await newViewer();
    const cPost = await createPost(env.DB, c.id, { handle: 'Cedar Elk 03' }, { share_email: 1 });
    const accepted = await idOf(createRequest(env.DB, a.id, cPost, null, NOW));
    await decideRequest(env.DB, c.id, accepted, 'accept', NOW);
    expect(await deletePost(env.DB, a.id, NOW)).toBe(true);
    expect(await senderRows(pending)).toBe(0);
    expect(await senderRows(accepted)).toBe(2);
    expect(await decideRequest(env.DB, b.id, pending, 'accept', NOW)).toEqual({ ok: false, code: 'action_failed' });
  });

  it('a delete that deletes no post (none, or already expired) leaves every copy', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect(await deletePost(env.DB, b.id, new Date(NOW.getTime() + 90 * 86_400_000))).toBe(false);
    expect(await senderRows(id)).toBe(2);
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

describe('races, repeats and the inbox', () => {
  it('concurrent accept and decline have exactly one winner, and recipient contacts exist only if accept won', async () => {
    for (let i = 0; i < 5; i++) {
      await truncate(env.DB, ['connection_contacts', 'connections', 'email_outbox', 'post_contacts', 'posts']);
      const { a, b, bPost } = await pair();
      const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
      const [acc, dec] = await Promise.all([decideRequest(env.DB, b.id, id, 'accept', NOW), decideRequest(env.DB, b.id, id, 'decline', NOW)]);
      expect([acc.ok, dec.ok].filter(Boolean)).toHaveLength(1);
      const loser = acc.ok ? dec : acc;
      expect(loser).toEqual({ ok: false, code: 'action_failed' });
      const state = (await env.DB.prepare('SELECT state FROM connections WHERE id = ?').bind(id).first<{ state: string }>())?.state;
      expect(state).toBe(acc.ok ? 'accepted' : 'declined');
      const mine = await env.DB.prepare("SELECT count(*) AS n FROM connection_contacts WHERE connection_id = ? AND side = 'recipient'").bind(id).first<{ n: number }>();
      expect(mine?.n).toBe(acc.ok ? 2 : 0);
    }
  });

  it('refuses a new request from either side after a decline, without saying why', async () => {
    const { a, b, aPost, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    await decideRequest(env.DB, b.id, id, 'decline', NOW);
    expect(await createRequest(env.DB, a.id, bPost, null, NOW)).toEqual({ ok: false, code: 'request_unavailable' });
    expect(await createRequest(env.DB, b.id, aPost, null, NOW)).toEqual({ ok: false, code: 'request_unavailable' });
  });

  it('answers request_already while a request is pending or accepted, from either side', async () => {
    const { a, b, aPost, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect(await createRequest(env.DB, a.id, bPost, null, NOW)).toEqual({ ok: false, code: 'request_already' });
    expect(await createRequest(env.DB, b.id, aPost, null, NOW)).toEqual({ ok: false, code: 'request_already' });
    await decideRequest(env.DB, b.id, id, 'accept', NOW);
    expect(await createRequest(env.DB, a.id, bPost, null, NOW)).toEqual({ ok: false, code: 'request_already' });
  });

  it('inbox shows a pending incoming request with the sender handle and note', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, 'hi there', NOW));
    const inbox = await getInbox(env.DB, b.id, NOW);
    expect(inbox).toEqual([expect.objectContaining({ id, direction: 'incoming', state: 'pending', handle: 'Alder Fox 01', note: 'hi there' })]);
    expect(JSON.stringify(inbox)).not.toContain(a.email); // nothing of the sender's contacts before accept
  });

  it('inbox marks a pending request gone once the sender post is no longer live', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, 'hi', NOW);
    await env.DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(a.id).run();
    expect(await getInbox(env.DB, b.id, NOW)).toEqual([expect.objectContaining({ direction: 'incoming', state: 'pending', handle: null })]);
  });

  it('inbox shows a pending outgoing request to the sender', async () => {
    const { a, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, 'mine', NOW));
    expect(await getInbox(env.DB, a.id, NOW)).toEqual([expect.objectContaining({ id, direction: 'outgoing', state: 'pending', handle: 'Birch Owl 02', note: 'mine' })]);
  });

  it('inbox shows an accepted request with the other side contacts on both sides', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    await decideRequest(env.DB, b.id, id, 'accept', NOW);
    expect(await getInbox(env.DB, a.id, NOW)).toEqual([
      expect.objectContaining({ id, state: 'accepted', contacts: [{ kind: 'discord', value: 'b#1234' }, { kind: 'other', value: 'b on signal' }] }),
    ]);
    expect(await getInbox(env.DB, b.id, NOW)).toEqual([
      expect.objectContaining({ id, state: 'accepted', contacts: [{ kind: 'email', value: a.email }, { kind: 'instagram', value: 'a_insta' }] }),
    ]);
  });

  it('inbox shows a declined request as state only', async () => {
    const { a, b, bPost } = await pair();
    const id = await idOf(createRequest(env.DB, a.id, bPost, 'secret note', NOW));
    await decideRequest(env.DB, b.id, id, 'decline', NOW);
    for (const [viewer, direction] of [[a, 'outgoing'], [b, 'incoming']] as const) {
      expect(await getInbox(env.DB, viewer.id, NOW)).toEqual([{ id, direction, state: 'declined' }]);
    }
  });

  it('inbox drops requests from blocked and banned people', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW);
    await blockPair(env.DB, b.id, a.id);
    expect(await getInbox(env.DB, b.id, NOW)).toEqual([]);
    expect(await getInbox(env.DB, a.id, NOW)).toEqual([]);
  });

  it('pendingCount counts pending incoming requests and excludes blocked and banned senders', async () => {
    const b = await newViewer();
    const bPost = await createPost(env.DB, b.id, {}, { share_email: 1 });
    const senders = [await newViewer(), await newViewer(), await newViewer(), await newViewer()];
    for (const s of senders) {
      await createPost(env.DB, s.id, {}, { share_email: 1 });
      await createRequest(env.DB, s.id, bPost, null, NOW);
    }
    expect(await pendingCount(env.DB, b.id)).toBe(4);
    await banUser(env.DB, senders[0]!.id);
    await blockPair(env.DB, b.id, senders[1]!.id);
    await blockPair(env.DB, senders[2]!.id, b.id);
    expect(await pendingCount(env.DB, b.id)).toBe(1);
    const lastId = (await connectionOf(senders[3]!.id))!.id;
    await decideRequest(env.DB, b.id, lastId, 'decline', NOW);
    expect(await pendingCount(env.DB, b.id)).toBe(0);
    expect(await pendingCount(env.DB, senders[3]!.id)).toBe(0); // outgoing requests do not count
  });
});

describe('connectionStates', () => {
  it('names the pair state per post, from either side, and leaves unconnected posts out', async () => {
    const { a, b, aPost, bPost } = await pair();
    const other = await newViewer();
    const otherPost = await createPost(env.DB, other.id, { handle: 'Cedar Elk 03' }, { share_email: 1 });
    expect(await connectionStates(env.DB, a.id, [bPost, otherPost])).toEqual(new Map());
    expect(await connectionStates(env.DB, a.id, [])).toEqual(new Map());

    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    expect(await connectionStates(env.DB, a.id, [bPost, otherPost])).toEqual(new Map([[bPost, 'sent']]));
    expect(await connectionStates(env.DB, b.id, [aPost])).toEqual(new Map([[aPost, 'incoming']]));

    await decideRequest(env.DB, b.id, id, 'accept', NOW);
    expect(await connectionStates(env.DB, a.id, [bPost])).toEqual(new Map([[bPost, 'connected']]));
    expect(await connectionStates(env.DB, b.id, [aPost])).toEqual(new Map([[aPost, 'connected']]));
  });

  it('shows a decline to both sides and ignores connections between other people', async () => {
    const { a, b, aPost, bPost } = await pair();
    const third = await newViewer();
    const id = await idOf(createRequest(env.DB, a.id, bPost, null, NOW));
    await decideRequest(env.DB, b.id, id, 'decline', NOW);
    expect(await connectionStates(env.DB, a.id, [bPost])).toEqual(new Map([[bPost, 'declined']]));
    expect(await connectionStates(env.DB, b.id, [aPost])).toEqual(new Map([[aPost, 'declined']]));
    expect(await connectionStates(env.DB, third.id, [aPost, bPost])).toEqual(new Map());
  });
});

describe('cardsByPostId', () => {
  it('draws a card for a live post, needs the viewer own post, and skips gone posts', async () => {
    const { a, b, aPost, bPost } = await pair();
    const cards = await cardsByPostId(env.DB, b.id, [aPost], NOW);
    expect([...cards.keys()]).toEqual([aPost]);
    expect(cards.get(aPost)?.handle).toBe('Alder Fox 01');
    expect(JSON.stringify(cards.get(aPost))).not.toContain(a.email); // a card holds no contact
    expect(await cardsByPostId(env.DB, b.id, [], NOW)).toEqual(new Map());
    await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(aPost).run();
    expect(await cardsByPostId(env.DB, b.id, [aPost], NOW)).toEqual(new Map());
    await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(bPost).run();
    expect(await cardsByPostId(env.DB, a.id, [aPost, bPost], NOW)).toEqual(new Map()); // no post of its own: no cards
  });

  // WR-07: D1 allows 100 bound parameters a statement; an inbox tab can hold more rows than that.
  it('reads a long id list in chunks under the 100-parameter bound and still returns every card', async () => {
    const { b } = await pair();
    await bulkPosts(env.DB, 250, NOW);
    const ids = Array.from({ length: 250 }, (_, i) => `bp${i}`);
    let widest = 0;
    const watched = new Proxy(env.DB, {
      get: (db, key) =>
        key === 'prepare'
          ? (sql: string) => {
              const st = db.prepare(sql);
              return { bind: (...v: unknown[]) => ((widest = Math.max(widest, v.length)), st.bind(...v)) };
            }
          : (Reflect.get(db, key) as unknown as (...a: unknown[]) => unknown).bind(db),
    });
    const cards = await cardsByPostId(watched, b.id, ids, NOW);
    expect(cards.size).toBe(250);
    expect(widest).toBeLessThanOrEqual(100);
    await clearBulk(env.DB);
  });

  it('inbox rows carry the other post id while it is live, and null once it is gone', async () => {
    const { a, b, aPost, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW);
    expect(await getInbox(env.DB, b.id, NOW)).toEqual([expect.objectContaining({ postId: aPost })]);
    await env.DB.prepare('DELETE FROM posts WHERE id = ?').bind(aPost).run();
    expect(await getInbox(env.DB, b.id, NOW)).toEqual([expect.objectContaining({ postId: null, handle: null })]);
  });
});

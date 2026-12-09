import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { UPDATES_PAGE_SIZE } from '../src/config/finder';
import { createRequest, decideRequest } from '../src/lib/dal/connections';
import { badgeCount, listUpdates, unreadCount } from '../src/lib/dal/notifications';
import * as route from '../src/pages/api/finder/updates-read';
import { handleUpdatesRead } from '../src/pages/api/finder/updates-read';
import type { Viewer } from '../src/lib/viewer';
import { blockPair, createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date();
const KEY = 'test-cursor-key';
const SENTINEL = 'ZQSENTINEL7781';

beforeEach(() => truncate(env.DB, ['notification', 'connection_contacts', 'connections', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};
// A and B each have a live post with a shareable contact.
const pair = async () => {
  const a = await newViewer();
  const b = await newViewer();
  await createPost(env.DB, a.id, { handle: 'Alder Fox 01' }, { share_email: 1 });
  const bPost = await createPost(env.DB, b.id, { handle: 'Birch Owl 02', own_genre: SENTINEL, own_genre_norm: SENTINEL.toLowerCase() }, { share_email: 1 });
  return { a, b, bPost };
};
const rows = (userId: string) =>
  env.DB.prepare('SELECT kind, ref_id, read_at FROM notification WHERE user_id = ? ORDER BY created_at, id').bind(userId).all<{ kind: string; ref_id: string; read_at: string | null }>().then((r) => r.results);
const count = (sql: string, ...args: unknown[]) => env.DB.prepare(`SELECT count(*) AS n FROM ${sql}`).bind(...args).first<{ n: number }>().then((r) => r!.n);
const seed = (userId: string, kind: string, refId: string, at: string, readAt: string | null = null) =>
  env.DB.prepare('INSERT INTO notification (id, user_id, kind, ref_id, created_at, read_at) VALUES (?, ?, ?, ?, ?, ?)').bind(crypto.randomUUID(), userId, kind, refId, at, readAt).run();
const at = (n: number) => new Date(NOW.getTime() + n * 1000);
const iso = (n: number) => at(n).toISOString();

describe('notification writes', () => {
  it('a request notifies the recipient with the sender as ref_id', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW);
    expect(await count('notification WHERE user_id = ? AND kind = ? AND ref_id = ?', b.id, 'request', a.id)).toBe(1);
    expect(await count('notification WHERE user_id = ?', a.id)).toBe(0);
  });

  it('an accept notifies the sender with the recipient as ref_id', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, null, NOW);
    await decideRequest(env.DB, b.id, made.ok ? made.id : '', 'accept', at(5));
    expect(await count('notification WHERE user_id = ? AND kind = ? AND ref_id = ?', a.id, 'accepted', b.id)).toBe(1);
  });

  it('a request repeated after its connection was removed keeps one notification row', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW);
    await env.DB.prepare('DELETE FROM connections').run();
    await createRequest(env.DB, a.id, bPost, null, at(5));
    expect(await count('notification WHERE user_id = ?', b.id)).toBe(1);
  });

  it('a decline writes no notification for the sender', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, null, NOW);
    await decideRequest(env.DB, b.id, made.ok ? made.id : '', 'decline', at(5));
    expect(await count('notification WHERE user_id = ?', a.id)).toBe(0);
  });

  it('a lost accept race writes no notification', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, null, NOW);
    const id = made.ok ? made.id : '';
    await decideRequest(env.DB, b.id, id, 'decline', at(5));
    expect((await decideRequest(env.DB, b.id, id, 'accept', at(6))).ok).toBe(false);
    expect(await count('notification WHERE user_id = ?', a.id)).toBe(0);
  });
});

describe('listUpdates', () => {
  it('shows each side its own update with the other handle and no differing clue', async () => {
    const { a, b, bPost } = await pair();
    const made = await createRequest(env.DB, a.id, bPost, null, NOW);
    await decideRequest(env.DB, b.id, made.ok ? made.id : '', 'accept', at(5));
    const forB = await listUpdates(env.DB, b.id, {}, at(10), KEY);
    const forA = await listUpdates(env.DB, a.id, {}, at(10), KEY);
    expect(forB.updates.map((u) => `${u.kind}|${u.handle}|${u.read}`).join(';')).toBe('request|Alder Fox 01|false');
    expect(forA.updates.map((u) => `${u.kind}|${u.handle}|${u.read}`).join(';')).toBe('accepted|Birch Owl 02|false');
    expect(JSON.stringify([forA, forB])).not.toContain(SENTINEL);
  });

  it('lists newest first and pages 20, 20, 5 with no repeats', async () => {
    const v = await newViewer();
    for (let i = 0; i < 45; i++) await seed(v.id, 'match', `other-${i}`, iso(i));
    const seen: string[] = [];
    const sizes: number[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 3; page++) {
      const r = await listUpdates(env.DB, v.id, { cursor }, at(60), KEY);
      sizes.push(r.updates.length);
      seen.push(...r.updates.map((u) => u.refId));
      cursor = r.nextCursor;
    }
    expect(UPDATES_PAGE_SIZE).toBe(20);
    expect(sizes.join(',')).toBe('20,20,5');
    expect(new Set(seen).size).toBe(45);
    expect(seen[0]).toBe('other-44');
    expect(seen[44]).toBe('other-0');
    expect(cursor).toBeNull();
  });

  it('marks a person without a live post as gone', async () => {
    const v = await newViewer();
    await seed(v.id, 'match', 'nobody-here', iso(1));
    expect((await listUpdates(env.DB, v.id, {}, at(5), KEY)).updates[0]!.handle).toBeNull();
  });
});

describe('badgeCount', () => {
  it('equals pending incoming requests plus unread live accepted and match rows', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW); // pending incoming for b
    const c = await newViewer();
    await createPost(env.DB, c.id, { handle: 'Cedar Wren 03' });
    const d = await newViewer();
    await createPost(env.DB, d.id, { handle: 'Dune Wren 04' });
    const e = await newViewer();
    await createPost(env.DB, e.id, { handle: 'Elm Wren 05' });
    await seed(b.id, 'accepted', c.id, iso(1));
    await seed(b.id, 'match', d.id, iso(2));
    await seed(b.id, 'match', e.id, iso(3), iso(4)); // read: not counted
    expect(await badgeCount(env.DB, b.id, at(10))).toBe(3);
    expect((await listUpdates(env.DB, b.id, {}, at(10), KEY)).updates.filter((u) => !u.read && u.kind !== 'request' && u.handle !== null).length).toBe(2);
  });

  it('counts a request once: the chip is Pending plus the Updates badge, and the request row is in neither unread number', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW); // pending incoming for b
    expect(await count('notification WHERE user_id = ? AND kind = ? AND read_at IS NULL', b.id, 'request')).toBe(1); // the request wrote its own unread row
    expect(await unreadCount(env.DB, b.id, at(10))).toBe(0);
    expect(await badgeCount(env.DB, b.id, at(10))).toBe(1);
  });

  it('does not count a blocked person', async () => {
    const v = await newViewer();
    const other = await newViewer();
    await seed(v.id, 'accepted', other.id, iso(1));
    await blockPair(env.DB, v.id, other.id);
    expect(await badgeCount(env.DB, v.id, at(5))).toBe(0);
    expect((await listUpdates(env.DB, v.id, {}, at(5), KEY)).updates.length).toBe(0);
  });

  it('does not count a row about a person who is gone', async () => {
    const v = await newViewer();
    await seed(v.id, 'match', 'nobody-here', iso(1));
    await seed(v.id, 'accepted', 'nobody-else', iso(2));
    expect(await badgeCount(env.DB, v.id, at(5))).toBe(0);
  });
});

describe('unreadCount', () => {
  it('counts unread accepted and match rows about a live person, not requests, read rows, gone people or a blocked person', async () => {
    const v = await newViewer();
    const other = await newViewer();
    const live = await newViewer();
    await createPost(env.DB, live.id, { handle: 'Live Wren 06' });
    const live2 = await newViewer();
    await createPost(env.DB, live2.id, { handle: 'Live Wren 07' });
    await createPost(env.DB, other.id, { handle: 'Other Wren 08' });
    await seed(v.id, 'request', live.id, iso(1)); // request: Pending counts it
    await seed(v.id, 'match', live.id, iso(2));
    await seed(v.id, 'accepted', live2.id, iso(3), iso(4)); // read
    await seed(v.id, 'accepted', 'a1', iso(5)); // gone
    await seed(v.id, 'accepted', other.id, iso(6));
    await blockPair(env.DB, v.id, other.id);
    expect(await unreadCount(env.DB, v.id, at(10))).toBe(1);
  });
});

describe('mark all read', () => {
  const post = (viewer: Viewer | null, form = false) =>
    handleUpdatesRead(
      new Request('https://toolify.services/api/finder/updates-read', {
        method: 'POST',
        headers: { 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
        body: form ? '' : '{}',
      }),
      { viewer, db: env.DB, now: () => NOW },
    );
  const unread = (userId: string) => count('notification WHERE user_id = ? AND read_at IS NULL', userId);

  it('answers 401 signed out', async () => {
    expect((await post(null)).status).toBe(401);
  });

  it('a form post reads every unread row of the viewer, leaves others, and returns 303 to the updates view', async () => {
    const v = await newViewer();
    const other = await newViewer();
    await seed(v.id, 'match', 'm1', iso(1));
    await seed(v.id, 'match', 'm2', iso(2));
    await seed(other.id, 'match', 'm3', iso(3));
    const res = await post(v, true);
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/finder/requests?state=updates&status=updatesRead');
    expect(await unread(v.id)).toBe(0);
    expect(await unread(other.id)).toBe(1);
  });

  it('a JSON post answers ok with the new badge count', async () => {
    const { a, b, bPost } = await pair();
    await createRequest(env.DB, a.id, bPost, null, NOW);
    await seed(b.id, 'match', 'm1', iso(1));
    const body = (await (await post(b)).json()) as { ok: boolean; badge: number };
    expect(body.ok).toBe(true);
    expect(body.badge).toBe(1); // the pending request still counts
    expect(await unread(b.id)).toBe(0);
  });

  it('exports no GET handler, so a GET cannot change read state', () => {
    expect('GET' in route).toBe(false);
  });
});

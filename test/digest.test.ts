import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { ALERT_MIN_CLUES, PREF_CHANGES_PER_DAY } from '../src/config/finder';
import { legal } from '../src/config/site';
import { digestKey, evaluateDigests, isStrong, setMatchUpdates } from '../src/lib/dal/digest';
import type { Viewer } from '../src/lib/viewer';
import { handleMatchUpdates } from '../src/pages/api/finder/match-updates';
import { CLUE_KEYS, type Clues, type Scored, type Status } from '../src/lib/score';
import { ORIGIN, createPost, createUser, optIn, strongPair, truncate } from './helpers/seed';

const NOW = new Date('2026-12-06T03:17:00.000Z');
const SENTINEL = 'ZQSENTINEL9042';

beforeEach(() => truncate(env.DB, ['notification', 'email_outbox', 'notification_prefs', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));

const count = (sql: string, ...args: unknown[]) => env.DB.prepare(`SELECT count(*) AS n FROM ${sql}`).bind(...args).first<{ n: number }>().then((r) => r!.n);
const digests = () => env.DB.prepare(`SELECT recipient_id, ref_id, dedupe_key FROM email_outbox WHERE kind = 'digest' ORDER BY recipient_id`).all<{ recipient_id: string; ref_id: string; dedupe_key: string }>().then((r) => r.results);
const clues = (n: number): Clues => Object.fromEntries(CLUE_KEYS.map((k, i) => [k, (i < n ? 'agrees' : 'missing') as Status])) as Clues;
const scored = (tier: 0 | 1 | 2, forward: number, reverse = 0): Scored => ({ tier, score: forward + reverse, forward: clues(forward), reverse: clues(reverse), forwardCity: tier < 2, reverseCity: tier === 0 });

describe('isStrong', () => {
  it('counts exactly ALERT_MIN_CLUES agreeing clues at tier 0 as strong (>=, not >)', () => {
    expect(isStrong(scored(0, ALERT_MIN_CLUES))).toBe(true);
  });
  it('does not count tier 0 with no agreeing clue', () => {
    expect(isStrong(scored(0, 0))).toBe(false);
  });
  it('adds the two directions together', () => {
    expect(isStrong(scored(0, 0, ALERT_MIN_CLUES))).toBe(true);
  });
  it('does not count a city that agrees in one direction only, however many clues agree', () => {
    expect(isStrong(scored(1, 5))).toBe(false);
  });
});

describe('digestKey', () => {
  it('is per user and UTC day', () => {
    expect(digestKey('u1', NOW)).toBe('digest:u1:2026-12-06');
    expect(digestKey('u1', new Date('2026-12-06T23:59:59.999Z'))).toBe('digest:u1:2026-12-06');
    expect(digestKey('u1', new Date('2026-12-07T00:00:00.000Z'))).toBe('digest:u1:2026-12-07');
  });
});

describe('evaluateDigests', () => {
  it('writes one match notification and one digest row for an opted-in strong pair, and nothing more on a second run the same day', async () => {
    const { a, b } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    expect(await evaluateDigests(env, NOW)).toBe(1);
    const note = await env.DB.prepare('SELECT user_id, kind, ref_id FROM notification').all<{ user_id: string; kind: string; ref_id: string }>();
    expect(note.results).toEqual([{ user_id: a, kind: 'match', ref_id: b }]);
    expect(await digests()).toEqual([{ recipient_id: a, ref_id: '1', dedupe_key: digestKey(a, NOW) }]);
    expect(await evaluateDigests(env, NOW)).toBe(0); // already evaluated today: not due again
    expect(await count('notification')).toBe(1);
    expect(await count(`email_outbox WHERE kind = 'digest'`)).toBe(1);
  });

  it('does not re-alert a pair on a later day, and sends no empty digest', async () => {
    const { a } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW);
    const next = new Date(NOW.getTime() + 86_400_000);
    expect(await evaluateDigests(env, next)).toBe(1); // evaluated again, nothing new
    expect(await count('notification')).toBe(1);
    expect(await digests()).toHaveLength(1);
  });

  it('alerts both people when both opted in, one digest each', async () => {
    const { a, b } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    await optIn(env.DB, b);
    expect(await evaluateDigests(env, NOW)).toBe(2);
    expect(await count('notification')).toBe(2);
    expect((await digests()).map((d) => d.recipient_id).sort()).toEqual([a, b].sort());
  });

  it('writes nothing for an opted-in viewer with no strong match', async () => {
    const { a } = await strongPair(env.DB, { now: NOW, clues: 0 });
    await optIn(env.DB, a);
    expect(await evaluateDigests(env, NOW)).toBe(1);
    expect(await count('notification')).toBe(0);
    expect(await count('email_outbox')).toBe(0);
    expect(await count('notification_prefs WHERE last_eval_day = ?', '2026-12-06')).toBe(1);
  });

  it('does not alert when the city agrees in one direction only', async () => {
    const madrid = { twin_geoname_id: 3117735, twin_city_text: 'Madrid', twin_city_norm: 'madrid', twin_lat: 40.4165, twin_lon: -3.70256 };
    const { a, b } = await strongPair(env.DB, { now: NOW, b: madrid });
    await optIn(env.DB, a);
    await optIn(env.DB, b);
    await evaluateDigests(env, NOW);
    expect(await count('notification')).toBe(0);
    expect(await count('email_outbox')).toBe(0);
  });

  it('does not evaluate a viewer with no live post', async () => {
    const { a, postA } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    await env.DB.prepare('UPDATE posts SET expires_at = ? WHERE id = ?').bind('2026-12-01T00:00:00.000Z', postA).run();
    expect(await evaluateDigests(env, NOW)).toBe(0);
    expect(await count('notification')).toBe(0);
    expect(await count('email_outbox')).toBe(0);
  });

  it('does not evaluate or notify a viewer who has not opted in', async () => {
    await strongPair(env.DB, { now: NOW });
    expect(await evaluateDigests(env, NOW)).toBe(0);
    expect(await count('notification')).toBe(0);
    expect(await count('email_outbox')).toBe(0);
  });

  it('does not evaluate a viewer whose opt-in is off', async () => {
    const { a } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    await env.DB.prepare('UPDATE notification_prefs SET digest_opt_in = 0 WHERE user_id = ?').bind(a).run();
    expect(await evaluateDigests(env, NOW)).toBe(0);
    expect(await count('notification')).toBe(0);
  });

  it('never carries a differing clue value into the notification or digest rows (D-09)', async () => {
    const { a, b } = await strongPair(env.DB, { now: NOW, clues: 1, b: { own_song: SENTINEL, own_song_norm: SENTINEL.toLowerCase() }, a: { twin_song_norm: 'a different song' } });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW);
    expect(await count('notification WHERE user_id = ? AND ref_id = ?', a, b)).toBe(1); // the sentinel pair really was evaluated
    const dump = JSON.stringify([
      (await env.DB.prepare('SELECT * FROM notification').all()).results,
      (await env.DB.prepare('SELECT * FROM email_outbox').all()).results,
    ]).toLowerCase();
    expect(dump).not.toContain(SENTINEL.toLowerCase());
    expect(dump).not.toContain('a different song');
  });
});

describe('seed sanity', () => {
  it('a user with a post but no prefs row is never due', async () => {
    const u = await createUser(env.DB, { email: 'solo@example.com' });
    await createPost(env.DB, u, { published_at: new Date(NOW.getTime() - 3_600_000).toISOString(), expires_at: new Date(NOW.getTime() + 86_400_000).toISOString() });
    expect(await evaluateDigests(env, NOW)).toBe(0);
  });
});

// ---- 02.1-14 task 2: window, purge trap, cap, order, budget, concurrency ----
const DAY = 86_400_000;
const daysAgo = (n: number) => new Date(NOW.getTime() - n * DAY).toISOString();
const prefDay = (userId: string) => env.DB.prepare('SELECT last_eval_day AS d FROM notification_prefs WHERE user_id = ?').bind(userId).first<{ d: string | null }>().then((r) => r!.d);
const alerts = (userId: string) => count('notification WHERE user_id = ?', userId);

describe('evaluateDigests: the 29-day pair window', () => {
  it('skips a pair whose later post was published 30 days ago', async () => {
    const { a } = await strongPair(env.DB, { now: NOW, a: { published_at: daysAgo(30) }, b: { published_at: daysAgo(30) } });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW);
    expect(await alerts(a)).toBe(0);
  });

  it('alerts a pair whose later post was published 28 days ago', async () => {
    const { a } = await strongPair(env.DB, { now: NOW, a: { published_at: daysAgo(28) }, b: { published_at: daysAgo(40) } });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW);
    expect(await alerts(a)).toBe(1);
  });

  it('alerts a viewer who posted today against a candidate posted 40 days ago, the later post being today\'s', async () => {
    const { a } = await strongPair(env.DB, { now: NOW, b: { published_at: daysAgo(40) } });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW);
    expect(await alerts(a)).toBe(1);
  });

  it('does not recreate a match row the 30-day purge removed while both posts stay live', async () => {
    const { a } = await strongPair(env.DB, { now: NOW, a: { published_at: daysAgo(31) }, b: { published_at: daysAgo(31) } });
    await optIn(env.DB, a);
    await evaluateDigests(env, NOW); // the purged row is simply absent: nothing may bring it back
    expect(await alerts(a)).toBe(0);
    expect(await count('email_outbox')).toBe(0);
  });
});

describe('evaluateDigests: cap and fairness', () => {
  const dueViewers = async (n: number) => {
    const ids: string[] = [];
    while (ids.length < n) {
      const p = await strongPair(env.DB, { now: NOW });
      ids.push(p.a, p.b);
    }
    for (const id of ids.slice(0, n)) await optIn(env.DB, id);
    return ids.slice(0, n).sort();
  };

  it('evaluates at most the cap and the unreached viewers are evaluated by the next run', async () => {
    const ids = await dueViewers(5);
    expect(await evaluateDigests(env, NOW, 3)).toBe(3);
    const done = (await Promise.all(ids.map(prefDay))).filter(Boolean);
    expect(done).toHaveLength(3);
    expect(await evaluateDigests(env, NOW, 3)).toBe(2);
    expect(await evaluateDigests(env, NOW, 3)).toBe(0);
  });

  it('takes never-evaluated viewers first, then the longest-unevaluated', async () => {
    const [u1, u2, u3] = await dueViewers(3);
    await env.DB.prepare('UPDATE notification_prefs SET last_eval_day = ? WHERE user_id = ?').bind('2026-12-05', u1).run();
    await env.DB.prepare('UPDATE notification_prefs SET last_eval_day = ? WHERE user_id = ?').bind('2026-12-03', u2).run();
    await evaluateDigests(env, NOW, 1);
    expect([await prefDay(u1!), await prefDay(u2!), await prefDay(u3!)]).toEqual(['2026-12-05', '2026-12-03', '2026-12-06']);
    await evaluateDigests(env, NOW, 1);
    expect([await prefDay(u1!), await prefDay(u2!)]).toEqual(['2026-12-05', '2026-12-06']);
  });

  it('stays well under 200 ms of wall time per viewer with a 60-post pool (A5, measured about 1.5 ms)', async () => {
    const t = NOW.toISOString();
    const per = 60;
    const rows = 'WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM n WHERE i < ?1 - 1)';
    const post = (own: [string, string, number], twin: [string, string, number], pre: string) =>
      `${rows} INSERT INTO posts (id, user_id, season, clue_schema_version, handle, created_at, published_at, expires_at, own_cc, own_geoname_id, own_city_text, own_city_norm, twin_cc, twin_geoname_id, twin_city_text, twin_city_norm)
       SELECT '${pre}p' || i, '${pre}' || i, '2026', 1, 'H ' || i, ?2, ?2, ?3, '${own[0]}', ${own[2]}, '${own[1]}', lower('${own[1]}'), '${twin[0]}', ${twin[2]}, '${twin[1]}', lower('${twin[1]}') FROM n`;
    const exp = new Date(NOW.getTime() + 30 * DAY).toISOString();
    for (const pre of ['pt', 'es']) {
      await env.DB.prepare(`${rows} INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) SELECT '${pre}' || i, '', '${pre}' || i || '@example.com', 1, ?2, ?2, ?2 FROM n`).bind(per, t).run();
    }
    await env.DB.batch([
      env.DB.prepare(post(['PT', 'Lisbon', 2267057], ['ES', 'Barcelona', 3128760], 'pt')).bind(per, daysAgo(0.1), exp),
      env.DB.prepare(post(['ES', 'Barcelona', 3128760], ['PT', 'Lisbon', 2267057], 'es')).bind(per, daysAgo(0.1), exp),
      env.DB.prepare(`INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) SELECT id, 1, ?1, 'test' FROM "user"`).bind(t),
    ]);
    const t0 = Date.now();
    expect(await evaluateDigests(env, NOW)).toBe(per * 2);
    const ms = (Date.now() - t0) / (per * 2);
    expect(ms).toBeLessThan(200);
  });
});

describe('evaluateDigests: call budget', () => {
  it('stops after the group that fills the budget', async () => {
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const p = await strongPair(env.DB, { now: NOW });
      ids.push(p.a, p.b);
    }
    for (const id of ids) await optIn(env.DB, id);
    // One call for the due list plus at most three per group: a budget of 4 fits one group of 2, not two.
    expect(await evaluateDigests(env, NOW, 1000, 2, 4)).toBe(2);
    expect(await count('notification_prefs WHERE last_eval_day IS NOT NULL')).toBe(2);
  });
});

describe('evaluateDigests: overlapping runs', () => {
  it('leaves one digest per user and one notification per pair when two runs start together', async () => {
    const { a, b } = await strongPair(env.DB, { now: NOW });
    await optIn(env.DB, a);
    await optIn(env.DB, b);
    await Promise.all([evaluateDigests(env, NOW), evaluateDigests(env, NOW)]);
    expect(await alerts(a)).toBe(1);
    expect(await alerts(b)).toBe(1);
    expect((await digests()).map((d) => d.recipient_id).sort()).toEqual([a, b].sort());
  });
});

// ---- 02.1-14 task 3: the consent record and the toggle endpoint ----
const prefs = (userId: string) =>
  env.DB.prepare('SELECT digest_opt_in, consented_at, consent_version, opted_out_at FROM notification_prefs WHERE user_id = ?').bind(userId).first<{ digest_opt_in: number; consented_at: string | null; consent_version: string | null; opted_out_at: string | null }>();
const prefsJson = async (userId: string) => JSON.stringify(await prefs(userId)); // one-line strings keep a failing diff TAP-parseable
const want = (optedIn: number, consentedAt: string | null, version: string | null, optedOutAt: string | null) =>
  JSON.stringify({ digest_opt_in: optedIn, consented_at: consentedAt, consent_version: version, opted_out_at: optedOutAt });
const outboxDigest = (userId: string, key: string, sentAt: string | null) =>
  env.DB.prepare(`INSERT INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at, sent_at) VALUES (?, 'digest', 'user', ?, '1', ?, ?, ?)`).bind(crypto.randomUUID(), userId, key, NOW.toISOString(), sentAt).run();
const LATER = new Date(NOW.getTime() + 3_600_000);

describe('setMatchUpdates', () => {
  it('turning on records opt-in, the time and the current consent version', async () => {
    const u = await createUser(env.DB, { email: 'on@example.com' });
    await setMatchUpdates(env.DB, u, true, NOW);
    expect(await prefsJson(u)).toBe(want(1, NOW.toISOString(), legal.consentVersion, null));
  });

  it('turning off after on records the opt-out, keeps the consent fields, deletes unsent digest rows and keeps sent ones', async () => {
    const u = await createUser(env.DB, { email: 'off@example.com' });
    const other = await createUser(env.DB, { email: 'other@example.com' });
    await setMatchUpdates(env.DB, u, true, NOW);
    await outboxDigest(u, `digest:${u}:unsent`, null);
    await outboxDigest(u, `digest:${u}:sent`, NOW.toISOString());
    await outboxDigest(other, `digest:${other}:unsent`, null);
    await setMatchUpdates(env.DB, u, false, LATER);
    expect(await prefsJson(u)).toBe(want(0, NOW.toISOString(), legal.consentVersion, LATER.toISOString()));
    const left = (await env.DB.prepare(`SELECT dedupe_key FROM email_outbox WHERE kind = 'digest' ORDER BY dedupe_key`).all<{ dedupe_key: string }>()).results.map((r) => r.dedupe_key);
    expect(left.join(' ')).toBe([`digest:${other}:unsent`, `digest:${u}:sent`].sort().join(' '));
  });

  it('turning off when never on leaves an opted-out row and no error', async () => {
    const u = await createUser(env.DB, { email: 'never@example.com' });
    await setMatchUpdates(env.DB, u, false, NOW);
    expect(await prefsJson(u)).toBe(want(0, null, null, NOW.toISOString()));
  });

  it('turning on again clears the opt-out time and renews the consent record', async () => {
    const u = await createUser(env.DB, { email: 'again@example.com' });
    await setMatchUpdates(env.DB, u, true, NOW);
    await setMatchUpdates(env.DB, u, false, NOW);
    await setMatchUpdates(env.DB, u, true, LATER);
    expect(await prefsJson(u)).toBe(want(1, LATER.toISOString(), legal.consentVersion, null));
  });
});

describe('POST /api/finder/match-updates', () => {
  const send = (type: string, body: string) => new Request(`${ORIGIN}/api/finder/match-updates`, { method: 'POST', headers: { 'content-type': type, origin: ORIGIN }, body });
  const form = (on: string) => send('application/x-www-form-urlencoded', new URLSearchParams({ on }).toString());
  const json = (body: unknown) => send('application/json', JSON.stringify(body));
  const deps = (viewer: Viewer | null) => ({ viewer, db: env.DB, now: () => NOW });
  const signedIn = async (): Promise<Viewer> => {
    const email = `r${crypto.randomUUID()}@example.com`;
    return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: null };
  };
  const loc = (r: Response) => `${r.status} ${r.headers.get('location')}`;

  it('401 signed out, and nothing is written', async () => {
    expect((await handleMatchUpdates(json({ on: true }), deps(null))).status).toBe(401);
    expect(await count('notification_prefs')).toBe(0);
  });

  it('the form redirects 303 to the on status, then the off status', async () => {
    const v = await signedIn();
    expect(loc(await handleMatchUpdates(form('1'), deps(v)))).toBe('303 /finder/settings?status=matchOnDone');
    expect((await prefs(v.id))!.digest_opt_in).toBe(1);
    expect(loc(await handleMatchUpdates(form('0'), deps(v)))).toBe('303 /finder/settings?status=matchOffDone');
    expect((await prefs(v.id))!.digest_opt_in).toBe(0);
  });

  it('the 21st change in a UTC day is refused with the rate-limited status and writes nothing', async () => {
    const v = await signedIn();
    for (let i = 0; i < PREF_CHANGES_PER_DAY; i++) expect((await handleMatchUpdates(form(i % 2 ? '0' : '1'), deps(v))).headers.get('location')).toMatch(/Done$/);
    const last = (await prefs(v.id))!.digest_opt_in;
    expect(loc(await handleMatchUpdates(form(last ? '0' : '1'), deps(v)))).toBe('303 /finder/settings?status=rateLimited');
    expect((await prefs(v.id))!.digest_opt_in).toBe(last);
  });

  it('JSON answers ok with the new state, and 429 once the daily cap is hit', async () => {
    const v = await signedIn();
    expect(JSON.stringify(await (await handleMatchUpdates(json({ on: true }), deps(v))).json())).toBe('{"ok":true,"on":true}');
    expect(JSON.stringify(await (await handleMatchUpdates(json({ on: false }), deps(v))).json())).toBe('{"ok":true,"on":false}');
    for (let i = 2; i < PREF_CHANGES_PER_DAY; i++) await handleMatchUpdates(json({ on: true }), deps(v));
    const over = await handleMatchUpdates(json({ on: true }), deps(v));
    expect(`${over.status} ${JSON.stringify(await over.json())}`).toBe('429 {"ok":false,"code":"rate_limited"}');
  });

  it('refuses a missing or non-boolean value with 400 and does not spend the daily cap', async () => {
    const v = await signedIn();
    for (const bad of [json({}), json({ on: 'yes' }), json({ on: 1 }), form('maybe')]) expect((await handleMatchUpdates(bad, deps(v))).status).toBe(400);
    expect(await count('notification_prefs')).toBe(0);
    expect(await count('rate_counter WHERE key = ?', `prefs:${v.id}`)).toBe(0);
  });
});

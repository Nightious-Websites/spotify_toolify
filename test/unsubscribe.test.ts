import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { b64, encodeCursor, hmacKey } from '../src/lib/cursor';
import { tombstoneHash } from '../src/lib/dal/account';
import { handleUnsubscribe, unsubToken, verifyUnsubToken } from '../src/lib/unsub';
import { ORIGIN, createUser, openLimiter, optIn, truncate } from './helpers/seed';

// Token half (B-10), then the route half (02.1-18): the confirm form and the RFC 8058 one-click POST.
const KEY = env.UNSUB_HMAC_KEY;
const ID = 'user-9f3a';
const mac = async (key: string, msg: string) => b64(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(key, 'sign'), new TextEncoder().encode(msg))));
const idPart = (id: string) => b64(new TextEncoder().encode(id));
const flip = (c: string) => (c === 'A' ? 'B' : 'A');

describe('unsubscribe token', () => {
  it('round-trips to its user id', async () => {
    expect(await verifyUnsubToken(KEY, await unsubToken(KEY, ID))).toBe(ID);
  });

  it('is only base64url characters and one dot', async () => {
    expect(await unsubToken(KEY, ID)).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  });

  it('is deterministic and does not verify under another key', async () => {
    expect(await unsubToken(KEY, ID)).toBe(await unsubToken(KEY, ID));
    expect(await verifyUnsubToken('another-key', await unsubToken(KEY, ID))).toBeNull();
  });

  it('refuses a flipped character in either half', async () => {
    const [a, b] = (await unsubToken(KEY, ID)).split('.') as [string, string];
    for (const i of [0, a.length - 1]) expect(await verifyUnsubToken(KEY, `${a.slice(0, i)}${flip(a[i]!)}${a.slice(i + 1)}.${b}`)).toBeNull();
    for (const i of [0, b.length - 1]) expect(await verifyUnsubToken(KEY, `${a}.${b.slice(0, i)}${flip(b[i]!)}${b.slice(i + 1)}`)).toBeNull();
  });

  it('refuses a second spelling of a genuine MAC (spare trailing bits), so one token has one spelling', async () => {
    const [a, b] = (await unsubToken(KEY, ID)).split('.') as [string, string];
    const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
    const alt = ALPHABET[ALPHABET.indexOf(b.at(-1)!) ^ 1]!; // the low 2 bits of a 43-character MAC's last character are unused: same bytes
    expect(atob(`${b.slice(0, -1)}${alt}`.replace(/-/g, '+').replace(/_/g, '/'))).toBe(atob(b.replace(/-/g, '+').replace(/_/g, '/')));
    expect(await verifyUnsubToken(KEY, `${a}.${b.slice(0, -1)}${alt}`)).toBeNull();
  });

  it.each([
    ['empty', ''],
    ['no dot', 'abcdef'],
    ['dot only', '.'],
    ['empty id half', '.abc'],
    ['empty mac half', 'abc.'],
    ['an extra dot', 'a.b.c'],
    ['not base64', '!!!.???'],
    ['2 KB', `${'A'.repeat(2048)}.${'A'.repeat(2048)}`],
  ])('refuses %s', async (_name, token) => {
    expect(await verifyUnsubToken(KEY, token)).toBeNull();
  });

  it('refuses a truncated token and one with the halves swapped', async () => {
    const t = await unsubToken(KEY, ID);
    expect(await verifyUnsubToken(KEY, t.slice(0, -4))).toBeNull();
    expect(await verifyUnsubToken(KEY, t.split('.').reverse().join('.'))).toBeNull();
  });

  it('refuses a MAC made with the cursor key or the tombstone key, or under another prefix', async () => {
    for (const key of [env.CURSOR_HMAC_KEY, env.TOMBSTONE_HMAC_KEY]) expect(await verifyUnsubToken(KEY, `${idPart(ID)}.${await mac(key, `unsub:v1:${ID}`)}`)).toBeNull();
    for (const prefix of ['unsub:v2:', 'unsub:', '', 'tomb:']) expect(await verifyUnsubToken(KEY, `${idPart(ID)}.${await mac(KEY, prefix + ID)}`)).toBeNull();
  });

  it('refuses a real cursor and a real tombstone hash', async () => {
    const cursor = await encodeCursor({ tier: 0, score: 1, publishedAt: '2026-12-06T00:00:00.000Z', id: ID }, env.CURSOR_HMAC_KEY, '|0', new Date('2026-12-06T00:00:00.000Z'));
    expect(await verifyUnsubToken(KEY, cursor)).toBeNull();
    expect(await verifyUnsubToken(KEY, `${idPart(ID)}.${b64(Uint8Array.from((await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'a@example.com')).match(/../g)!.map((h) => parseInt(h, 16))))}`)).toBeNull();
  });

  it('does not let one user id vouch for another', async () => {
    const [, sig] = (await unsubToken(KEY, ID)).split('.') as [string, string];
    expect(await verifyUnsubToken(KEY, `${idPart('user-other')}.${sig}`)).toBeNull();
  });
});

// ---- 02.1-18: handleUnsubscribe ----
const NOW = new Date('2026-12-06T10:00:00.000Z');
const URL_ = `${ORIGIN}/finder/unsubscribe`;
const reply = async (res: Response) => `${res.status} ${res.headers.get('location')} [${await res.text()}]`;
const optedIn = (id: string) => env.DB.prepare('SELECT digest_opt_in AS n FROM notification_prefs WHERE user_id = ?').bind(id).first<{ n: number }>().then((r) => (r ? String(r.n) : 'none'));
const rows = (t: string) => env.DB.prepare(`SELECT count(*) AS n FROM ${t}`).first<{ n: number }>().then((r) => r!.n);
const deps = (over: Record<string, unknown> = {}) => ({ db: env.DB, key: KEY, limiter: openLimiter(), now: () => NOW, ...over });
const oneClickForm = (v = 'One-Click') => new URLSearchParams({ 'List-Unsubscribe': v });
const multipart = (v = 'One-Click') => {
  const f = new FormData();
  f.set('List-Unsubscribe', v);
  return f;
};
const send = (body: BodyInit | null, query = '', headers: Record<string, string> = {}) => new Request(`${URL_}${query}`, { method: 'POST', headers, body });
const tq = (token: string) => `?t=${encodeURIComponent(token)}`;

describe('handleUnsubscribe', () => {
  let user: string;
  let token: string;
  beforeEach(async () => {
    await truncate(env.DB, ['email_outbox', 'notification_prefs', 'rate_counter', 'account_state']);
    user = await createUser(env.DB, { email: `u${crypto.randomUUID()}@example.com` });
    await optIn(env.DB, user);
    await env.DB.prepare(`INSERT INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at) VALUES (?, 'digest', 'user', ?, '1', ?, ?)`).bind(crypto.randomUUID(), user, `digest:${user}:x`, NOW.toISOString()).run();
    token = await unsubToken(KEY, user);
  });

  it('a GET writes nothing (405, row counts equal before and after)', async () => {
    const before = `${await rows('notification_prefs')} ${await rows('email_outbox')} ${await optedIn(user)}`;
    expect(await reply(await handleUnsubscribe(new Request(`${URL_}${tq(token)}`), deps()))).toBe('405 null []');
    expect(`${await rows('notification_prefs')} ${await rows('email_outbox')} ${await optedIn(user)}`).toBe(before);
  });

  it('the confirm form turns updates off, drops unsent digests and 303s to ?done=1 with no token in the URL', async () => {
    const res = await handleUnsubscribe(send(new URLSearchParams({ token }), '', { 'content-type': 'application/x-www-form-urlencoded' }), deps());
    expect(await reply(res)).toBe('303 /finder/unsubscribe?done=1 []');
    expect(`${await optedIn(user)} ${await rows('email_outbox')}`).toBe('0 0');
  });

  it('a one-click urlencoded POST answers 200 with an empty body and no location, and turns updates off', async () => {
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), tq(token)), deps()))).toBe('200 null []');
    expect(await optedIn(user)).toBe('0');
  });

  it('a one-click multipart POST answers 200 with an empty body and no location, and turns updates off', async () => {
    expect(await reply(await handleUnsubscribe(send(multipart(), tq(token)), deps()))).toBe('200 null []');
    expect(await optedIn(user)).toBe('0');
  });

  it('a second one-click is still 200, and so is a confirm after it', async () => {
    await handleUnsubscribe(send(oneClickForm(), tq(token)), deps());
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), tq(token)), deps()))).toBe('200 null []');
    expect(await reply(await handleUnsubscribe(send(new URLSearchParams({ token })), deps()))).toBe('303 /finder/unsubscribe?done=1 []');
  });

  it('a one-click POST with a bad token is 400 with an empty body and applies nothing', async () => {
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), tq(`${token}x`)), deps()))).toBe('400 null []');
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), ''), deps()))).toBe('400 null []');
    expect(await optedIn(user)).toBe('1');
  });

  it('a confirm POST with a bad token 303s to the invalid state without echoing the token, and applies nothing', async () => {
    expect(await reply(await handleUnsubscribe(send(new URLSearchParams({ token: `${token}x` })), deps()))).toBe('303 /finder/unsubscribe?status=invalid []');
    expect(await optedIn(user)).toBe('1');
  });

  it('a wrong body (not One-Click) with a valid query token is not applied', async () => {
    expect((await reply(await handleUnsubscribe(send(oneClickForm('Nope'), tq(token)), deps()))).slice(0, 3)).toBe('303');
    expect(await optedIn(user)).toBe('1');
  });

  it('a body with no form content type is 400 and applies nothing', async () => {
    expect(await reply(await handleUnsubscribe(send('List-Unsubscribe=One-Click', tq(token), { 'content-type': 'text/plain' }), deps()))).toBe('400 null []');
    expect(await optedIn(user)).toBe('1');
  });

  it('a 2 KB body is 400 with or without a content-length, and applies nothing', async () => {
    const big = new URLSearchParams({ 'List-Unsubscribe': 'One-Click', pad: 'x'.repeat(2048) });
    expect(await reply(await handleUnsubscribe(send(big, tq(token)), deps()))).toBe('400 null []');
    const chunked = new Request(`${URL_}${tq(token)}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new ReadableStream({ start: (c) => { c.enqueue(new TextEncoder().encode(big.toString())); c.close(); } }), duplex: 'half' } as RequestInit);
    expect(await reply(await handleUnsubscribe(chunked, deps()))).toBe('400 null []');
    expect(await optedIn(user)).toBe('1');
  });

  it('is limited per token owner, never per address: one-click is 429, the form 303s to rateLimited, nothing applied', async () => {
    const keys: string[] = [];
    const limiter = { limit: async ({ key }: { key: string }) => (keys.push(key), { success: false }) } as RateLimit;
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), tq(token)), deps({ limiter })))).toBe('429 null []');
    expect(await reply(await handleUnsubscribe(send(new URLSearchParams({ token })), deps({ limiter })))).toBe(`303 /finder/unsubscribe?t=${encodeURIComponent(token)}&status=rateLimited []`);
    expect(keys.join(' ')).toBe(`unsub:${user} unsub:${user}`);
    expect(await optedIn(user)).toBe('1');
  });

  it('a storage failure is 500 empty for one-click and a server status for the form, never a redirect to done', async () => {
    const db = { batch: async () => { throw new Error('boom'); }, prepare: () => ({ bind: () => ({}) }) } as unknown as D1Database;
    expect(await reply(await handleUnsubscribe(send(oneClickForm(), tq(token)), deps({ db })))).toBe('500 null []');
    expect(await reply(await handleUnsubscribe(send(new URLSearchParams({ token })), deps({ db })))).toBe(`303 /finder/unsubscribe?t=${encodeURIComponent(token)}&status=server []`);
  });
});

import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { b64, encodeCursor, hmacKey } from '../src/lib/cursor';
import { tombstoneHash } from '../src/lib/dal/account';
import { unsubToken, verifyUnsubToken } from '../src/lib/unsub';

// Token half (B-10); the route half arrives with 02.1-18.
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

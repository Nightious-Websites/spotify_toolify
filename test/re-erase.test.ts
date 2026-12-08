import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { deleteAccount, reErase, tombstoneHash } from '../src/lib/dal/account';
import { handleReErase, type ReEraseDeps } from '../src/pages/api/admin/re-erase';
import type { Viewer } from '../src/lib/viewer';
import { banUser, createPost, truncate } from './helpers/seed';

const KEY = env.TOMBSTONE_HMAC_KEY;
const MOD = 'mod@example.com';
const CREATED = '2026-12-01T00:00:00.000Z';
const ERASED = new Date('2026-12-05T00:00:00.000Z');
const LATER = '2026-12-06T00:00:00.000Z';

beforeEach(() => truncate(env.DB, ['tombstone', 'session', 'reaction', 'post_contacts', 'posts', 'account_state', 'user']));

const one = async (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).first<Record<string, any>>();
const users = async () => (await env.DB.prepare('SELECT count(*) AS n FROM "user"').first<{ n: number }>())!.n;

/** A user row with a chosen creation stamp, the way a restore brings one back (createUser always stamps now). */
async function userAt(email: string, createdAt: string, id = crypto.randomUUID()) {
  await env.DB.prepare('INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) VALUES (?1, \'\', ?2, 1, ?3, ?3, ?3)').bind(id, email, createdAt).run();
  return id;
}

describe('reErase', () => {
  it('erases an account that came back from a restore and returns 1', async () => {
    const id = await userAt('back@Example.com', CREATED);
    await deleteAccount(env.DB, id, KEY, ERASED);
    expect(await users()).toBe(0);
    await userAt('back@Example.com', CREATED, id); // the restore
    expect(await reErase(env.DB, KEY, new Date(LATER))).toBe(1);
    expect(await users()).toBe(0);
  });

  it('leaves an account that registered again after the tombstone alone', async () => {
    const id = await userAt('again@example.com', CREATED);
    await deleteAccount(env.DB, id, KEY, ERASED);
    const fresh = await userAt('again@example.com', LATER);
    expect(await reErase(env.DB, KEY, new Date(LATER))).toBe(0);
    expect(await one('SELECT id FROM "user" WHERE id = ?', fresh)).toEqual({ id: fresh });
  });

  it('with no tombstones returns 0 and deletes nothing', async () => {
    await userAt('keep@example.com', CREATED);
    expect(await reErase(env.DB, KEY, new Date(LATER))).toBe(0);
    expect(await users()).toBe(1);
  });

  it('removes the sessions, post and reactions of the revived account and keeps a banned tombstone banned', async () => {
    const id = await userAt('gone@example.com', CREATED);
    const other = await userAt('other@example.com', CREATED);
    const theirPost = await createPost(env.DB, other);
    await banUser(env.DB, id);
    await deleteAccount(env.DB, id, KEY, ERASED);
    await userAt('gone@example.com', CREATED, id);
    const postId = await createPost(env.DB, id);
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES ('s1', ?1, 't1', ?1, ?1, ?2)`).bind(LATER, id),
      env.DB.prepare(`INSERT INTO reaction (post_id, user_id, kind, created_at) VALUES (?1, ?2, 'heart', ?3)`).bind(theirPost, id, LATER),
    ]);
    expect(await reErase(env.DB, KEY, new Date(LATER))).toBe(1);
    for (const sql of ['SELECT count(*) AS n FROM session', 'SELECT count(*) AS n FROM reaction', `SELECT count(*) AS n FROM posts WHERE id = '${postId}'`]) {
      expect((await one(sql))!.n).toBe(0);
    }
    expect((await one('SELECT banned FROM tombstone WHERE email_hmac = ?', await tombstoneHash(KEY, 'gone@example.com')))!.banned).toBe(1);
    expect((await one('SELECT count(*) AS n FROM posts WHERE id = ?', theirPost))!.n).toBe(1); // the counterpart is untouched
  });
});

describe('POST /api/admin/re-erase', () => {
  const viewer = (email: string): Viewer => ({ id: 'v', email, ageConfirmedAt: null });
  const deps = (v: Viewer | null): ReEraseDeps => ({ viewer: v, db: env.DB, moderators: env.MODERATOR_EMAILS, key: KEY, now: () => new Date(LATER) });

  it('answers a signed-out visitor and a non-moderator with an empty 404 and erases nothing', async () => {
    const id = await userAt('back@example.com', CREATED);
    await deleteAccount(env.DB, id, KEY, ERASED);
    await userAt('back@example.com', CREATED, id);
    for (const who of [null, viewer('stranger@example.com')]) {
      const res = await handleReErase(deps(who));
      expect([res.status, await res.text()]).toEqual([404, '']);
    }
    expect(await users()).toBe(1);
  });

  it('tells a moderator how many accounts it erased', async () => {
    const id = await userAt('back@example.com', CREATED);
    await deleteAccount(env.DB, id, KEY, ERASED);
    await userAt('back@example.com', CREATED, id);
    const res = await handleReErase(deps(viewer(MOD)));
    expect([res.status, await res.json()]).toEqual([200, { ok: true, erased: 1 }]);
    expect(await users()).toBe(0);
  });
});

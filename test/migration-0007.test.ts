import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { REACTION_KINDS } from '../src/config/finder';
import { createPost, createUser, truncate } from './helpers/seed';

const NOW = '2026-12-08T10:00:00.000Z';
const run = (sql: string, ...v: unknown[]) => env.DB.prepare(sql).bind(...v).run();
const count = (table: string, where = '1=1', ...v: unknown[]) =>
  env.DB.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).bind(...v).first<{ n: number }>().then((r) => r!.n);
const outbox = (id: string, kind: string, key: string) =>
  run('INSERT INTO email_outbox (id, kind, to_role, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?)', id, kind, 'user', key, NOW);
const react = (post: string, user: string, kind: string) =>
  run('INSERT INTO reaction (post_id, user_id, kind, created_at) VALUES (?, ?, ?, ?)', post, user, kind, NOW);
const notify = (id: string, user: string, kind: string, ref: string) =>
  run('INSERT INTO notification (id, user_id, kind, ref_id, created_at) VALUES (?, ?, ?, ?, ?)', id, user, kind, ref, NOW);
const sqlOf = (table: string) => env.DB.prepare('SELECT sql FROM sqlite_master WHERE name = ?').bind(table).first<{ sql: string }>().then((r) => r!.sql);

beforeEach(() => truncate(env.DB, ['email_outbox', 'reaction', 'notification', 'notification_prefs', 'post_contacts', 'posts', 'account_state', 'user']));

describe('migration 0007', () => {
  it('accepts a digest outbox row', async () => {
    await outbox('o1', 'digest', 'k1');
    expect(await count('email_outbox', "kind = 'digest'")).toBe(1);
  });

  it('rejects an unknown outbox kind', async () => {
    await expect(outbox('o1', 'bogus', 'k1')).rejects.toThrow(/CHECK/);
  });

  it('keeps dedupe_key unique after the rebuild', async () => {
    await outbox('o1', 'request', 'k1');
    await expect(outbox('o2', 'digest', 'k1')).rejects.toThrow(/UNIQUE/);
  });

  it('checks playlist_id as NULL or 22 alphanumerics', async () => {
    const u = await createUser(env.DB, { email: 'p@example.com' });
    const id22 = '37i9dQZF1DXcBWIGoYBM5M';
    const post = await createPost(env.DB, u, { playlist_id: id22 });
    expect(await count('posts', 'id = ? AND playlist_id = ?', post, id22)).toBe(1);
    await run('UPDATE posts SET playlist_id = NULL WHERE id = ?', post);
    for (const bad of [id22.slice(1), `${id22}x`, `${id22.slice(1)}-`]) {
      await expect(run('UPDATE posts SET playlist_id = ? WHERE id = ?', bad, post)).rejects.toThrow(/CHECK/);
    }
  });

  it('keeps account_state.locale free of an enumerated CHECK', async () => {
    const u = await createUser(env.DB, { email: 'l@example.com' });
    await run('INSERT INTO account_state (user_id, last_seen_day, locale) VALUES (?, ?, ?)', u, '2026-12-08', 'xx');
    expect(await count('account_state', "locale = 'xx'")).toBe(1);
  });

  it('accepts each REACTION_KINDS key and rejects another', async () => {
    const u = await createUser(env.DB, { email: 'r@example.com' });
    for (const kind of REACTION_KINDS) {
      const author = await createUser(env.DB, { email: `${kind}@example.com` });
      await react(await createPost(env.DB, author), u, kind);
    }
    expect(await count('reaction')).toBe(REACTION_KINDS.length);
    await expect(react(await createPost(env.DB, u), u, 'bogus')).rejects.toThrow(/CHECK/);
  });

  it('lists exactly REACTION_KINDS in the reaction CHECK', async () => {
    const listed = [...(await sqlOf('reaction')).matchAll(/'(\w+)'/g)].map((m) => m[1]);
    expect(listed).toEqual([...REACTION_KINDS]);
  });

  it('allows one reaction per post and user', async () => {
    const u = await createUser(env.DB, { email: 'o@example.com' });
    const post = await createPost(env.DB, u);
    await react(post, u, 'heart');
    await expect(react(post, u, 'fire')).rejects.toThrow(/UNIQUE|PRIMARY/);
  });

  it('keeps a notification once per (user, kind, ref)', async () => {
    const u = await createUser(env.DB, { email: 'n@example.com' });
    await notify('n1', u, 'request', 'other');
    await expect(notify('n2', u, 'request', 'other')).rejects.toThrow(/UNIQUE/);
    await notify('n3', u, 'accepted', 'other');
    await expect(notify('n4', u, 'bogus', 'x')).rejects.toThrow(/CHECK/);
  });

  it('cascades reactions, notifications and prefs on user delete, and reactions on post delete', async () => {
    const u = await createUser(env.DB, { email: 'c@example.com' });
    const v = await createUser(env.DB, { email: 'd@example.com' });
    const post = await createPost(env.DB, v);
    await react(post, u, 'heart');
    await notify('n1', u, 'match', v);
    await run('INSERT INTO notification_prefs (user_id) VALUES (?)', u);
    await run('DELETE FROM "user" WHERE id = ?', u);
    expect([await count('reaction'), await count('notification'), await count('notification_prefs')]).toEqual([0, 0, 0]);
    await react(post, v, 'fire');
    await run('DELETE FROM posts WHERE id = ?', post);
    expect(await count('reaction')).toBe(0);
  });

  it('defaults notification_prefs.digest_opt_in to 0', async () => {
    const u = await createUser(env.DB, { email: 'x@example.com' });
    await run('INSERT INTO notification_prefs (user_id) VALUES (?)', u);
    expect(await count('notification_prefs', 'user_id = ? AND digest_opt_in = 0', u)).toBe(1);
  });

  it('leaves no foreign key violations', async () => {
    expect((await env.DB.prepare('PRAGMA foreign_key_check').all()).results).toEqual([]);
  });

  it('creates each new table as STRICT', async () => {
    for (const t of ['email_outbox', 'reaction', 'notification', 'notification_prefs']) {
      expect(await sqlOf(t)).toMatch(/STRICT\s*$/);
    }
  });
});

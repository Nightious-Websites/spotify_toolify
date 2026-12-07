import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REPORTS_PER_DAY } from '../src/config/finder';
import { alertModerators, discordPayload } from '../src/lib/alerts';
import { tombstoneHash } from '../src/lib/dal/account';
import { stubSent } from '../src/lib/mail';
import { drainOutbox } from '../src/lib/outbox';
import { handleReport, type ReportDeps } from '../src/pages/api/finder/report';
import type { Viewer } from '../src/lib/viewer';
import { createPost, createUser, openLimiter, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';
const HOOK = 'https://discord.example.test/api/webhooks/1/secret-token';

beforeEach(() => truncate(env.DB, ['reports', 'connection_contacts', 'connections', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));
afterEach(() => vi.restoreAllMocks());

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@Example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};

const post = (url: string, body: unknown) =>
  new Request(`${ORIGIN}${url}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) });

// alert() collects the promise the endpoint would hand to waitUntil, so a test can await it.
const reporting = (viewer: Viewer | null, over: Partial<ReportDeps> = {}, hook = HOOK) => {
  const pending: Promise<void>[] = [];
  const deps: ReportDeps = {
    viewer,
    db: env.DB,
    reportWrite: openLimiter(),
    hmacKey: env.TOMBSTONE_HMAC_KEY,
    now: () => NOW,
    alert: (id, reason, now) => void pending.push(alertModerators({ DISCORD_WEBHOOK_URL: hook }, env.DB, id, reason, now)),
    ...over,
  };
  return { deps, settled: () => Promise.all(pending) };
};

const webhook = () => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 204 }));

describe('report tracer', () => {
  it('stores reason, details and the keyed hash of the reported address, never the address, and answers 201', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' });
    const hook = webhook();
    const { deps, settled } = reporting(me);
    const res = await handleReport(post('/api/finder/report', { postId, reason: 'harassment', details: 'x'.repeat(200) }), deps);
    await settled();
    expect(res.status).toBe(201);

    const row = (await env.DB.prepare('SELECT * FROM reports').first<Record<string, any>>())!;
    expect(row).toMatchObject({ reporter_id: me.id, reported_user_id: them.id, post_id: postId, reason: 'harassment', details: 'x'.repeat(200) });
    expect(row.reported_email_hmac).toBe(await tombstoneHash(env.TOMBSTONE_HMAC_KEY, them.email));
    expect(JSON.stringify(row).toLowerCase()).not.toContain(them.email.toLowerCase());
    expect(hook).toHaveBeenCalledTimes(1);
  });

  it('a connection the viewer belongs to is a target too, and an unrelated one is not found', async () => {
    const [me, them, stranger] = [await newViewer(), await newViewer(), await newViewer()];
    const [lo, hi] = me.id < them.id ? [me.id, them.id] : [them.id, me.id];
    await env.DB.prepare(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at) VALUES ('c1', ?, ?, ?, ?, 'pending', ?)`)
      .bind(lo, hi, me.id, them.id, NOW.toISOString()).run();
    webhook();
    const ok = await handleReport(post('/api/finder/report', { connectionId: 'c1', reason: 'spam' }), reporting(me).deps);
    expect(ok.status).toBe(201);
    expect((await env.DB.prepare('SELECT reported_user_id, post_id, details FROM reports').first<Record<string, any>>())).toEqual({ reported_user_id: them.id, post_id: null, details: null });
    const no = await handleReport(post('/api/finder/report', { connectionId: 'c1', reason: 'spam' }), reporting(stranger).deps);
    expect(no.status).toBe(404);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(1);
  });

  it('rejects 600 characters of details, scraping, an unknown reason and a missing or double target with 400 invalid, and stores nothing', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    const { deps } = reporting(me);
    for (const body of [
      { postId, reason: 'harassment', details: 'x'.repeat(600) },
      { postId, reason: 'scraping' },
      { postId, reason: 'nope' },
      { reason: 'spam' },
      { postId, connectionId: 'c1', reason: 'spam' },
      { postId, reason: 'spam', details: 5 },
    ]) {
      const res = await handleReport(post('/api/finder/report', body), deps);
      expect([res.status, ((await res.json()) as any).code]).toEqual([400, 'invalid']);
    }
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(0);
  });

  it('401 signed out, 400 for a form post, 404 for a post the viewer cannot see', async () => {
    const me = await newViewer();
    expect((await handleReport(post('/api/finder/report', {}), reporting(null).deps)).status).toBe(401);
    const form = new Request(`${ORIGIN}/api/finder/report`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: 'reason=spam' });
    expect((await handleReport(form, reporting(me).deps)).status).toBe(400);
    expect((await handleReport(post('/api/finder/report', { postId: 'ghost', reason: 'spam' }), reporting(me).deps)).status).toBe(404);
  });

  it('writes one moderator_alert outbox row (dedupe report:<id>) and one Discord call whose body is only an id and a reason', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' }, { share_email: 1, instagram: 'secret_insta' });
    const hook = webhook();
    const { deps, settled } = reporting(me);
    await handleReport(post('/api/finder/report', { postId, reason: 'impersonation', details: 'it is Quiet Heron 03 at secret_insta' }), deps);
    await settled();

    const id = (await env.DB.prepare('SELECT id FROM reports').first<{ id: string }>())!.id;
    const rows = (await env.DB.prepare('SELECT kind, to_role, ref_id, dedupe_key, recipient_id FROM email_outbox').all()).results;
    expect(rows).toEqual([{ kind: 'moderator_alert', to_role: 'moderators', ref_id: id, dedupe_key: `report:${id}`, recipient_id: null }]);

    expect(hook).toHaveBeenCalledTimes(1);
    const [url, init] = hook.mock.calls[0]!;
    expect(url).toBe(HOOK);
    const body = JSON.parse(String(init!.body));
    expect(Object.keys(body).sort()).toEqual(['allowed_mentions', 'content']);
    expect(body).toEqual(discordPayload(id, 'impersonation'));
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(body.content).toBe(`New report ${id}, reason impersonation`);
    for (const secret of [them.email, 'Quiet Heron', 'secret_insta', 'it is']) expect(String(init!.body)).not.toContain(secret);
  });

  it('the moderator email carries the id and reason only', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' });
    webhook();
    const { deps, settled } = reporting(me);
    await handleReport(post('/api/finder/report', { postId, reason: 'spam', details: 'details with Quiet Heron 03' }), deps);
    await settled();
    const id = (await env.DB.prepare('SELECT id FROM reports').first<{ id: string }>())!.id;
    const before = stubSent.length;
    expect(await drainOutbox(env, NOW)).toEqual({ sent: 1, failed: 0 });
    const mail = stubSent.slice(before).find((m) => m.to === 'mod@example.com')!;
    expect(mail.text).toContain(id);
    expect(mail.text).toContain('spam');
    for (const secret of [them.email, 'Quiet Heron', 'details with']) expect(mail.text + mail.subject).not.toContain(secret);
  });

  it('with DISCORD_WEBHOOK_URL empty the report still succeeds, the mail row is written and alert:discord-unconfigured is logged', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    const hook = webhook();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { deps, settled } = reporting(me, {}, '');
    expect((await handleReport(post('/api/finder/report', { postId, reason: 'other' }), deps)).status).toBe(201);
    await settled();
    expect(hook).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('alert:discord-unconfigured');
    expect((await env.DB.prepare('SELECT count(*) AS n FROM email_outbox').first<{ n: number }>())!.n).toBe(1);
  });

  it('a failing Discord webhook is logged by reason code only and never throws', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError(`boom ${HOOK}`));
    await alertModerators({ DISCORD_WEBHOOK_URL: HOOK }, env.DB, 'r1', 'spam', NOW);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));
    await alertModerators({ DISCORD_WEBHOOK_URL: HOOK }, env.DB, 'r2', 'spam', NOW);
    expect(err.mock.calls).toEqual([['alert:discord-failed', 'TypeError'], ['alert:discord-status', 500]]);
  });

  it('the 11th report in a day by one user answers 429 rate_limited', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    webhook();
    const { deps } = reporting(me);
    for (let i = 0; i < REPORTS_PER_DAY; i++) expect((await handleReport(post('/api/finder/report', { postId, reason: 'spam' }), deps)).status).toBe(201);
    const res = await handleReport(post('/api/finder/report', { postId, reason: 'spam' }), deps);
    expect([res.status, ((await res.json()) as any).code]).toEqual([429, 'rate_limited']);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(REPORTS_PER_DAY);
  });

  it('the REPORT_WRITE burst answers 429 before anything is read or written', async () => {
    const me = await newViewer();
    const res = await handleReport(post('/api/finder/report', { postId: 'x', reason: 'spam' }), reporting(me, { reportWrite: { limit: async () => ({ success: false }) } }).deps);
    expect(res.status).toBe(429);
  });
});

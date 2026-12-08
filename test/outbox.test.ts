import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { legal } from '../src/config/site';
import { createRequest } from '../src/lib/dal/connections';
import { stubSent } from '../src/lib/mail';
import { drainOutbox, enqueue, requestKey, type OutboxEnv, type OutboxItem } from '../src/lib/outbox';
import { createPost, createUser, truncate } from './helpers/seed';

const at = (hhmm: string, day = '06') => new Date(`2026-12-${day}T${hhmm}:00.000Z`);
const newUser = (email = `u${crypto.randomUUID()}@example.com`) => createUser(env.DB, { email }).then((id) => ({ id, email }));

beforeEach(() => truncate(env.DB, ['email_outbox', 'reports', 'connection_contacts', 'connections', 'post_contacts', 'posts']));

const testEnv = (over: Partial<OutboxEnv> = {}): OutboxEnv => ({
  DB: env.DB,
  MAIL_PRIMARY: env.MAIL_PRIMARY,
  MAIL_FALLBACK: env.MAIL_FALLBACK,
  MAIL_FROM: env.MAIL_FROM,
  MODERATOR_EMAILS: env.MODERATOR_EMAILS,
  ...over,
});
const dead = { MAIL_PRIMARY: 'none', MAIL_FALLBACK: 'none' }; // no such transport: every send fails

const queue = (item: Partial<OutboxItem> & Pick<OutboxItem, 'dedupeKey'>, now: Date) =>
  env.DB.batch([enqueue(env.DB, { kind: 'request', toRole: 'user', recipientId: null, refId: null, ...item }, now)]);
const request = (recipientId: string, now: Date) => queue({ recipientId, dedupeKey: requestKey(recipientId, now) }, now);
const rows = () => env.DB.prepare('SELECT * FROM email_outbox ORDER BY created_at').all<Record<string, any>>().then((r) => r.results);
const mailsTo = (to: string, from: number) => stubSent.slice(from).filter((m) => m.to === to);

describe('outbox', () => {
  it('enqueue twice in one hour for one recipient leaves one row', async () => {
    const u = await newUser();
    await request(u.id, at('12:05'));
    await request(u.id, at('12:50'));
    expect(await rows()).toHaveLength(1);
    await request(u.id, at('13:01'));
    expect(await rows()).toHaveLength(2);
  });

  it('two requests to one recipient within the hour queue one row through createRequest', async () => {
    const now = new Date();
    const b = await newUser();
    const bPost = await createPost(env.DB, b.id, {}, { share_email: 1 });
    for (const _ of [1, 2]) {
      const s = await newUser();
      await createPost(env.DB, s.id, {}, { share_email: 1 });
      expect((await createRequest(env.DB, s.id, bPost, null, now)).ok).toBe(true);
    }
    expect(await rows()).toEqual([expect.objectContaining({ kind: 'request', to_role: 'user', recipient_id: b.id })]);
  });

  it('sends one request mail per recipient and skips a recipient mailed less than 60 minutes ago until the hour passes', async () => {
    const u = await newUser();
    const from = stubSent.length;
    await request(u.id, at('12:10'));
    await request(u.id, at('13:10')); // second window, still unsent
    await drainOutbox(testEnv(), at('13:20'));
    expect(mailsTo(u.email, from)).toHaveLength(1);
    expect((await rows()).every((r) => r.sent_at)).toBe(true); // the second row was folded into the first mail

    await request(u.id, at('14:10'));
    await drainOutbox(testEnv(), at('14:15')); // 55 minutes after the last mail
    expect(mailsTo(u.email, from)).toHaveLength(1);
    expect((await rows()).filter((r) => !r.sent_at)).toHaveLength(1);
    await drainOutbox(testEnv(), at('14:21'));
    expect(mailsTo(u.email, from)).toHaveLength(2);
  });

  it('marks rows of deleted recipients done without sending', async () => {
    const u = await newUser();
    await request(u.id, at('12:10'));
    await env.DB.prepare('DELETE FROM "user" WHERE id = ?').bind(u.id).run(); // recipient_id becomes NULL
    const from = stubSent.length;
    await drainOutbox(testEnv(), at('12:20'));
    expect(stubSent.length).toBe(from);
    expect(await rows()).toEqual([expect.objectContaining({ recipient_id: null, sent_at: at('12:20').toISOString() })]);
  });

  it('increments attempts on a failed send and stops retrying after 5 attempts', async () => {
    const u = await newUser();
    await request(u.id, at('12:10'));
    for (let i = 1; i <= 5; i++) {
      await drainOutbox(testEnv(dead), at('12:20'));
      expect((await rows())[0]).toMatchObject({ attempts: i, sent_at: null });
    }
    const from = stubSent.length;
    await drainOutbox(testEnv(), at('12:30'));
    expect(stubSent.length).toBe(from);
    expect((await rows())[0]).toMatchObject({ attempts: 5, sent_at: null });
  });

  it('sends operator rows to the legal contact address', async () => {
    const from = stubSent.length;
    await queue({ kind: 'data_request', toRole: 'operator', refId: 'dr-77', dedupeKey: 'data_request:dr-77' }, at('12:00'));
    await drainOutbox(testEnv(), at('12:05'));
    const sent = stubSent.slice(from);
    expect(sent.map((m) => m.to)).toEqual([legal.contactEmail]);
    expect(sent[0]!.subject).toContain('dr-77');
  });

  it('sends moderator rows to each MODERATOR_EMAILS address with the report id and reason code only', async () => {
    await env.DB.prepare("INSERT INTO reports (id, reason, details, created_at) VALUES ('rep-1', 'harassment', 'ZQDETAILS', ?)").bind(at('12:00').toISOString()).run();
    await queue({ kind: 'moderator_alert', toRole: 'moderators', refId: 'rep-1', dedupeKey: 'moderator_alert:rep-1' }, at('12:00'));
    const from = stubSent.length;
    await drainOutbox(testEnv({ MODERATOR_EMAILS: 'm1@example.com, m2@example.com,' }), at('12:05'));
    const sent = stubSent.slice(from);
    expect(sent.map((m) => m.to).sort()).toEqual(['m1@example.com', 'm2@example.com']);
    expect(sent[0]!.text).toContain('rep-1');
    expect(sent[0]!.text).toContain('harassment');
    expect(sent[0]!.text).not.toContain('ZQDETAILS');
    expect((await rows())[0]!.sent_at).not.toBeNull();
  });

  it('keeps the requester handle, note and clues out of the request mail', async () => {
    const now = new Date();
    const a = await newUser();
    const b = await newUser();
    await createPost(env.DB, a.id, { handle: 'ZQHANDLE Fox 01', own_song: 'ZQCLUE', own_song_norm: 'zqclue' }, { share_email: 1, instagram: 'zq_insta' });
    const bPost = await createPost(env.DB, b.id, {}, { share_email: 1 });
    await createRequest(env.DB, a.id, bPost, 'ZQNOTE hello', now);
    const from = stubSent.length;
    await drainOutbox(testEnv(), new Date(now.getTime() + 60_000));
    const mail = mailsTo(b.email, from);
    expect(mail).toHaveLength(1);
    const body = `${mail[0]!.subject}\n${mail[0]!.text}`;
    for (const secret of ['ZQHANDLE', 'ZQNOTE', 'ZQCLUE', 'zq_insta', a.email]) expect(body).not.toContain(secret);
  });
  describe('locale (B-02)', () => {
    const draft = { LOCALES_DRAFT: '1' };
    const withLocale = (id: string, locale: string) =>
      env.DB.prepare('INSERT INTO account_state (user_id, last_seen_day, locale) VALUES (?, ?, ?)').bind(id, '2026-12-06', locale).run();
    const drainOne = async (id: string, e: Partial<OutboxEnv>) => {
      const from = stubSent.length;
      await request(id, at('12:00'));
      await drainOutbox(testEnv(e), at('12:30'));
      return stubSent.slice(from);
    };

    it('a recipient with locale en-XA gets a pseudo-localized request notice', async () => {
      const u = await newUser();
      await withLocale(u.id, 'en-XA');
      const [m] = await drainOne(u.id, draft);
      expect(m!.subject).toMatch(/^⟦.*⟧$/);
    });

    it('a locale outside enabledLocales gets English, so does en-XA without the draft switch', async () => {
      const de = await newUser();
      await withLocale(de.id, 'de');
      expect((await drainOne(de.id, draft))[0]!.subject).not.toContain('⟦');
      const xa = await newUser();
      await withLocale(xa.id, 'en-XA');
      expect((await drainOne(xa.id, { LOCALES_DRAFT: '0' }))[0]!.subject).not.toContain('⟦');
    });

    it('a recipient with no account_state row gets English', async () => {
      const u = await newUser();
      expect((await drainOne(u.id, draft))[0]!.subject).not.toContain('⟦');
    });

    it('moderator alert and data-request mails stay English whatever the draft switch', async () => {
      await env.DB.prepare("INSERT INTO reports (id, reason, details, created_at) VALUES ('rep-loc', 'spam', NULL, ?)").bind(at('12:00').toISOString()).run();
      await queue({ kind: 'data_request', toRole: 'operator', refId: 'req1', dedupeKey: 'dr:locale' }, at('12:00'));
      await queue({ kind: 'moderator_alert', toRole: 'moderators', refId: 'rep-loc', dedupeKey: 'ma:locale' }, at('12:01'));
      const from = stubSent.length;
      await drainOutbox(testEnv({ ...draft, MODERATOR_EMAILS: 'mod@example.com' }), at('12:30'));
      expect(stubSent.slice(from).map((m) => m.subject)).toEqual(['Data request req1', 'New report rep-loc']);
    });
  });
});

describe('outbox: digest rows', () => {
  it('the request drain leaves a digest row unsent and untried', async () => {
    const u = await newUser();
    await queue({ kind: 'digest', recipientId: u.id, refId: '2', dedupeKey: `digest:${u.id}:2026-12-06` }, at('03:20'));
    const from = stubSent.length;
    expect(await drainOutbox(testEnv(), at('03:30'))).toEqual({ sent: 0, failed: 0 });
    expect(stubSent.length).toBe(from);
    expect((await rows())[0]).toMatchObject({ kind: 'digest', sent_at: null, attempts: 0 });
  });
});

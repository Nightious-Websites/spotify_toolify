import { DIGEST_DRAIN_PER_TICK, DIGEST_MAX_AGE_HOURS } from '../config/finder';
import { enabledLocales } from '../config/locales';
import { legal } from '../config/site';
import { windowStart } from './limits';
import { dataRequestMessage, digestMessage, moderatorAlertMessage, reportReviewMessage, requestMessage, sendMail, type MailEnv, type MailMessage } from './mail';

export type OutboxEnv = MailEnv & { DB: D1Database; MODERATOR_EMAILS: string; UNSUB_HMAC_KEY: string; LOCALES_DRAFT?: string };
export type OutboxItem = {
  kind: 'request' | 'report_review' | 'data_request' | 'moderator_alert' | 'digest';
  toRole: 'user' | 'operator' | 'moderators';
  recipientId: string | null;
  refId: string | null;
  dedupeKey: string;
};

const MAX_ATTEMPTS = 5;
const REQUEST_SPACING_MS = 3_600_000;

/** One request row per recipient per hour window: a second enqueue in the hour hits the unique key and is ignored. */
export const requestKey = (recipientId: string, now: Date) => `request:${recipientId}:${windowStart(now, 'hour')}`;

/** The prepared statement, not yet run, so callers put it in their own batch (atomic with the change that causes the mail). */
export const enqueue = (db: D1Database, item: OutboxItem, now: Date) =>
  db
    .prepare('INSERT OR IGNORE INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(crypto.randomUUID(), item.kind, item.toRole, item.recipientId, item.refId, item.dedupeKey, now.toISOString());

type Row = { id: string; kind: OutboxItem['kind']; to_role: OutboxItem['toRole']; recipient_id: string | null; ref_id: string | null; created_at: string };

// null: nobody left to tell (deleted or opted-out recipient, stale digest, vanished report), so the row is done. []: no address configured, so it is a failure to retry.
async function messagesFor(env: OutboxEnv, r: Row, now: Date): Promise<MailMessage[] | null> {
  if (r.kind === 'digest' && now.getTime() - Date.parse(r.created_at) > DIGEST_MAX_AGE_HOURS * 3_600_000) return null;
  let reason = '';
  if (r.kind === 'moderator_alert') {
    reason = (await env.DB.prepare('SELECT reason FROM reports WHERE id = ?').bind(r.ref_id).first<{ reason: string }>())?.reason ?? '';
    if (!reason) return null;
  }
  let to: string[];
  let locale = 'en'; // operator and moderator mails stay English (R-43)
  if (r.to_role === 'operator') to = [legal.contactEmail];
  else if (r.to_role === 'moderators') to = (env.MODERATOR_EMAILS ?? '').split(',').map((a) => a.trim()).filter(Boolean);
  else {
    const u = r.recipient_id
      ? await env.DB.prepare(
          'SELECT u.email, s.locale, p.digest_opt_in FROM "user" u LEFT JOIN account_state s ON s.user_id = u.id LEFT JOIN notification_prefs p ON p.user_id = u.id WHERE u.id = ?',
        )
          .bind(r.recipient_id)
          .first<{ email: string; locale: string | null; digest_opt_in: number | null }>()
      : null;
    if (!u) return null;
    if (r.kind === 'digest') {
      // Consent is re-checked at send time: an opt-out since queueing wins (T-02.1-64). A count that is not a positive integer is never mailed.
      const count = Number(r.ref_id);
      if (u.digest_opt_in !== 1 || !Number.isInteger(count) || count < 1) return null;
      return [await digestMessage(u.email, r.recipient_id!, count, u.locale && enabledLocales(env).includes(u.locale) ? u.locale : 'en', env.UNSUB_HMAC_KEY)];
    }
    to = [u.email];
    if (u.locale && enabledLocales(env).includes(u.locale)) locale = u.locale;
  }
  const ref = r.ref_id ?? '';
  return to.map((a) =>
    r.kind === 'request' ? requestMessage(a, locale) : r.kind === 'report_review' ? reportReviewMessage(a, locale) : r.kind === 'data_request' ? dataRequestMessage(a, ref) : moderatorAlertMessage(a, ref, reason),
  );
}

/**
 * Sends unsent rows oldest first through sendMail, resolving each address at send time. Request and other mail goes first
 * (up to `limit` rows), then up to DIGEST_DRAIN_PER_TICK digest rows, so a digest backlog never delays a request.
 * A recipient gets one request mail per 60 minutes: later queued rows fold into the mail just sent, and a recipient mailed within the hour waits.
 * Logs reason codes only. shortcut: a moderator row with several addresses retries all of them if one fails, upgrade with per-address rows.
 */
export async function drainOutbox(env: OutboxEnv, now: Date, limit = 50): Promise<{ sent: number; failed: number }> {
  const db = env.DB;
  const at = now.toISOString();
  const recent = new Date(now.getTime() - REQUEST_SPACING_MS).toISOString();
  const unsent = (op: '<>' | '=', n: number) =>
    db
      .prepare(`SELECT id, kind, to_role, recipient_id, ref_id, created_at FROM email_outbox WHERE sent_at IS NULL AND kind ${op} 'digest' AND attempts < ?1 ORDER BY created_at, id LIMIT ?2`)
      .bind(MAX_ATTEMPTS, n)
      .all<Row>();
  const rows = [...(await unsent('<>', limit)).results, ...(await unsent('=', DIGEST_DRAIN_PER_TICK)).results];
  const tried = new Map<string, boolean>(); // request recipients handled in this run -> whether their mail went out
  const out = { sent: 0, failed: 0 };
  const markSent = (id: string) => db.prepare('UPDATE email_outbox SET sent_at = ?1 WHERE id = ?2').bind(at, id).run();

  for (const r of rows) {
    try {
      const batched = r.kind === 'request' && r.recipient_id;
      if (batched) {
        const before = tried.get(r.recipient_id!);
        if (before !== undefined) {
          if (before) await markSent(r.id);
          continue;
        }
        const last = await db.prepare(`SELECT 1 AS hit FROM email_outbox WHERE kind = 'request' AND recipient_id = ?1 AND sent_at > ?2 LIMIT 1`).bind(r.recipient_id, recent).first();
        if (last) continue;
      }
      const msgs = await messagesFor(env, r, now);
      let ok = true;
      for (const m of msgs ?? []) ok = (await sendMail(m, env)).ok && ok;
      if (msgs && msgs.length === 0) console.error('outbox:no-address', r.kind);
      ok &&= msgs === null || msgs.length > 0;
      if (batched) tried.set(r.recipient_id!, ok);
      if (ok) {
        await markSent(r.id);
        if (msgs) out.sent++;
      } else {
        await db.prepare('UPDATE email_outbox SET attempts = attempts + 1 WHERE id = ?').bind(r.id).run();
        console.error('outbox:send-failed', r.kind);
        out.failed++;
      }
    } catch (e) {
      console.error('outbox:row-failed', r.kind, e instanceof Error ? e.name : 'unknown'); // never the message: it may hold an address
      out.failed++;
    }
  }
  return out;
}

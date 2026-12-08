// The daily retention jobs (D-06, DATA-01). Each takes (env, now), uses bound parameters and returns the rows it removed: counts only, never an identifier.
// Every window comes from src/config/finder.ts, the same numbers the privacy text quotes (src/config/legal-text.ts).
import { AUDIT_DAYS, CARD_VIEW_DAYS, HARD_DELETE_DAYS, INACTIVITY_DAYS, NOTIFICATION_DAYS, OUTBOX_SENT_DAYS, POST_TTL_DAYS, RATE_COUNTER_DAYS, TOMBSTONE_DAYS } from '../../config/finder';
import { deleteAccount } from './account';

const DAY = 86_400_000;
const before = (now: Date, days: number) => new Date(now.getTime() - days * DAY);

/** Batched, so one run never holds D1 for long: 500 rows a batch, at most 10 batches (T-02-55). The next night's run finishes any backlog. */
export async function hardDeleteExpired(env: Env, now: Date, limits = { batch: 500, batches: 10 }): Promise<number> {
  const cutoff = before(now, HARD_DELETE_DAYS).toISOString();
  let total = 0;
  for (let i = 0; i < limits.batches; i++) {
    // post_contacts, card_view and the post-side references go with the row by their foreign keys; RETURNING counts posts only (meta.changes would count the cascades).
    const { results } = await env.DB
      .prepare('DELETE FROM posts WHERE id IN (SELECT id FROM posts WHERE expires_at <= ?1 ORDER BY expires_at LIMIT ?2) RETURNING id')
      .bind(cutoff, limits.batch)
      .all();
    total += results.length;
    if (results.length < limits.batch) break;
  }
  return total;
}

export async function purgeTombstones(env: Env, now: Date): Promise<number> {
  const { meta } = await env.DB.prepare('DELETE FROM tombstone WHERE created_at <= ?').bind(before(now, TOMBSTONE_DAYS).toISOString()).run();
  return meta.changes;
}

const INACTIVE_PER_RUN = 100; // two D1 calls each, so a run stays well inside the subrequest limit; the next night continues

/** 12 months unseen (last_seen_day), or never stamped and created that long ago: erased through the same path as a self-serve delete, tombstone included. */
export async function deleteInactive(env: Env, now: Date): Promise<number> {
  const cutoffDay = before(now, INACTIVITY_DAYS).toISOString().slice(0, 10);
  const { results } = await env.DB
    .prepare('SELECT u.id AS id FROM "user" u LEFT JOIN account_state s ON s.user_id = u.id WHERE COALESCE(s.last_seen_day, substr(u.createdAt, 1, 10)) < ?1 ORDER BY u.id LIMIT ?2')
    .bind(cutoffDay, INACTIVE_PER_RUN)
    .all<{ id: string }>();
  let deleted = 0;
  for (const { id } of results) {
    try {
      await deleteAccount(env.DB, id, env.TOMBSTONE_HMAC_KEY, now);
      deleted++;
    } catch (e) {
      console.error('cron:deleteInactive-row-failed', e instanceof Error ? e.name : 'unknown'); // one bad row must not strand the rest
    }
  }
  return deleted;
}

/** Counters, card views, sent mail, notifications past NOTIFICATION_DAYS, sessions and verifications past their expiry, and the sender's contact copy of a pending request nobody can accept any more (older than a post's life, or the recipient has no unexpired post). shortcut: unbounded deletes, add a LIMIT loop if a day's counters ever outgrow one statement. */
export async function purgeEphemera(env: Env, now: Date): Promise<number> {
  const db = env.DB;
  const window = before(now, RATE_COUNTER_DAYS).toISOString().slice(0, 19) + 'Z'; // the counter windows' own format (limits.ts windowStart)
  const day = before(now, CARD_VIEW_DAYS).toISOString().slice(0, 10);
  const sent = before(now, OUTBOX_SENT_DAYS).toISOString();
  const at = now.toISOString();
  const results = await db.batch([
    db.prepare('DELETE FROM rate_counter WHERE window < ?').bind(window),
    db.prepare('DELETE FROM card_view WHERE day < ?').bind(day),
    db.prepare('DELETE FROM email_outbox WHERE sent_at IS NOT NULL AND sent_at <= ?').bind(sent),
    // In-app updates live NOTIFICATION_DAYS; the 29-day match window (02.1-14) keeps "alert once" true after this purge.
    db.prepare('DELETE FROM notification WHERE created_at <= ?').bind(before(now, NOTIFICATION_DAYS).toISOString()),
    db.prepare('DELETE FROM session WHERE expiresAt < ?').bind(at),
    db.prepare('DELETE FROM verification WHERE expiresAt < ?').bind(at),
    db
      .prepare(
        `DELETE FROM connection_contacts WHERE side = 'sender' AND connection_id IN (
           SELECT c.id FROM connections c WHERE c.state = 'pending' AND (c.created_at <= ?1
             OR NOT EXISTS (SELECT 1 FROM posts p WHERE p.user_id = c.recipient_id AND p.expires_at > ?2)))`,
      )
      .bind(before(now, POST_TTL_DAYS).toISOString(), at),
  ]);
  return results.reduce((n, r) => n + r.meta.changes, 0);
}

/**
 * Reports are not kept past the tombstone window: one about a deleted account (reported_user_id already NULL) 30 days after it was filed,
 * a resolved one 30 days after it was resolved. An open report about a live user stays until a moderator resolves it.
 * The window runs from filing, never later than the deletion, so no report outlives the tombstone it supports.
 */
export async function purgeReports(env: Env, now: Date): Promise<number> {
  const { meta } = await env.DB
    .prepare('DELETE FROM reports WHERE (resolved_at IS NOT NULL OR reported_user_id IS NULL) AND COALESCE(resolved_at, created_at) <= ?')
    .bind(before(now, TOMBSTONE_DAYS).toISOString())
    .run();
  return meta.changes;
}

/** Moderation audit rows are not kept past AUDIT_DAYS (the tombstone window: no other window was set, see config/finder.ts). */
export async function purgeAudit(env: Env, now: Date): Promise<number> {
  const { meta } = await env.DB.prepare('DELETE FROM moderation_audit WHERE created_at <= ?').bind(before(now, AUDIT_DAYS).toISOString()).run();
  return meta.changes;
}

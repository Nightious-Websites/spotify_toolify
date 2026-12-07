import { livePostById } from './live';
import { tombstoneHash } from './account';

// Block and report (SAFE-01). A target is a live post the viewer can see, or a connection the viewer belongs to.
export type Target = { postId: string } | { connectionId: string };
export type Resolved = { userId: string; postId: string | null };

// The five reasons a user can pick. `scraping` exists in the table (reports.reason CHECK) but only the system writes it.
export const USER_REASONS = ['impersonation', 'harassment', 'spam', 'under18', 'other'] as const;
export type UserReason = (typeof USER_REASONS)[number];
export const isUserReason = (v: unknown): v is UserReason => USER_REASONS.includes(v as UserReason);
export const DETAILS_MAX = 500;

async function resolveTarget(db: D1Database, viewerId: string, target: Target, now: Date): Promise<Resolved | null> {
  if ('postId' in target) {
    const p = await livePostById(db, viewerId, target.postId, now);
    return p ? { userId: p.userId, postId: p.id } : null;
  }
  const c = await db
    .prepare('SELECT CASE WHEN sender_id = ?1 THEN recipient_id ELSE sender_id END AS other FROM connections WHERE id = ?2 AND (sender_id = ?1 OR recipient_id = ?1)')
    .bind(viewerId, target.connectionId)
    .first<{ other: string }>();
  return c ? { userId: c.other, postId: null } : null;
}

export type ReportResult = { ok: true; id: string } | { ok: false; code: 'invalid' | 'not_found' };

/**
 * Stores a report. `reported_email_hmac` is `tombstoneHash`: HMAC-SHA256 over `tomb:` plus the reported user's normalised address, the value
 * 02-11 writes as that user's tombstone, so a ban holds and the plain address is never kept here. Details are trimmed, empty becomes null.
 */
export async function createReport(
  db: D1Database,
  viewerId: string,
  input: Target & { reason: string; details?: string | null },
  hmacKey: string,
  now: Date,
): Promise<ReportResult> {
  const details = input.details?.trim() || null;
  if (!isUserReason(input.reason) || (details !== null && [...details].length > DETAILS_MAX)) return { ok: false, code: 'invalid' };
  const target = await resolveTarget(db, viewerId, input, now);
  if (!target) return { ok: false, code: 'not_found' };
  const u = await db.prepare('SELECT email FROM "user" WHERE id = ?').bind(target.userId).first<{ email: string }>();
  if (!u) return { ok: false, code: 'not_found' };

  const id = crypto.randomUUID();
  await db
    .prepare('INSERT INTO reports (id, reporter_id, reported_user_id, post_id, reported_email_hmac, reason, details, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)')
    .bind(id, viewerId, target.userId, target.postId, await tombstoneHash(hmacKey, u.email), input.reason, details, now.toISOString())
    .run();
  return { ok: true, id };
}

// RED stub: replaced by the real batch in the GREEN commit.
export async function blockUser(_db: D1Database, _viewerId: string, _target: Target, _now: Date): Promise<{ ok: true } | { ok: false; code: 'not_found' }> {
  return { ok: false, code: 'not_found' };
}

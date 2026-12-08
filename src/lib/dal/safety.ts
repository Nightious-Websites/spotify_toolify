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

/** The target a body names: exactly one of postId or connectionId, as a non-empty string. */
export function targetOf(body: Record<string, unknown>): Target | null {
  const { postId, connectionId } = body;
  if (typeof postId === 'string' && postId && connectionId === undefined) return { postId };
  if (typeof connectionId === 'string' && connectionId && postId === undefined) return { connectionId };
  return null;
}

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
 * Stores a report. `reported_email_hmac` is `tombstoneHash`: HMAC-SHA256 over `tomb:` plus the reported user's canonical address (no +tag), the value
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

/**
 * Blocks the owner of a card (a live post) or the other side of a connection. One batch writes the block and deletes the pair's connection,
 * whose contact snapshots go with it by their foreign key, so nothing of either side survives for the other. Blocks are permanent: no reverse
 * operation exists (recorded default R-15). A repeat by post id is ok; by connection id it is not_found, because the first block removed the connection.
 */
export async function blockUser(db: D1Database, viewerId: string, target: Target, now: Date): Promise<{ ok: true } | { ok: false; code: 'not_found' }> {
  const t = await resolveTarget(db, viewerId, target, now);
  if (!t) {
    // A blocked owner's post is no longer visible to the blocker, so a repeat finds it only through the existing block.
    const done = 'postId' in target && (await db.prepare('SELECT 1 AS x FROM posts p JOIN blocks b ON b.blocked_id = p.user_id AND b.blocker_id = ?1 WHERE p.id = ?2').bind(viewerId, target.postId).first());
    return done ? { ok: true } : { ok: false, code: 'not_found' };
  }
  const [lo, hi] = viewerId < t.userId ? [viewerId, t.userId] : [t.userId, viewerId];
  await db.batch([
    db.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?1, ?2, ?3)').bind(viewerId, t.userId, now.toISOString()),
    db.prepare('DELETE FROM connections WHERE user_lo = ?1 AND user_hi = ?2').bind(lo, hi),
    // Reactions between the pair go too, in both directions (B-07): a block leaves nothing to show who looked at whom.
    db
      .prepare('DELETE FROM reaction WHERE (user_id = ?1 AND post_id IN (SELECT id FROM posts WHERE user_id = ?2)) OR (user_id = ?2 AND post_id IN (SELECT id FROM posts WHERE user_id = ?1))')
      .bind(viewerId, t.userId),
    // Notifications about each other go too, in both directions (B-11): a block leaves nothing in either update list.
    db.prepare('DELETE FROM notification WHERE (user_id = ?1 AND ref_id = ?2) OR (user_id = ?2 AND ref_id = ?1)').bind(viewerId, t.userId),
  ]);
  return { ok: true };
}

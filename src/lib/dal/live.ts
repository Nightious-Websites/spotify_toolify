import { SEASON } from '../../config/finder';

// The only definition of "live" (D-04, D-06): readers call these, never re-implement them.
// Placeholders are anonymous `?` and binds come back in order; callers append their own binds after `binds`
// (do not mix `?` with `?N` in one statement).
type Live = { sql: string; binds: unknown[] };

const alias = (a: string) => {
  if (!/^[a-z_]+$/.test(a)) throw new Error('invalid alias'); // interpolated into SQL, so code-supplied names only
  return a;
};

const previewClauses = (a: string, now: Date): Live => ({
  sql: `${a}.season = ? AND ${a}.expires_at > ? AND ${a}.published_at <= ? AND ${a}.hidden_at IS NULL
    AND NOT EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = ${a}.user_id AND s.banned_at IS NOT NULL)`,
  binds: [SEASON, now.toISOString(), now.toISOString()],
});

/** Signed-out preview: every exclusion except the viewer and block clauses. */
export function livePreviewWhere(a: string, now: Date): Live {
  return previewClauses(alias(a), now);
}

/** Posts a signed-in viewer may see: live, not theirs, not banned, not blocked in either direction. */
export function liveWhere(a: string, viewerId: string, now: Date): Live {
  a = alias(a);
  const p = previewClauses(a, now);
  return {
    sql: `${p.sql} AND ${a}.user_id <> ?
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ? AND b.blocked_id = ${a}.user_id) OR (b.blocker_id = ${a}.user_id AND b.blocked_id = ?))`,
    binds: [...p.binds, viewerId, viewerId, viewerId],
  };
}

/** A live post's id, owner and handle for request and report endpoints, or null when the viewer may not see it. */
export async function livePostById(db: D1Database, viewerId: string, postId: string, now: Date) {
  const w = liveWhere('p', viewerId, now);
  const r = await db
    .prepare(`SELECT p.id, p.user_id, p.handle FROM posts p WHERE p.id = ? AND ${w.sql}`)
    .bind(postId, ...w.binds)
    .first<{ id: string; user_id: string; handle: string }>();
  return r ? { id: r.id, userId: r.user_id, handle: r.handle } : null;
}

import { REACTION_KINDS, type ReactionKind } from '../../config/finder';
import { livePostById, livePreviewWhere } from './live';

// B-07: one anonymous reaction per person per post. Only counts and the viewer's own kind ever leave this module.
export type ReactionCounts = { counts: Record<ReactionKind, number>; mine: ReactionKind | null };

export const noReactions = (): ReactionCounts => ({ counts: Object.fromEntries(REACTION_KINDS.map((k) => [k, 0])) as Record<ReactionKind, number>, mine: null });

const IN_CHUNK = 90; // plus the viewer bind stays under D1's 100

/** Counts per post id (every id present, all-zero when nobody reacted) and the viewer's own kind, in one batch. */
export async function reactionCounts(db: D1Database, viewerId: string, postIds: string[]): Promise<Map<string, ReactionCounts>> {
  const out = new Map(postIds.map((id) => [id, noReactions()]));
  if (!postIds.length) return out;
  const statements: D1PreparedStatement[] = [];
  for (let i = 0; i < postIds.length; i += IN_CHUNK) {
    const ids = postIds.slice(i, i + IN_CHUNK);
    const marks = ids.map(() => '?').join(',');
    statements.push(
      db.prepare(`SELECT post_id, kind, count(*) AS n FROM reaction WHERE post_id IN (${marks}) GROUP BY post_id, kind`).bind(...ids),
      db.prepare(`SELECT post_id, kind FROM reaction WHERE user_id = ? AND post_id IN (${marks})`).bind(viewerId, ...ids),
    );
  }
  const answers = await db.batch<{ post_id: string; kind: ReactionKind; n?: number }>(statements);
  answers.forEach(({ results }, i) => {
    for (const r of results) {
      const c = out.get(r.post_id);
      if (!c) continue;
      if (i % 2 === 0) c.counts[r.kind] = r.n ?? 0;
      else c.mine = r.kind;
    }
  });
  return out;
}

/** Set, switch (kind) or remove (null) the viewer's reaction on a post they can see. Setting needs a live post of their own. */
export async function setReaction(db: D1Database, viewerId: string, postId: string, kind: ReactionKind | null, now: Date): Promise<{ ok: true; reactions: ReactionCounts } | { ok: false; code: 'react_no_post' | 'react_unavailable' }> {
  if (!(await livePostById(db, viewerId, postId, now))) return { ok: false, code: 'react_unavailable' }; // own, hidden, expired, blocked and unknown look the same
  if (kind === null) {
    await db.prepare('DELETE FROM reaction WHERE post_id = ? AND user_id = ?').bind(postId, viewerId).run();
  } else {
    const w = livePreviewWhere('q', now);
    const r = await db
      .prepare(
        `INSERT INTO reaction (post_id, user_id, kind, created_at)
         SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM posts q WHERE q.user_id = ? AND ${w.sql})
         ON CONFLICT(post_id, user_id) DO UPDATE SET kind = excluded.kind, created_at = excluded.created_at`,
      )
      .bind(postId, viewerId, kind, now.toISOString(), viewerId, ...w.binds)
      .run();
    if (r.meta.changes === 0) return { ok: false, code: 'react_no_post' };
  }
  return { ok: true, reactions: (await reactionCounts(db, viewerId, [postId])).get(postId) ?? noReactions() };
}

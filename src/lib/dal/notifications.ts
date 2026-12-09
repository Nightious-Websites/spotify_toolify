import { UPDATES_PAGE_SIZE } from '../../config/finder';
import { decodeCursor, encodeCursor } from '../cursor';
import { pendingCount, visibleTo } from './connections';
import { livePreviewWhere } from './live';

// The in-app update centre (B-11). ref_id is the other person's user id for every kind; it only builds links server-side.
// `handle` is the other person's handle while their post is live, else null ("no longer available"). Nothing about their clues is read.
export type UpdateView = { id: string; kind: 'request' | 'accepted' | 'match'; createdAt: string; read: boolean; handle: string | null; refId: string };

const TAG = 'updates';

/** The viewer's updates newest first, UPDATES_PAGE_SIZE a page with a signed cursor. Rows about a blocked or banned person are left out, silently. `key` is per viewer. */
export async function listUpdates(db: D1Database, viewerId: string, opts: { cursor?: string | null }, now: Date, key: string): Promise<{ updates: UpdateView[]; nextCursor: string | null }> {
  const live = livePreviewWhere('p', now);
  const vis = visibleTo(viewerId, 'n.ref_id');
  const pos = opts.cursor ? await decodeCursor(opts.cursor, key, TAG, now) : null;
  const { results } = await db
    .prepare(
      `SELECT n.id, n.kind, n.created_at, n.read_at, n.ref_id,
         (SELECT p.handle FROM posts p WHERE p.user_id = n.ref_id AND ${live.sql}) AS handle
       FROM notification n WHERE n.user_id = ? AND ${vis.sql}
         ${pos ? 'AND (n.created_at < ? OR (n.created_at = ? AND n.id < ?))' : ''}
       ORDER BY n.created_at DESC, n.id DESC LIMIT ${UPDATES_PAGE_SIZE + 1}`,
    )
    .bind(...live.binds, viewerId, ...vis.binds, ...(pos ? [pos.publishedAt, pos.publishedAt, pos.id] : []))
    .all<{ id: string; kind: UpdateView['kind']; created_at: string; read_at: string | null; ref_id: string; handle: string | null }>();
  const page = results.slice(0, UPDATES_PAGE_SIZE);
  const last = page.at(-1);
  const nextCursor = results.length > UPDATES_PAGE_SIZE && last ? await encodeCursor({ tier: 0, score: 0, publishedAt: last.created_at, id: last.id }, key, TAG, now) : null;
  return { updates: page.map((r) => ({ id: r.id, kind: r.kind, createdAt: r.created_at, read: r.read_at !== null, handle: r.handle, refId: r.ref_id })), nextCursor };
}

/**
 * Unread updates that count: accepted and match rows about a person who is still live, under the list's visibility filter. A request row is not counted
 * here (its action lives in Pending, which counts it), and a row whose person is gone is never counted. This is the Updates segment's badge and the
 * rows that carry the New marker, so the badge equals the markers.
 */
export async function unreadCount(db: D1Database, viewerId: string, now: Date = new Date()): Promise<number> {
  const vis = visibleTo(viewerId, 'n.ref_id');
  const live = livePreviewWhere('p', now);
  const r = await db
    .prepare(
      `SELECT count(*) AS n FROM notification n WHERE n.user_id = ? AND n.read_at IS NULL AND n.kind IN ('accepted', 'match') AND ${vis.sql}
         AND EXISTS (SELECT 1 FROM posts p WHERE p.user_id = n.ref_id AND ${live.sql})`,
    )
    .bind(viewerId, ...vis.binds, ...live.binds)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

/** The Requests chip: pending incoming requests plus the Updates badge, so each request is counted once (in Pending) and the two numbers add up. */
export async function badgeCount(db: D1Database, viewerId: string, now: Date = new Date()): Promise<number> {
  return (await pendingCount(db, viewerId)) + (await unreadCount(db, viewerId, now));
}

/** Marks every unread update of the viewer read (B-11). Only the viewer's own rows, so it needs no other check. */
export async function markAllRead(db: D1Database, viewerId: string, now: Date): Promise<void> {
  await db.prepare('UPDATE notification SET read_at = ? WHERE user_id = ? AND read_at IS NULL').bind(now.toISOString(), viewerId).run();
}

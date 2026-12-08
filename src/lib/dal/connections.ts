import { SEASON } from '../../config/finder';
import { enqueue, requestKey } from '../outbox';
import { livePostById, livePreviewWhere } from './live';
import { getOwnPost } from './posts';

// Connections are keyed by user pair and outlive posts (R-11). Contacts move only through the two snapshots below.
export type Contact = { kind: 'email' | 'instagram' | 'discord' | 'other'; value: string };
const KIND_ORDER = ['email', 'instagram', 'discord', 'other'];

export type RequestResult = { ok: true; id: string } | { ok: false; code: 'no_contact' | 'request_unavailable' | 'request_already' };
export type DecideResult = { ok: true; state: 'accepted' | 'declined' } | { ok: false; code: 'action_failed' };

/**
 * Copies a user's chosen contacts (this season's unexpired, unhidden post) into connection_contacts for one side.
 * The email is the account address, copied only when share_email = 1. The WHERE EXISTS guard makes the copy
 * happen only when the connection is in the state the caller just wrote, so a race loser snapshots nothing.
 */
const snapshot = (db: D1Database, connectionId: string, side: 'sender' | 'recipient', userId: string, now: string, state: string, decidedAt: string) => {
  const mine = 'p.user_id = ?3 AND p.season = ?4 AND p.expires_at > ?5 AND p.hidden_at IS NULL';
  const col = (kind: string) => `SELECT '${kind}' AS kind, c.${kind} AS value FROM posts p JOIN post_contacts c ON c.post_id = p.id WHERE ${mine} AND c.${kind} IS NOT NULL`;
  return db
    .prepare(
      `INSERT OR IGNORE INTO connection_contacts (connection_id, side, kind, value)
       SELECT ?1, ?2, k.kind, k.value FROM (
         SELECT 'email' AS kind, u.email AS value FROM posts p JOIN post_contacts c ON c.post_id = p.id JOIN "user" u ON u.id = p.user_id WHERE ${mine} AND c.share_email = 1
         UNION ALL ${col('instagram')} UNION ALL ${col('discord')} UNION ALL ${col('other')}
       ) k
       WHERE EXISTS (SELECT 1 FROM connections WHERE id = ?1 AND state = ?6 AND COALESCE(decided_at, '') = ?7)`,
    )
    .bind(connectionId, side, userId, SEASON, now, state, decidedAt);
};

/** Viewer asks the owner of a live post to connect. Every refusal about the target is the same code, so none reveals why. */
export async function createRequest(db: D1Database, viewerId: string, postId: string, note: string | null, now: Date): Promise<RequestResult> {
  const own = await getOwnPost(db, viewerId, now);
  const c = own?.contacts;
  if (!own?.live || !(c?.shareEmail || c?.instagram || c?.discord || c?.other)) return { ok: false, code: 'no_contact' };
  const target = await livePostById(db, viewerId, postId, now);
  if (!target) return { ok: false, code: 'request_unavailable' };

  const [lo, hi] = viewerId < target.userId ? [viewerId, target.userId] : [target.userId, viewerId];
  const old = await db.prepare('SELECT state FROM connections WHERE user_lo = ?1 AND user_hi = ?2').bind(lo, hi).first<{ state: string }>();
  if (old) return { ok: false, code: old.state === 'declined' ? 'request_unavailable' : 'request_already' };

  const id = crypto.randomUUID();
  const at = now.toISOString();
  try {
    await db.batch([
      db
        .prepare(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at) VALUES (?1, ?2, ?3, ?4, ?5, 'pending', ?6, ?7)`)
        .bind(id, lo, hi, viewerId, target.userId, note?.trim() || null, at),
      snapshot(db, id, 'sender', viewerId, at, 'pending', ''),
      enqueue(db, { kind: 'request', toRole: 'user', recipientId: target.userId, refId: id, dedupeKey: requestKey(target.userId, now) }, now),
      // In-app update for the recipient (B-11): ref_id is the sender, UNIQUE (user, kind, ref) keeps one row per cause.
      db.prepare(`INSERT OR IGNORE INTO notification (id, user_id, kind, ref_id, created_at) VALUES (?1, ?2, 'request', ?3, ?4)`).bind(crypto.randomUUID(), target.userId, viewerId, at),
    ]);
  } catch (e) {
    // A parallel request for the same pair won UNIQUE (user_lo, user_hi): the batch rolled back.
    if (/UNIQUE/i.test(String(e instanceof Error ? e.message + (e.cause instanceof Error ? e.cause.message : '') : e))) return { ok: false, code: 'request_already' };
    throw e;
  }
  return { ok: true, id };
}

/**
 * Recipient accepts or declines. One conditional UPDATE decides (recipient and still pending), so concurrent calls have
 * exactly one winner. Accept also needs a live post with contacts to share (else the exchange would not be symmetric),
 * a sender who is not banned and a sender copy that still exists (a deleted post or a lapse drops it, WR-06).
 */
export async function decideRequest(db: D1Database, viewerId: string, connectionId: string, action: 'accept' | 'decline', now: Date): Promise<DecideResult> {
  const state = action === 'accept' ? 'accepted' : 'declined';
  const at = now.toISOString();
  const accept = action === 'accept';
  const update = db
    .prepare(
      `UPDATE connections SET state = ?1, decided_at = ?2 WHERE id = ?3 AND recipient_id = ?4 AND state = 'pending'` +
        (accept
          ? ` AND EXISTS (SELECT 1 FROM posts p JOIN post_contacts c ON c.post_id = p.id WHERE p.user_id = ?4 AND p.season = ?5 AND p.expires_at > ?2 AND p.hidden_at IS NULL)
              AND NOT EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = connections.sender_id AND s.banned_at IS NOT NULL)
              AND EXISTS (SELECT 1 FROM connection_contacts k WHERE k.connection_id = connections.id AND k.side = 'sender')`
          : ''),
    )
    .bind(...[state, at, connectionId, viewerId, ...(accept ? [SEASON] : [])]);
  // A decline drops the sender's request-time copy in the same batch, only when this call won the decision (WR-06).
  const dropSender = db
    .prepare(`DELETE FROM connection_contacts WHERE connection_id = ?1 AND EXISTS (SELECT 1 FROM connections WHERE id = ?1 AND state = 'declined' AND decided_at = ?2)`)
    .bind(connectionId, at);
  // The sender's 'accepted' update is guarded like the snapshot, so a lost race writes none; `update` stays first (res[0] below).
  const notify = db
    .prepare(
      `INSERT OR IGNORE INTO notification (id, user_id, kind, ref_id, created_at)
       SELECT ?1, c.sender_id, 'accepted', c.recipient_id, ?2 FROM connections c WHERE c.id = ?3 AND c.state = 'accepted' AND c.decided_at = ?2`,
    )
    .bind(crypto.randomUUID(), at, connectionId);
  const [res] = await db.batch(accept ? [update, snapshot(db, connectionId, 'recipient', viewerId, at, 'accepted', at), notify] : [update, dropSender]);
  return res!.meta.changes === 1 ? { ok: true, state } : { ok: false, code: 'action_failed' };
}

type ContactRow = Contact & { connection_id: string };

// The other side's snapshot of each accepted connection the viewer belongs to (one connection, or all of them for null).
async function contactRows(db: D1Database, viewerId: string, connectionId: string | null): Promise<ContactRow[]> {
  const rows = await db
    .prepare(
      `SELECT cc.connection_id, cc.kind, cc.value FROM connection_contacts cc JOIN connections c ON c.id = cc.connection_id
       WHERE (?2 IS NULL OR c.id = ?2) AND c.state = 'accepted' AND (c.sender_id = ?1 OR c.recipient_id = ?1)
         AND cc.side = CASE WHEN c.sender_id = ?1 THEN 'recipient' ELSE 'sender' END`,
    )
    .bind(viewerId, connectionId)
    .all<ContactRow>();
  return rows.results.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
}

/** The other side's snapshot, only for an accepted connection the viewer belongs to; otherwise nothing. */
export async function contactsFor(db: D1Database, viewerId: string, connectionId: string): Promise<Contact[]> {
  return (await contactRows(db, viewerId, connectionId)).map(({ kind, value }) => ({ kind, value }));
}

// `postId` is the other person's live post (null once it is gone), so the page can draw their evidence card.
export type InboxItem =
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'pending'; createdAt: string; note: string | null; handle: string | null; postId: string | null }
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'accepted'; decidedAt: string; handle: string | null; postId: string | null; contacts: Contact[] }
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'declined' };

// The other person is neither banned nor blocked in either direction. Anonymous placeholders: binds are [viewer, viewer].
export const visibleTo = (viewerId: string, other: string) => ({
  sql: `NOT EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = ${other} AND s.banned_at IS NOT NULL)
    AND NOT EXISTS (SELECT 1 FROM blocks b WHERE (b.blocker_id = ? AND b.blocked_id = ${other}) OR (b.blocker_id = ${other} AND b.blocked_id = ?))`,
  binds: [viewerId, viewerId],
});

/**
 * View models for /finder/requests, newest first. `handle` is the other person's handle while their post is live, else null
 * ("No longer available"). Pending shows the note, accepted the other side's snapshot, declined nothing but the state.
 * shortcut: capped at 200 rows, upgrade to a cursor if anyone gets near it.
 */
export async function getInbox(db: D1Database, viewerId: string, now: Date): Promise<InboxItem[]> {
  const live = livePreviewWhere('p', now);
  const vis = visibleTo(viewerId, 'x.other_id');
  // Anonymous placeholders bind in text order: the handle and post id subqueries, then the derived table, then the visibility filter.
  const rows = await db
    .prepare(
      `SELECT x.id, x.sender_id, x.state, x.note, x.created_at, x.decided_at,
         (SELECT p.handle FROM posts p WHERE p.user_id = x.other_id AND ${live.sql}) AS handle,
         (SELECT p.id FROM posts p WHERE p.user_id = x.other_id AND ${live.sql}) AS post_id
       FROM (SELECT c.*, CASE WHEN c.sender_id = ? THEN c.recipient_id ELSE c.sender_id END AS other_id FROM connections c WHERE c.user_lo = ? OR c.user_hi = ?) x
       WHERE ${vis.sql} ORDER BY x.created_at DESC LIMIT 200`,
    )
    .bind(...live.binds, ...live.binds, viewerId, viewerId, viewerId, ...vis.binds)
    .all<{ id: string; sender_id: string; state: 'pending' | 'accepted' | 'declined'; note: string | null; created_at: string; decided_at: string | null; handle: string | null; post_id: string | null }>();

  const contacts = new Map<string, Contact[]>();
  if (rows.results.some((r) => r.state === 'accepted')) {
    for (const { connection_id, kind, value } of await contactRows(db, viewerId, null)) contacts.set(connection_id, [...(contacts.get(connection_id) ?? []), { kind, value }]);
  }
  return rows.results.map((r): InboxItem => {
    const direction = r.sender_id === viewerId ? 'outgoing' : 'incoming';
    if (r.state === 'declined') return { id: r.id, direction, state: 'declined' };
    if (r.state === 'accepted') return { id: r.id, direction, state: 'accepted', decidedAt: r.decided_at!, handle: r.handle, postId: r.post_id, contacts: contacts.get(r.id) ?? [] };
    return { id: r.id, direction, state: 'pending', createdAt: r.created_at, note: r.note, handle: r.handle, postId: r.post_id };
  });
}

/** Pending incoming requests from senders who are neither blocked nor banned: the badge number. */
export async function pendingCount(db: D1Database, viewerId: string): Promise<number> {
  const vis = visibleTo(viewerId, 'c.sender_id');
  const r = await db
    .prepare(`SELECT count(*) AS n FROM connections c WHERE c.recipient_id = ? AND c.state = 'pending' AND ${vis.sql}`)
    .bind(viewerId, ...vis.binds)
    .first<{ n: number }>();
  return r?.n ?? 0;
}

export type PairState = 'sent' | 'connected' | 'declined' | 'incoming';

/** The viewer's connection state with the owner of each given post (feed cards), keyed by post id. Posts with no connection are absent. */
export async function connectionStates(db: D1Database, viewerId: string, postIds: string[]): Promise<Map<string, PairState>> {
  const out = new Map<string, PairState>();
  if (!postIds.length) return out;
  const rows = await db
    .prepare(
      `SELECT p.id AS post_id, c.state, c.sender_id FROM posts p
       JOIN connections c ON (c.user_lo = ? AND c.user_hi = p.user_id) OR (c.user_hi = ? AND c.user_lo = p.user_id)
       WHERE p.id IN (${postIds.map(() => '?').join(',')})`,
    )
    .bind(viewerId, viewerId, ...postIds)
    .all<{ post_id: string; state: 'pending' | 'accepted' | 'declined'; sender_id: string }>();
  for (const r of rows.results) out.set(r.post_id, r.state === 'accepted' ? 'connected' : r.state === 'declined' ? 'declined' : r.sender_id === viewerId ? 'sent' : 'incoming');
  return out;
}

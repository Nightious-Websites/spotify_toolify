import { SEASON } from '../../config/finder';
import { windowStart } from '../limits';
import { livePostById } from './live';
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
      db
        .prepare(`INSERT OR IGNORE INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at) VALUES (?1, 'request', 'user', ?2, ?3, ?4, ?5)`)
        .bind(crypto.randomUUID(), target.userId, id, `request:${target.userId}:${windowStart(now, 'hour')}`, at),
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
 * exactly one winner. Accept also needs a live post with contacts to share (else the exchange would not be symmetric)
 * and a sender who is not banned.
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
              AND NOT EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = connections.sender_id AND s.banned_at IS NOT NULL)`
          : ''),
    )
    .bind(...[state, at, connectionId, viewerId, ...(accept ? [SEASON] : [])]);
  const [res] = await db.batch(accept ? [update, snapshot(db, connectionId, 'recipient', viewerId, at, 'accepted', at)] : [update]);
  return res!.meta.changes === 1 ? { ok: true, state } : { ok: false, code: 'action_failed' };
}

/** The other side's snapshot, only for an accepted connection the viewer belongs to; otherwise nothing. */
export async function contactsFor(db: D1Database, viewerId: string, connectionId: string): Promise<Contact[]> {
  const rows = await db
    .prepare(
      `SELECT cc.kind, cc.value FROM connection_contacts cc JOIN connections c ON c.id = cc.connection_id
       WHERE c.id = ?2 AND c.state = 'accepted' AND (c.sender_id = ?1 OR c.recipient_id = ?1)
         AND cc.side = CASE WHEN c.sender_id = ?1 THEN 'recipient' ELSE 'sender' END`,
    )
    .bind(viewerId, connectionId)
    .all<Contact>();
  return rows.results.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));
}

export type InboxItem =
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'pending'; createdAt: string; note: string | null; handle: string | null }
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'accepted'; decidedAt: string; handle: string | null; contacts: Contact[] }
  | { id: string; direction: 'incoming' | 'outgoing'; state: 'declined' };

// RED stubs: signatures only, no behaviour yet.
export async function getInbox(_db: D1Database, _viewerId: string, _now: Date): Promise<InboxItem[]> {
  return [];
}
export async function pendingCount(_db: D1Database, _viewerId: string): Promise<number> {
  return 0;
}

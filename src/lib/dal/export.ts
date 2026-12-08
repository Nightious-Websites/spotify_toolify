import { EXPORT_ROWS_MAX } from '../../config/finder';
import { playlistUrl } from '../playlist';

// Self-serve export (B-13). Named columns and named view models only: nothing here selects every column, and nothing carries another
// person's id or email, a reporter's identity, a session, a token, a tombstone, an outbox row, a rate counter, a card view or an audit row.

const SIDE = ['cc', 'geoname_id', 'city_text', 'lat', 'lon', 'age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists_display', 'genre', 'song'] as const;
const cols = (side: 'own' | 'twin') => SIDE.map((c) => `p.${side}_${c} AS ${side}_${c}`).join(', ');
const side = (r: Record<string, unknown>, s: 'own' | 'twin') => Object.fromEntries(SIDE.map((c) => [c, r[`${s}_${c}`] ?? null]));

export type ExportDoc = {
  exportedAt: string;
  account: {
    email: string;
    ageConfirmedAt: string | null;
    createdAt: string;
    locale: string | null;
    matchUpdates: { optedIn: boolean; consentedAt: string | null; consentVersion: string | null; optedOutAt: string | null };
  };
  post: {
    handle: string;
    season: string;
    createdAt: string;
    publishedAt: string;
    expiresAt: string;
    hiddenAt: string | null;
    playlist: string | null;
    own: Record<string, unknown>;
    twin: Record<string, unknown>;
    contacts: { email: boolean; instagram: string | null; discord: string | null; other: string | null } | null;
  } | null;
  connections: { direction: 'sent' | 'received'; state: string; note: string | null; createdAt: string; decidedAt: string | null; counterpartContacts: { kind: string; value: string }[] }[];
  reactions: { postHandle: string | null; kind: string; createdAt: string }[];
  notifications: { kind: string; createdAt: string; readAt: string | null }[];
  blocks: { createdAt: string }[];
  reportsFiled: { reason: string; details: string | null; createdAt: string }[];
  dataRequests: { requestedAt: string; fulfilledAt: string | null }[];
};

type Row = Record<string, any>;

/** One bounded batch (each list capped at EXPORT_ROWS_MAX) mapped into named view models. A user with nothing gets `post: null` and empty arrays. */
export async function buildExport(db: D1Database, viewerId: string, now: Date): Promise<ExportDoc> {
  const at = now.toISOString();
  const lim = EXPORT_ROWS_MAX;
  const [acct, post, conns, contacts, reacts, notes, blocks, reports, reqs] = await db.batch<Row>([
    db
      .prepare(
        `SELECT u.email AS email, u."ageConfirmedAt" AS age_confirmed_at, u."createdAt" AS created_at, s.locale AS locale,
                n.digest_opt_in AS digest_opt_in, n.consented_at AS consented_at, n.consent_version AS consent_version, n.opted_out_at AS opted_out_at
         FROM "user" u LEFT JOIN account_state s ON s.user_id = u.id LEFT JOIN notification_prefs n ON n.user_id = u.id WHERE u.id = ?1`,
      )
      .bind(viewerId),
    db
      .prepare(
        `SELECT p.handle AS handle, p.season AS season, p.created_at AS created_at, p.published_at AS published_at, p.expires_at AS expires_at, p.hidden_at AS hidden_at,
                p.playlist_id AS playlist_id, ${cols('own')}, ${cols('twin')},
                c.share_email AS share_email, c.instagram AS instagram, c.discord AS discord, c.other AS other
         FROM posts p LEFT JOIN post_contacts c ON c.post_id = p.id WHERE p.user_id = ?1 ORDER BY p.created_at DESC LIMIT 1`,
      )
      .bind(viewerId),
    db
      .prepare(
        `SELECT id, CASE WHEN sender_id = ?1 THEN 'sent' ELSE 'received' END AS direction, state, note, created_at, decided_at
         FROM connections WHERE user_lo = ?1 OR user_hi = ?1 ORDER BY created_at, id LIMIT ${lim}`,
      )
      .bind(viewerId),
    // The accepted counterpart's snapshot, minus the email kind: that is their account address, which an export never carries.
    db
      .prepare(
        `SELECT cc.connection_id AS connection_id, cc.kind AS kind, cc.value AS value FROM connection_contacts cc JOIN connections c ON c.id = cc.connection_id
         WHERE c.state = 'accepted' AND (c.sender_id = ?1 OR c.recipient_id = ?1) AND cc.kind <> 'email'
           AND cc.side = CASE WHEN c.sender_id = ?1 THEN 'recipient' ELSE 'sender' END ORDER BY cc.connection_id, cc.kind LIMIT ${lim * 3}`,
      )
      .bind(viewerId),
    db
      .prepare(
        `SELECT CASE WHEN p.expires_at > ?2 AND p.hidden_at IS NULL THEN p.handle END AS handle, r.kind AS kind, r.created_at AS created_at
         FROM reaction r JOIN posts p ON p.id = r.post_id WHERE r.user_id = ?1 ORDER BY r.created_at, r.post_id LIMIT ${lim}`,
      )
      .bind(viewerId, at),
    db.prepare(`SELECT kind, created_at, read_at FROM notification WHERE user_id = ?1 ORDER BY created_at, id LIMIT ${lim}`).bind(viewerId),
    db.prepare(`SELECT created_at FROM blocks WHERE blocker_id = ?1 ORDER BY created_at, blocked_id LIMIT ${lim}`).bind(viewerId),
    db.prepare(`SELECT reason, details, created_at FROM reports WHERE reporter_id = ?1 ORDER BY created_at, id LIMIT ${lim}`).bind(viewerId),
    db.prepare(`SELECT requested_at, fulfilled_at FROM data_request WHERE user_id = ?1 ORDER BY requested_at, id LIMIT ${lim}`).bind(viewerId),
  ]);

  const a = acct!.results[0] ?? {};
  const p = post!.results[0];
  const byConn = new Map<string, { kind: string; value: string }[]>();
  for (const k of contacts!.results) byConn.set(k.connection_id, [...(byConn.get(k.connection_id) ?? []), { kind: k.kind, value: k.value }]);

  return {
    exportedAt: at,
    account: {
      email: a.email ?? null,
      ageConfirmedAt: a.age_confirmed_at ?? null,
      createdAt: a.created_at ?? null,
      locale: a.locale ?? null,
      matchUpdates: { optedIn: a.digest_opt_in === 1, consentedAt: a.consented_at ?? null, consentVersion: a.consent_version ?? null, optedOutAt: a.opted_out_at ?? null },
    },
    post: p
      ? {
          handle: p.handle,
          season: p.season,
          createdAt: p.created_at,
          publishedAt: p.published_at,
          expiresAt: p.expires_at,
          hiddenAt: p.hidden_at ?? null,
          playlist: p.playlist_id ? playlistUrl(p.playlist_id) : null,
          own: side(p, 'own'),
          twin: side(p, 'twin'),
          contacts: p.share_email === null || p.share_email === undefined ? null : { email: p.share_email === 1, instagram: p.instagram, discord: p.discord, other: p.other },
        }
      : null,
    connections: conns!.results.map((c) => ({
      direction: c.direction,
      state: c.state,
      note: c.note ?? null,
      createdAt: c.created_at,
      decidedAt: c.decided_at ?? null,
      counterpartContacts: byConn.get(c.id) ?? [],
    })),
    reactions: reacts!.results.map((r) => ({ postHandle: r.handle ?? null, kind: r.kind, createdAt: r.created_at })),
    notifications: notes!.results.map((n) => ({ kind: n.kind, createdAt: n.created_at, readAt: n.read_at ?? null })),
    blocks: blocks!.results.map((b) => ({ createdAt: b.created_at })),
    reportsFiled: reports!.results.map((r) => ({ reason: r.reason, details: r.details ?? null, createdAt: r.created_at })),
    dataRequests: reqs!.results.map((d) => ({ requestedAt: d.requested_at, fulfilledAt: d.fulfilled_at ?? null })),
  };
}

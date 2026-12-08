import { ADMIN_PAGE_SIZE, REPORT_SLA_HOURS } from '../../config/finder';
import { decodeCursor, encodeCursor } from '../cursor';
import { enqueue } from '../outbox';

// Moderator review (SAFE-02, D-16). The only place report review SQL is built. View models carry no email, contact or reporter id.
export type Tab = 'open' | 'resolved';
export type Action = 'hide' | 'restore' | 'ban' | 'dismiss';
export const isAction = (v: unknown): v is Action => v === 'hide' || v === 'restore' || v === 'ban' || v === 'dismiss';

export type SideView = {
  cityText: string | null;
  cc: string;
  age: number | null;
  sign: string | null;
  listens: string | null;
  listensOther: string | null;
  joinedMonth: number | null;
  joinedYear: number | null;
  artists: string | null;
  genre: string | null;
  song: string | null;
};
export type ReportView = {
  id: string;
  reason: string;
  createdAt: string;
  details: string | null;
  accountReports: number;
  post: null | { id: string; handle: string; status: 'live' | 'hidden' | 'banned'; own: SideView; twin: SideView };
  resolution: string | null;
  resolvedAt: string | null;
  moderator: string | null; // the part of the address before the @: a name for the Handled line, never an address
};

type Row = Record<string, any>;

// The reported post: the one the report names, else the reported person's post (scraping flags and connection reports name none).
const POST_ID = 'COALESCE(r.post_id, (SELECT id FROM posts WHERE user_id = r.reported_user_id ORDER BY created_at DESC LIMIT 1))';
const SIDE = ['cc', 'age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists_display', 'genre', 'song'];
const side = (r: Row, p: 'own' | 'twin'): SideView => ({
  cityText: r[`${p}_city`], cc: r[`${p}_cc`], age: r[`${p}_age`], sign: r[`${p}_sign`], listens: r[`${p}_listens`], listensOther: r[`${p}_listens_other`],
  joinedMonth: r[`${p}_joined_month`], joinedYear: r[`${p}_joined_year`], artists: r[`${p}_artists_display`], genre: r[`${p}_genre`], song: r[`${p}_song`],
});

const REASONS = ['impersonation', 'harassment', 'spam', 'under18', 'other', 'scraping'];
const BANNED = 'EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = p.user_id AND s.banned_at IS NOT NULL)';
// The state ReportView derives, as a predicate: a report with no post matches none of them.
const STATUS_SQL = {
  banned: `p.id IS NOT NULL AND ${BANNED}`,
  hidden: `p.hidden_at IS NOT NULL AND NOT ${BANNED}`,
  live: `p.id IS NOT NULL AND p.hidden_at IS NULL AND NOT ${BANNED}`,
} as const;
export type ReportStatus = keyof typeof STATUS_SQL;
export type ReportPage = { reports: ReportView[]; nextCursor: string | null };

/**
 * One page of open reports (oldest first) or resolved ones (newest first), keyset paged: a row inserted between two page loads cannot shift
 * the next page. `key` must be per moderator (CURSOR_HMAC_KEY + ':' + viewer id); a cursor from another moderator, other filters or past its
 * TTL fails to decode and the list restarts at page 1. No totals are read. Reason and status outside their fixed lists are ignored.
 * The OR-form predicate is used rather than row values (A14), which is exact on any SQLite.
 */
export async function listReports(db: D1Database, opts: { tab: Tab; reason?: string; status?: string; cursor?: string | null }, now: Date, key: string): Promise<ReportPage> {
  const { tab } = opts;
  const reason = REASONS.includes(opts.reason ?? '') ? opts.reason! : '';
  const status = opts.status && opts.status in STATUS_SQL ? (opts.status as ReportStatus) : '';
  const tag = `admin|${tab}|${reason}|${status}`;
  const at = tab === 'open' ? 'r.created_at' : 'r.resolved_at';
  const pos = opts.cursor ? await decodeCursor(opts.cursor, key, tag, now) : null;
  const where = [`r.resolved_at IS ${tab === 'open' ? '' : 'NOT '}NULL`];
  const binds: unknown[] = [];
  if (reason) {
    where.push('r.reason = ?');
    binds.push(reason);
  }
  if (status) where.push(`(${STATUS_SQL[status]})`);
  if (pos) {
    where.push(tab === 'open' ? `(${at} > ? OR (${at} = ? AND r.id > ?))` : `(${at} < ? OR (${at} = ? AND r.id < ?))`);
    binds.push(pos.publishedAt, pos.publishedAt, pos.id);
  }
  const cols = (['own', 'twin'] as const).flatMap((p) => [...SIDE.map((c) => `p.${p}_${c} AS ${p}_${c}`), `COALESCE(p.${p}_city_text, ${p}c.name) AS ${p}_city`]).join(', ');
  const { results } = await db
    .prepare(
      `SELECT r.id, r.reason, r.created_at, r.details, r.resolution, r.resolved_at, r.moderator_email,
        MAX(1, (SELECT count(*) FROM reports x WHERE (r.reported_user_id IS NOT NULL AND x.reported_user_id = r.reported_user_id)
                                                  OR (r.reported_user_id IS NULL AND x.reported_email_hmac = r.reported_email_hmac))) AS account_reports,
        p.id AS post_id, p.handle, p.hidden_at,
        ${BANNED} AS banned, ${cols}
       FROM reports r
       LEFT JOIN posts p ON p.id = ${POST_ID}
       LEFT JOIN cities ownc ON ownc.geoname_id = p.own_geoname_id
       LEFT JOIN cities twinc ON twinc.geoname_id = p.twin_geoname_id
       WHERE ${where.join(' AND ')}
       ORDER BY ${at} ${tab === 'open' ? 'ASC' : 'DESC'}, r.id ${tab === 'open' ? 'ASC' : 'DESC'}
       LIMIT ${ADMIN_PAGE_SIZE + 1}`,
    )
    .bind(...binds)
    .all<Row>();
  const more = results.length > ADMIN_PAGE_SIZE;
  const rows = results.slice(0, ADMIN_PAGE_SIZE);
  const last = rows.at(-1);
  const nextCursor = more && last ? await encodeCursor({ tier: 0, score: 0, publishedAt: last[tab === 'open' ? 'created_at' : 'resolved_at'], id: last.id }, key, tag, now) : null;
  const reports = rows.map((r): ReportView => ({
    id: r.id,
    reason: r.reason,
    createdAt: r.created_at,
    details: r.details,
    accountReports: r.account_reports,
    post: r.post_id ? { id: r.post_id, handle: r.handle, status: r.banned ? 'banned' : r.hidden_at ? 'hidden' : 'live', own: side(r, 'own'), twin: side(r, 'twin') } : null,
    resolution: r.resolution,
    resolvedAt: r.resolved_at,
    moderator: r.moderator_email ? String(r.moderator_email).split('@')[0]! : null,
  }));
  return { reports, nextCursor };
}

/** The SLA figure: how many reports are open and how old the oldest is. Over target only when strictly older than REPORT_SLA_HOURS. */
export async function oldestOpen(db: D1Database, now: Date): Promise<{ count: number; oldestHours: number | null; over: boolean }> {
  const r = await db.prepare('SELECT min(created_at) AS oldest, count(*) AS n FROM reports WHERE resolved_at IS NULL').first<{ oldest: string | null; n: number }>();
  if (!r?.oldest) return { count: 0, oldestHours: null, over: false };
  const ageMs = now.getTime() - Date.parse(r.oldest);
  return { count: r.n, oldestHours: ageMs / 3_600_000, over: ageMs > REPORT_SLA_HOURS * 3_600_000 };
}

export type ActResult = { ok: true } | { ok: false; code: 'not_found' | 'already_resolved' | 'no_post' | 'invalid' };

const RESOLUTION = { hide: 'hidden', restore: 'restored', ban: 'banned', dismiss: 'dismissed' } as const;

/**
 * One batch applies the effect, resolves the report with the moderator and the time, writes the audit row and queues the reporter's
 * review-complete mail (not for a system `scraping` flag, which has no reporter). A resolved report answers already_resolved, except restore
 * of a post that is still hidden. shortcut: the state is read before the batch, so two moderators acting on one report in the same instant
 * both succeed; the dedupe key keeps it to one mail. Upgrade with a guarded UPDATE if the moderator team grows.
 */
export async function actOnReport(db: D1Database, moderatorEmail: string, reportId: string, action: Action, now: Date): Promise<ActResult> {
  if (!isAction(action)) return { ok: false, code: 'invalid' };
  const r = await db
    .prepare(
      `SELECT r.reporter_id, r.reported_user_id, r.reported_email_hmac, r.reason, r.resolved_at, ${POST_ID} AS post_id, p.hidden_at
       FROM reports r LEFT JOIN posts p ON p.id = ${POST_ID} WHERE r.id = ?`,
    )
    .bind(reportId)
    .first<Row>();
  if (!r) return { ok: false, code: 'not_found' };
  if (r.resolved_at && !(action === 'restore' && r.hidden_at)) return { ok: false, code: 'already_resolved' };
  if ((action === 'hide' || action === 'restore') && !r.post_id) return { ok: false, code: 'no_post' };

  const at = now.toISOString();
  const effect: D1PreparedStatement[] = [];
  if (action === 'hide') {
    effect.push(
      db.prepare('UPDATE posts SET hidden_at = COALESCE(hidden_at, ?1) WHERE id = ?2').bind(at, r.post_id),
      // The marker outlives the post: a delete and recreate in the same season comes back hidden (WR-05).
      db.prepare('INSERT OR IGNORE INTO post_hidden (user_id, season, hidden_at) SELECT user_id, season, ?1 FROM posts WHERE id = ?2').bind(at, r.post_id),
    );
  }
  if (action === 'restore') {
    effect.push(
      db.prepare('DELETE FROM post_hidden WHERE (user_id, season) IN (SELECT user_id, season FROM posts WHERE id = ?)').bind(r.post_id),
      db.prepare('UPDATE posts SET hidden_at = NULL WHERE id = ?').bind(r.post_id),
    );
  }
  if (action === 'ban' && r.reported_user_id) {
    // Banned at once: the state row, no session left to use, and the post out of every feed. A ban keeps its first date.
    effect.push(
      db
        .prepare('INSERT INTO account_state (user_id, banned_at, last_seen_day) VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO UPDATE SET banned_at = COALESCE(banned_at, excluded.banned_at)')
        .bind(r.reported_user_id, at, at.slice(0, 10)),
      db.prepare('DELETE FROM session WHERE userId = ?').bind(r.reported_user_id),
      db.prepare('UPDATE posts SET hidden_at = COALESCE(hidden_at, ?1) WHERE user_id = ?2').bind(at, r.reported_user_id),
    );
  } else if (action === 'ban' && r.reported_email_hmac) {
    // The account is already deleted: the ban holds through its tombstone for the tombstone window.
    effect.push(
      db
        .prepare('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?1, 1, ?2) ON CONFLICT(email_hmac) DO UPDATE SET banned = 1, created_at = excluded.created_at')
        .bind(r.reported_email_hmac, at),
    );
  }
  await db.batch([
    ...effect,
    db
      .prepare('UPDATE reports SET resolution = ?1, resolved_at = ?2, moderator_email = ?3 WHERE id = ?4')
      .bind(RESOLUTION[action], at, moderatorEmail, reportId),
    db
      .prepare('INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(crypto.randomUUID(), reportId, moderatorEmail, action, r.reported_user_id, at),
    ...(r.reporter_id && r.reason !== 'scraping'
      ? [enqueue(db, { kind: 'report_review', toRole: 'user', recipientId: r.reporter_id, refId: reportId, dedupeKey: `review:${reportId}` }, now)]
      : []),
  ]);
  return { ok: true };
}

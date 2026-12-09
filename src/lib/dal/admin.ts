import { ACCOUNT_EVENTS_PAGE_SIZE, ADMIN_PAGE_SIZE, AUDIT_DAYS, AUDIT_PAGE_SIZE, REPORT_SLA_HOURS } from '../../config/finder';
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
  accountId: string | null; // the reported account's internal id for the history link; null once that account is deleted. Never the reporter's.
  post: null | { id: string; handle: string; status: 'live' | 'hidden' | 'banned'; playlistId: string | null; own: SideView; twin: SideView };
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
// Keyset tail shared by the admin lists: queries read size + 1 rows, so an extra row means a next page, and the cursor holds the last returned row.
async function cut(results: Row[], size: number, time: string, key: string, tag: string, now: Date) {
  const rows = results.slice(0, size);
  const last = rows.at(-1);
  const nextCursor = results.length > size && last ? await encodeCursor({ tier: 0, score: 0, publishedAt: last[time], id: last.id }, key, tag, now) : null;
  return { rows, nextCursor };
}
const modName = (email: unknown) => (email ? String(email).split('@')[0]! : null); // a name for the Handled line, never an address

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
        p.id AS post_id, p.handle, p.hidden_at, p.playlist_id, r.reported_user_id,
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
  const { rows, nextCursor } = await cut(results, ADMIN_PAGE_SIZE, tab === 'open' ? 'created_at' : 'resolved_at', key, tag, now);
  const reports = rows.map((r): ReportView => ({
    id: r.id,
    reason: r.reason,
    createdAt: r.created_at,
    details: r.details,
    accountReports: r.account_reports,
    accountId: r.reported_user_id ?? null,
    post: r.post_id ? { id: r.post_id, handle: r.handle, status: r.banned ? 'banned' : r.hidden_at ? 'hidden' : 'live', playlistId: r.playlist_id ?? null, own: side(r, 'own'), twin: side(r, 'twin') } : null,
    resolution: r.resolution,
    resolvedAt: r.resolved_at,
    moderator: modName(r.moderator_email),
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
      // Every reaction by the banned person and on their posts goes with the ban (B-07).
      db.prepare('DELETE FROM reaction WHERE user_id = ?1 OR post_id IN (SELECT id FROM posts WHERE user_id = ?1)').bind(r.reported_user_id),
      // Every notification about the banned person goes too (B-11); their own list is unreachable while banned.
      db.prepare('DELETE FROM notification WHERE ref_id = ?1').bind(r.reported_user_id),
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

export type AccountSummary = { handle: string | null; banned: boolean; post: 'live' | 'hidden' | null; reports: number };

/** The header of an account page: null for an unknown id. The post is the person's latest one; a ban hides it, so a banned account reads hidden. */
export async function accountSummary(db: D1Database, userId: string, _now: Date): Promise<AccountSummary | null> {
  const r = await db
    .prepare(
      `SELECT p.handle, p.hidden_at, EXISTS (SELECT 1 FROM account_state s WHERE s.user_id = u.id AND s.banned_at IS NOT NULL) AS banned,
              (SELECT count(*) FROM reports x WHERE x.reported_user_id = u.id) AS reports
       FROM "user" u LEFT JOIN posts p ON p.id = (SELECT id FROM posts WHERE user_id = u.id ORDER BY created_at DESC LIMIT 1) WHERE u.id = ?`,
    )
    .bind(userId)
    .first<Row>();
  return r ? { handle: r.handle ?? null, banned: !!r.banned, post: r.handle === null ? null : r.hidden_at ? 'hidden' : 'live', reports: r.reports } : null;
}

export type AccountEvent = { id: string; kind: 'report' | 'audit'; label: string; resolution: string | null; moderator: string | null; at: string };

/**
 * Reports about the account and audit rows on it from the last AUDIT_DAYS (the window the purge keeps), newest first, keyset paged. The cursor is
 * bound to the account and the moderator's key. A report shows no reporter, an audit row shows the moderator's name only.
 */
export async function accountEvents(db: D1Database, userId: string, opts: { cursor?: string | null }, now: Date, key: string): Promise<{ events: AccountEvent[]; nextCursor: string | null }> {
  const tag = `account|${userId}`;
  const pos = opts.cursor ? await decodeCursor(opts.cursor, key, tag, now) : null;
  const since = new Date(now.getTime() - AUDIT_DAYS * 86_400_000).toISOString();
  const { results } = await db
    .prepare(
      `SELECT * FROM (
         SELECT id, 'report' AS kind, reason AS label, resolution, NULL AS moderator_email, created_at AS at FROM reports WHERE reported_user_id = ?1
         UNION ALL
         SELECT id, 'audit', action, NULL, moderator_email, created_at FROM moderation_audit WHERE target_user_id = ?1
       ) WHERE at > ?2 ${pos ? 'AND (at < ?3 OR (at = ?3 AND id < ?4))' : ''}
       ORDER BY at DESC, id DESC LIMIT ${ACCOUNT_EVENTS_PAGE_SIZE + 1}`,
    )
    .bind(userId, since, ...(pos ? [pos.publishedAt, pos.id] : []))
    .all<Row>();
  const { rows, nextCursor } = await cut(results, ACCOUNT_EVENTS_PAGE_SIZE, 'at', key, tag, now);
  return { events: rows.map((r) => ({ id: r.id, kind: r.kind, label: r.label, resolution: r.resolution, moderator: modName(r.moderator_email), at: r.at })), nextCursor };
}

export type UndoResult = { ok: true } | { ok: false; code: 'not_found' | 'already' };

const auditRow = (db: D1Database, moderatorEmail: string, action: string, userId: string, at: string, guard: string, ...guardBinds: unknown[]) =>
  db
    .prepare(`INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) SELECT ?1, NULL, ?2, ?3, ?4, ?5 WHERE ${guard}`)
    .bind(crypto.randomUUID(), moderatorEmail, action, userId, at, ...guardBinds);

/**
 * Lifts a ban. The audit row goes first in the batch, guarded by the state the UPDATE then clears, so exactly one of two simultaneous unbans
 * writes it (the batch is one transaction) and no changes() across statements is needed. The post stays hidden: restore is its own action.
 */
export async function unban(db: D1Database, moderatorEmail: string, userId: string, now: Date): Promise<UndoResult> {
  const r = await db.prepare('SELECT s.banned_at FROM "user" u LEFT JOIN account_state s ON s.user_id = u.id WHERE u.id = ?').bind(userId).first<Row>();
  if (!r) return { ok: false, code: 'not_found' };
  if (!r.banned_at) return { ok: false, code: 'already' };
  const banned = 'EXISTS (SELECT 1 FROM account_state WHERE user_id = ?6 AND banned_at IS NOT NULL)';
  const [, cleared] = await db.batch([
    auditRow(db, moderatorEmail, 'unban', userId, now.toISOString(), banned, userId),
    db.prepare('UPDATE account_state SET banned_at = NULL WHERE user_id = ? AND banned_at IS NOT NULL').bind(userId),
  ]);
  return cleared!.meta.changes ? { ok: true } : { ok: false, code: 'already' };
}

/** Unhides the account's latest post with no report behind it, clearing the marker a recreate would inherit. Same audit-first batch as unban. */
export async function restoreWithoutReport(db: D1Database, moderatorEmail: string, userId: string, now: Date): Promise<UndoResult> {
  const p = await db.prepare('SELECT id, hidden_at FROM posts WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').bind(userId).first<Row>();
  if (!p) return { ok: false, code: 'not_found' };
  if (!p.hidden_at) return { ok: false, code: 'already' };
  const hidden = 'EXISTS (SELECT 1 FROM posts WHERE id = ?6 AND hidden_at IS NOT NULL)';
  const [, , cleared] = await db.batch([
    auditRow(db, moderatorEmail, 'restore', userId, now.toISOString(), hidden, p.id),
    db.prepare('DELETE FROM post_hidden WHERE (user_id, season) IN (SELECT user_id, season FROM posts WHERE id = ?)').bind(p.id),
    db.prepare('UPDATE posts SET hidden_at = NULL WHERE id = ? AND hidden_at IS NOT NULL').bind(p.id),
  ]);
  return cleared!.meta.changes ? { ok: true } : { ok: false, code: 'already' };
}

export const AUDIT_ACTIONS = ['hide', 'restore', 'ban', 'unban', 'dismiss'];
export type AuditView = { id: string; action: string; moderator: string | null; reportId: string | null; target: string | null; /** The handle of the account's latest post (a public handle, never an email), so a row says whom it touched. */ handle: string | null; at: string };

/** The audit trail, newest first. `target` is the account's id while it exists and null once deleted (or never known), so a page can link only live ones. */
export async function listAudit(db: D1Database, opts: { action?: string; cursor?: string | null }, now: Date, key: string): Promise<{ rows: AuditView[]; nextCursor: string | null }> {
  const action = AUDIT_ACTIONS.includes(opts.action ?? '') ? opts.action! : '';
  const tag = `audit|${action}`;
  const pos = opts.cursor ? await decodeCursor(opts.cursor, key, tag, now) : null;
  const where = [action && 'a.action = ?', pos && '(a.created_at < ? OR (a.created_at = ? AND a.id < ?))'].filter(Boolean);
  const { results } = await db
    .prepare(
      `SELECT a.id, a.action, a.moderator_email, a.report_id, u.id AS target, a.created_at,
              (SELECT p.handle FROM posts p WHERE p.user_id = u.id ORDER BY p.created_at DESC LIMIT 1) AS handle
       FROM moderation_audit a LEFT JOIN "user" u ON u.id = a.target_user_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY a.created_at DESC, a.id DESC LIMIT ${AUDIT_PAGE_SIZE + 1}`,
    )
    .bind(...(action ? [action] : []), ...(pos ? [pos.publishedAt, pos.publishedAt, pos.id] : []))
    .all<Row>();
  const { rows, nextCursor } = await cut(results, AUDIT_PAGE_SIZE, 'created_at', key, tag, now);
  return { rows: rows.map((r) => ({ id: r.id, action: r.action, moderator: modName(r.moderator_email), reportId: r.report_id, target: r.target, handle: r.handle ?? null, at: r.created_at })), nextCursor };
}

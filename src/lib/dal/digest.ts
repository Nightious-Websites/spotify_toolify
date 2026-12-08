import { ALERT_MIN_CLUES, CITY_RADIUS_KM, DIGEST_GROUP, DIGEST_QUERY_BUDGET, DIGEST_USERS_PER_RUN, MATCH_WINDOW_DAYS, POOL_CAP } from '../../config/finder';
import { legal } from '../../config/site';
import { enqueue } from '../outbox';
import { CLUE_KEYS, scoreCandidate, type Clues, type Scored } from '../score';
import { SCORE_COLS, scoreSide } from './feed';
import { liveWhere, livePreviewWhere } from './live';

// The daily strong-match evaluation (B-08, B-09, B-11). Notification and outbox rows hold ids and counts only: a clue value never leaves the scoring step (D-09).
type Row = Record<string, any>;
const COLS = ['p.user_id', 'p.published_at', ...SCORE_COLS.map((c) => `p.own_${c}`), ...SCORE_COLS.map((c) => `p.twin_${c}`)].join(', ');
const DAY_MS = 86_400_000;
const CALLS_PER_GROUP = 3; // pool batch, notification batch, digest-and-progress batch

const agreeing = (c: Clues) => CLUE_KEYS.filter((k) => c[k] === 'agrees').length;

/** Strong: same city and country both ways (tier 0) and at least ALERT_MIN_CLUES agreeing clues across both directions. */
export const isStrong = (s: Scored) => s.tier === 0 && agreeing(s.forward) + agreeing(s.reverse) >= ALERT_MIN_CLUES;

/** One digest per user per UTC day: the outbox UNIQUE key turns a second enqueue into a no-op. */
export const digestKey = (userId: string, now: Date) => `digest:${userId}:${now.toISOString().slice(0, 10)}`;

/**
 * Evaluates up to `cap` opted-in viewers with a live post, oldest evaluation first, `group` at a time, and returns how many it evaluated.
 * Each strong pair becomes one `match` notification (INSERT OR IGNORE, so a pair is never alerted twice) and a viewer with at least one new
 * match gets one digest row whose ref_id is that count. Stops before a group that could pass `budget` (DIGEST_QUERY_BUDGET) D1 calls.
 * shortcut: a viewer's pool is the newest POOL_CAP posts, upgrade with paging if a country pair ever exceeds it.
 */
export async function evaluateDigests(env: { DB: D1Database }, now: Date, cap = DIGEST_USERS_PER_RUN, group = DIGEST_GROUP, budget = DIGEST_QUERY_BUDGET): Promise<number> {
  const db = env.DB;
  const at = now.toISOString();
  const today = at.slice(0, 10);
  const cutoff = new Date(now.getTime() - MATCH_WINDOW_DAYS * DAY_MS).toISOString();
  const live = livePreviewWhere('p', now);
  const due = (
    await db
      .prepare(
        `SELECT ${COLS} FROM notification_prefs n JOIN posts p ON p.user_id = n.user_id
         WHERE n.digest_opt_in = 1 AND (n.last_eval_day IS NULL OR n.last_eval_day < ?) AND ${live.sql}
         ORDER BY n.last_eval_day, n.user_id LIMIT ?`,
      )
      .bind(today, ...live.binds, cap)
      .all<Row>()
  ).results;

  let calls = 1;
  let evaluated = 0;
  for (let i = 0; i < due.length; i += group) {
    if (calls + CALLS_PER_GROUP > budget) break;
    const viewers = due.slice(i, i + group);
    // Only pairs whose later post is inside the window: an older viewer post only meets newer candidates.
    const pools = await db.batch<Row>(
      viewers.map((v) => {
        const w = liveWhere('p', v.user_id, now);
        const older = v.published_at <= cutoff;
        return db
          .prepare(`SELECT ${COLS} FROM posts p WHERE ${w.sql} AND p.own_cc = ? AND p.twin_cc = ?${older ? ' AND p.published_at > ?' : ''} ORDER BY p.published_at DESC LIMIT ?`)
          .bind(...w.binds, v.twin_cc, v.own_cc, ...(older ? [cutoff] : []), POOL_CAP);
      }),
    );
    calls++;

    const notes: D1PreparedStatement[] = [];
    const owner: number[] = [];
    viewers.forEach((v, vi) => {
      const me = { own: scoreSide(v, 'own'), twin: scoreSide(v, 'twin') };
      for (const r of pools[vi]!.results) {
        if (!isStrong(scoreCandidate(me, { own: scoreSide(r, 'own'), twin: scoreSide(r, 'twin') }, CITY_RADIUS_KM))) continue;
        notes.push(
          db.prepare(`INSERT OR IGNORE INTO notification (id, user_id, kind, ref_id, created_at) VALUES (?, ?, 'match', ?, ?)`).bind(crypto.randomUUID(), v.user_id, r.user_id, at),
        );
        owner.push(vi);
      }
    });
    // Notifications go in their own batch so the digest count is what was really inserted, not what was found.
    const fresh = viewers.map(() => 0);
    if (notes.length) {
      (await db.batch(notes)).forEach((res, k) => (fresh[owner[k]!]! += res.meta.changes));
      calls++;
    }
    await db.batch(
      viewers.flatMap((v, vi) => [
        ...(fresh[vi]! > 0 ? [enqueue(db, { kind: 'digest', toRole: 'user', recipientId: v.user_id, refId: String(fresh[vi]), dedupeKey: digestKey(v.user_id, now) }, now)] : []),
        db.prepare('UPDATE notification_prefs SET last_eval_day = ? WHERE user_id = ?').bind(today, v.user_id),
      ]),
    );
    calls++;
    evaluated += viewers.length;
  }
  return evaluated;
}

/**
 * Records the match-updates choice in one batch (B-10). On: opt-in with the time and the consent version the person saw. Off: the opt-out time,
 * consent fields kept as the record, and every digest not yet sent is cancelled (sent rows stay as history).
 */
export async function setMatchUpdates(db: D1Database, viewerId: string, on: boolean, now: Date): Promise<void> {
  const at = now.toISOString();
  await db.batch(
    on
      ? [
          db
            .prepare(
              `INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) VALUES (?1, 1, ?2, ?3)
               ON CONFLICT(user_id) DO UPDATE SET digest_opt_in = 1, consented_at = ?2, consent_version = ?3, opted_out_at = NULL`,
            )
            .bind(viewerId, at, legal.consentVersion),
        ]
      : [
          db
            .prepare(`INSERT INTO notification_prefs (user_id, digest_opt_in, opted_out_at) VALUES (?1, 0, ?2) ON CONFLICT(user_id) DO UPDATE SET digest_opt_in = 0, opted_out_at = ?2`)
            .bind(viewerId, at),
          db.prepare(`DELETE FROM email_outbox WHERE kind = 'digest' AND recipient_id = ? AND sent_at IS NULL`).bind(viewerId),
        ],
  );
}

/** The viewer's own match-update state for Settings: on, and when they consented (null while off or never set). */
export async function matchPrefs(db: D1Database, viewerId: string): Promise<{ on: boolean; since: string | null }> {
  const r = await db.prepare('SELECT digest_opt_in, consented_at FROM notification_prefs WHERE user_id = ?').bind(viewerId).first<{ digest_opt_in: number; consented_at: string | null }>();
  return r?.digest_opt_in === 1 ? { on: true, since: r.consented_at } : { on: false, since: null };
}

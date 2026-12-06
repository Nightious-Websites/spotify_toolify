import { CARD_VIEWS_PER_DAY, FILTERS_PER_HOUR, REPEAT_QUOTA_DAYS, REPEAT_QUOTA_WINDOW_DAYS } from '../config/finder';
import { count, hit, windowStart } from './limits';

// Scraping brakes (D-10, ABUSE-01): exact D1 counters. Keys carry the internal viewer id, never an email or IP.

/** One filter query per call; `remaining` lets the page warn near the cap. */
export async function admitFilter(db: D1Database, viewerId: string, now: Date): Promise<{ ok: boolean; remaining: number }> {
  const key = `filter:${viewerId}`;
  const window = windowStart(now, 'hour');
  if (!(await hit(db, key, window, FILTERS_PER_HOUR))) return { ok: false, remaining: 0 };
  return { ok: true, remaining: FILTERS_PER_HOUR - (await count(db, key, window)) };
}

/** The ids the viewer may see today. A card seen earlier today always passes; a new one only while fewer than the cap are recorded. */
export async function admitCards(db: D1Database, viewerId: string, postIds: string[], now: Date): Promise<string[]> {
  if (!postIds.length) return [];
  const day = now.toISOString().slice(0, 10);
  // One guarded insert per id, in order, in one batch: D1 serialises writes, so the cap is exact.
  await db.batch(
    postIds.map((id) =>
      db
        .prepare('INSERT OR IGNORE INTO card_view (viewer_id, day, post_id) SELECT ?1, ?2, ?3 WHERE (SELECT count(*) FROM card_view WHERE viewer_id = ?1 AND day = ?2) < ?4')
        .bind(viewerId, day, id, CARD_VIEWS_PER_DAY),
    ),
  );
  // At most CARD_VIEWS_PER_DAY rows, and no IN list: D1 allows 100 bound parameters per statement.
  const { results } = await db.prepare('SELECT post_id FROM card_view WHERE viewer_id = ?1 AND day = ?2').bind(viewerId, day).all<{ post_id: string }>();
  const seen = new Set(results.map((r) => r.post_id));
  return postIds.filter((id) => seen.has(id));
}

/** Marks today as a quota day; the third distinct day within the window files one open system report for moderators. */
export async function flagRepeatOffender(db: D1Database, viewerId: string, now: Date): Promise<void> {
  const key = `quotaday:${viewerId}`;
  if (!(await hit(db, key, windowStart(now, 'day'), 1))) return; // today is already marked
  const from = windowStart(new Date(now.getTime() - (REPEAT_QUOTA_WINDOW_DAYS - 1) * 86_400_000), 'day');
  const row = await db.prepare('SELECT count(*) AS n FROM rate_counter WHERE key = ?1 AND window >= ?2').bind(key, from).first<{ n: number }>();
  if ((row?.n ?? 0) < REPEAT_QUOTA_DAYS) return;
  await db
    .prepare(
      `INSERT INTO reports (id, reported_user_id, reason, created_at)
       SELECT ?1, ?2, 'scraping', ?3 WHERE NOT EXISTS (SELECT 1 FROM reports WHERE reported_user_id = ?2 AND reason = 'scraping' AND resolved_at IS NULL)`,
    )
    .bind(crypto.randomUUID(), viewerId, now.toISOString())
    .run();
}

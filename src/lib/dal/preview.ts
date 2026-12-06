import { livePreviewWhere } from './live';

export type PreviewCard = { handle: string; postedHoursAgo: number };

/** Up to 3 random cards among the 200 newest live posts, for signed-out viewers and viewers without a post. Nothing but a handle and an hour is selected. */
export async function getPreview(db: D1Database, now: Date): Promise<PreviewCard[]> {
  const w = livePreviewWhere('p', now);
  const { results } = await db
    .prepare(`SELECT handle, published_at FROM posts p WHERE ${w.sql} ORDER BY p.published_at DESC LIMIT 200`)
    .bind(...w.binds)
    .all<{ handle: string; published_at: string }>();
  // Partial Fisher-Yates with crypto randomness; the modulo bias over at most 200 items is negligible.
  const pool = [...results];
  const picks: PreviewCard[] = [];
  while (picks.length < 3 && pool.length) {
    const [r] = crypto.getRandomValues(new Uint32Array(1)) as Uint32Array;
    const p = pool.splice(r! % pool.length, 1)[0]!;
    picks.push({ handle: p.handle, postedHoursAgo: Math.max(0, Math.floor((now.getTime() - Date.parse(p.published_at)) / 3_600_000)) });
  }
  return picks;
}

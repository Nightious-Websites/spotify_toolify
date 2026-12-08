export type Viewer = { id: string; email: string; ageConfirmedAt: string | null; locale?: string | null }; // locale: the stored choice, read by loadViewer

type SessionLike = { user: { id: string; email: string; ageConfirmedAt?: string | null } } | null;

export const viewerFromSession = (session: SessionLike): Viewer | null =>
  session ? { id: session.user.id, email: session.user.email, ageConfirmedAt: session.user.ageConfirmedAt ?? null, locale: null } : null;

/**
 * The viewer for a session, or null when signed out or banned (SAFE-01: a banned account behaves as signed out).
 * The ban is read on every request (no cookie cache). last_seen_day is stamped at most once a day via `defer`
 * (waitUntil in the middleware), so the write never delays the response.
 */
export async function loadViewer(db: D1Database, session: SessionLike, today: string, defer: (p: Promise<unknown>) => void): Promise<Viewer | null> {
  const viewer = viewerFromSession(session);
  if (!viewer) return null;
  const s = await db.prepare('SELECT banned_at, last_seen_day, locale FROM account_state WHERE user_id = ?').bind(viewer.id).first<{ banned_at: string | null; last_seen_day: string; locale: string | null }>();
  if (s?.banned_at) return null;
  if (s?.last_seen_day !== today) {
    defer(
      db
        .prepare(
          'INSERT INTO account_state (user_id, last_seen_day) VALUES (?1, ?2) ON CONFLICT(user_id) DO UPDATE SET last_seen_day = excluded.last_seen_day WHERE last_seen_day IS NOT excluded.last_seen_day',
        )
        .bind(viewer.id, today)
        .run(),
    );
  }
  return { ...viewer, locale: s?.locale ?? null };
}

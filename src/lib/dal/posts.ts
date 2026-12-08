import { CLUE_SCHEMA_VERSION, POST_TTL_DAYS, PUBLICATION_DELAY_MIN, SEASON } from '../../config/finder';
import { makeHandle } from '../../config/handles';
import type { Contacts, PostInput, Side } from '../post-input';

// The only place post SQL is built: values are always bound, column names come from this list.
const SIDE_COLUMNS = [
  ['cc', 'cc'], ['geoname_id', 'geonameId'], ['city_text', 'cityText'], ['city_norm', 'cityNorm'], ['lat', 'lat'], ['lon', 'lon'],
  ['age', 'age'], ['sign', 'sign'], ['listens', 'listens'], ['listens_other', 'listensOther'], ['joined_month', 'joinedMonth'],
  ['joined_year', 'joinedYear'], ['artists', 'artists'], ['artists_display', 'artistsDisplay'], ['genre', 'genre'],
  ['genre_norm', 'genreNorm'], ['song', 'song'], ['song_norm', 'songNorm'],
] as const;

// playlist_id rides with the clue columns so create and edit write it in the same statement; an empty field is NULL, which removes it.
const clueColumns = (i: PostInput): [string, unknown][] => [
  ...(['own', 'twin'] as const).flatMap((p) =>
    SIDE_COLUMNS.map(([col, key]): [string, unknown] => [`${p}_${col}`, key === 'artists' ? (i[p].artists && JSON.stringify(i[p].artists)) : i[p][key]]),
  ),
  ['playlist_id', i.playlist],
];

const contactValues = (c: Contacts) => [c.shareEmail ? 1 : 0, c.instagram, c.discord, c.other];
const notExpired = (n: number) => `expires_at > ?${n}`;
const inMs = (now: Date, ms: number) => new Date(now.getTime() + ms).toISOString();

export type OwnerPost = {
  id: string;
  handle: string;
  createdAt: string;
  publishedAt: string;
  expiresAt: string;
  expiresOn: string; // UTC day, YYYY-MM-DD
  live: boolean; // visible to others: published, not expired, not hidden
  expired: boolean;
  publishesInMinutes: number;
  own: Side;
  twin: Side;
  contacts: Contacts;
  playlistId: string | null;
};

type Row = Record<string, any>;

const sideFromRow = (r: Row, p: 'own' | 'twin'): Side => {
  const s = Object.fromEntries(SIDE_COLUMNS.map(([col, key]) => [key, r[`${p}_${col}`]])) as Side;
  return { ...s, artists: r[`${p}_artists`] ? JSON.parse(r[`${p}_artists`]) : null };
};

/** The viewer's own post for this season in the owner view (expired ones included, flagged), or null. */
export async function getOwnPost(db: D1Database, viewerId: string, now: Date): Promise<OwnerPost | null> {
  const r = await db
    .prepare('SELECT p.*, c.share_email, c.instagram, c.discord, c.other FROM posts p LEFT JOIN post_contacts c ON c.post_id = p.id WHERE p.user_id = ?1 AND p.season = ?2')
    .bind(viewerId, SEASON)
    .first<Row>();
  if (!r) return null;
  const at = now.toISOString();
  const expired = r.expires_at <= at;
  return {
    id: r.id,
    handle: r.handle,
    createdAt: r.created_at,
    publishedAt: r.published_at,
    expiresAt: r.expires_at,
    expiresOn: r.expires_at.slice(0, 10),
    live: r.published_at <= at && !expired && r.hidden_at === null,
    expired,
    // A hidden post is never about to publish, so 'pending' cannot be used to get past the gate (IN-05).
    publishesInMinutes: r.hidden_at === null ? Math.max(0, Math.ceil((Date.parse(r.published_at) - now.getTime()) / 60_000)) : 0,
    own: sideFromRow(r, 'own'),
    twin: sideFromRow(r, 'twin'),
    contacts: { shareEmail: r.share_email === 1, instagram: r.instagram, discord: r.discord, other: r.other },
    playlistId: r.playlist_id,
  };
}

export type CreateResult = { ok: true; id: string } | { ok: false; code: 'already_posted' };

/** One post per user and season. A live post blocks; an expired one is deleted in the same batch (renewal). */
export async function createPost(db: D1Database, viewerId: string, input: PostInput, now: Date): Promise<CreateResult> {
  const at = now.toISOString();
  const old = await db.prepare('SELECT expires_at FROM posts WHERE user_id = ?1 AND season = ?2').bind(viewerId, SEASON).first<{ expires_at: string }>();
  if (old && old.expires_at > at) return { ok: false, code: 'already_posted' };

  const id = crypto.randomUUID();
  const cols: [string, unknown][] = [
    ['id', id], ['user_id', viewerId], ['season', SEASON], ['clue_schema_version', CLUE_SCHEMA_VERSION], ['handle', makeHandle()],
    ['created_at', at], ['published_at', inMs(now, PUBLICATION_DELAY_MIN * 60_000)], ['expires_at', inMs(now, POST_TTL_DAYS * 86_400_000)],
    ...clueColumns(input),
  ];
  try {
    await db.batch([
      db.prepare('DELETE FROM posts WHERE user_id = ?1 AND season = ?2 AND expires_at <= ?3').bind(viewerId, SEASON, at),
      db.prepare(`INSERT INTO posts (${cols.map(([c]) => c).join(', ')}) VALUES (${cols.map((_, i) => `?${i + 1}`).join(', ')})`).bind(...cols.map(([, v]) => v)),
      db.prepare('INSERT INTO post_contacts (post_id, share_email, instagram, discord, other) VALUES (?1, ?2, ?3, ?4, ?5)').bind(id, ...contactValues(input.contacts)),
      // A moderator hide survives delete and recreate (WR-05): the new post starts hidden when the user and season carry the marker.
      db.prepare('UPDATE posts SET hidden_at = (SELECT hidden_at FROM post_hidden h WHERE h.user_id = posts.user_id AND h.season = posts.season) WHERE id = ?1').bind(id),
    ]);
  } catch (e) {
    // A parallel create won the race for UNIQUE (user_id, season): the batch rolled back, so this one is a duplicate.
    if (/UNIQUE/i.test(String(e instanceof Error ? e.message + (e.cause instanceof Error ? e.cause.message : '') : e))) return { ok: false, code: 'already_posted' };
    throw e;
  }
  return { ok: true, id };
}

/** Edits a live post's clues and contacts. Stamps and handle are not in the column list, so editing never extends the expiry (R-10). */
export async function updatePost(db: D1Database, viewerId: string, input: PostInput, now: Date): Promise<{ ok: boolean }> {
  const cols = clueColumns(input);
  const at = now.toISOString();
  const [post] = await db.batch([
    db
      .prepare(`UPDATE posts SET ${cols.map(([c], i) => `${c} = ?${i + 1}`).join(', ')} WHERE user_id = ?${cols.length + 1} AND season = ?${cols.length + 2} AND ${notExpired(cols.length + 3)}`)
      .bind(...cols.map(([, v]) => v), viewerId, SEASON, at),
    db
      .prepare(`UPDATE post_contacts SET share_email = ?1, instagram = ?2, discord = ?3, other = ?4 WHERE post_id = (SELECT id FROM posts WHERE user_id = ?5 AND season = ?6 AND ${notExpired(7)})`)
      .bind(...contactValues(input.contacts), viewerId, SEASON, at),
  ]);
  return { ok: post!.meta.changes === 1 };
}

/**
 * Deletes the viewer's live post; its contacts cascade. Connections do not reference posts, so they stay. The viewer's pending requests
 * (sent or received) lose the request-time contact copy in the same batch, so nothing is disclosed from a post that is gone (WR-06).
 */
export async function deletePost(db: D1Database, viewerId: string, now: Date): Promise<boolean> {
  const at = now.toISOString();
  const [, r] = await db.batch([
    db
      .prepare(
        `DELETE FROM connection_contacts WHERE side = 'sender'
           AND connection_id IN (SELECT id FROM connections WHERE state = 'pending' AND (recipient_id = ?1 OR sender_id = ?1))
           AND EXISTS (SELECT 1 FROM posts WHERE user_id = ?1 AND season = ?2 AND ${notExpired(3)})`,
      )
      .bind(viewerId, SEASON, at),
    db.prepare(`DELETE FROM posts WHERE user_id = ?1 AND season = ?2 AND ${notExpired(3)}`).bind(viewerId, SEASON, at),
  ]);
  return r!.meta.changes > 0; // may count cascaded contact rows
}

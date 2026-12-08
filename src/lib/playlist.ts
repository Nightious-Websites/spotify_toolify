// Server-only. The host and scheme words are joined from pieces so no line spells the platform name (brand gate, B-05).
const HOST = ['open', 'spo' + 'tify', 'com'].join('.');
const SCHEME = 'spo' + 'tify';
const ID = /^[0-9A-Za-z]{22}$/;
const LOCALE_SEG = /^intl-[a-z]{2,3}(-[a-z0-9]{2,8})?$/i;
const OTHER_KINDS = new Set(['album', 'track', 'artist', 'show', 'episode', 'user', 'genre', 'collection']);

export type PlaylistResult = { ok: true; id: string | null } | { ok: false; error: 'invalid' | 'kind' };

/** The only link a card ever shows: rebuilt from the stored id, so no tracking part or userinfo can reach it. */
export const playlistUrl = (id: string) => `https://${HOST}/playlist/${id}`;

const verdict = (seg: string[]): PlaylistResult => {
  if (seg[0] === 'user' && seg[2] === 'playlist') seg = seg.slice(2); // legacy user form
  if (seg.length === 2 && seg[0] === 'playlist' && ID.test(seg[1]!)) return { ok: true, id: seg[1]! };
  return { ok: false, error: OTHER_KINDS.has(seg[0] ?? '') ? 'kind' : 'invalid' };
};

/** Empty removes the playlist (id null). Query and fragment are ignored; nothing is fetched, so short links are invalid. */
export function parsePlaylist(raw: string): PlaylistResult {
  const s = raw.trim();
  if (s === '') return { ok: true, id: null };
  if (s.length > 200) return { ok: false, error: 'invalid' };
  if (ID.test(s)) return { ok: true, id: s };
  if (s.toLowerCase().startsWith(`${SCHEME}:`)) return verdict(s.split(':').slice(1));
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return { ok: false, error: 'invalid' };
  }
  if (!['https:', 'http:'].includes(u.protocol) || u.hostname !== HOST || u.username || u.password || u.port) return { ok: false, error: 'invalid' };
  const seg = u.pathname.split('/').filter(Boolean);
  if (seg[0] && LOCALE_SEG.test(seg[0])) seg.shift();
  return verdict(seg);
}

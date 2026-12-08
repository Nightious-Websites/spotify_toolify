import { isCountry } from '../config/countries';
import { lookupCity, normalizeCity } from './cities';
import { parsePlaylist } from './playlist';

// Shared by the API and the editor: these are the UI-SPEC section 5 maxlengths.
export const FIELD_MAX = { city: 80, artists: 120, genre: 80, song: 80, listensOther: 40, instagram: 40, discord: 40, other: 80 } as const;
export const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
export const LISTENS = ['late_night', 'early_morning', 'daytime', 'evening', 'other'];

export type Side = {
  cc: string;
  geonameId: number | null;
  cityText: string | null;
  cityNorm: string;
  lat: number | null;
  lon: number | null;
  age: number | null;
  sign: string | null;
  listens: string | null;
  listensOther: string | null;
  joinedMonth: number | null;
  joinedYear: number | null;
  artists: string[] | null; // up to three normalised names
  artistsDisplay: string | null;
  genre: string | null;
  genreNorm: string | null;
  song: string | null;
  songNorm: string | null;
};
export type Contacts = { shareEmail: boolean; instagram: string | null; discord: string | null; other: string | null };
export type PostInput = { own: Side; twin: Side; contacts: Contacts; playlist: string | null }; // playlist: the 22-character id, never the pasted link
export type ParseResult = { ok: true; value: PostInput } | { ok: false; errors: Record<string, string> };

type Body = Record<string, unknown>;
type Errors = Record<string, string>;

// Optional text: trimmed, empty becomes null (never ''), over-long and non-string values are named errors.
function text(b: Body, key: string, max: number, errs: Errors): string | null {
  const v = b[key];
  if (v == null) return null;
  if (typeof v !== 'string') return (errs[key] = 'invalid'), null;
  const t = v.trim();
  if (t.length > max) return (errs[key] = 'tooLong'), null;
  return t || null;
}

// Whole number from a JSON number or a digit string; null when absent, NaN when present and not a whole number.
function int(b: Body, key: string): number | null {
  const v = typeof b[key] === 'string' ? (b[key] as string).trim() : b[key];
  if (v == null || v === '') return null;
  const n = typeof v === 'string' && /^\d{1,4}$/.test(v) ? Number(v) : v;
  return Number.isInteger(n) ? (n as number) : NaN;
}

async function parseSide(p: 'own' | 'twin', b: Body, db: D1Database, now: Date, errs: Errors): Promise<Side> {
  const k = (n: string) => `${p}_${n}`;
  const rawCc = b[k('cc')];
  const cc = typeof rawCc === 'string' ? rawCc.trim().toUpperCase() : '';
  if (!isCountry(cc)) errs[k('cc')] = 'countryRequired';

  // A geoname id wins and must exist in this side's country; otherwise the typed text is kept as free text.
  const id = int(b, k('geoname_id'));
  let geonameId: number | null = null;
  let cityText: string | null = null;
  let lat: number | null = null;
  let lon: number | null = null;
  if (id !== null) {
    const c = Number.isNaN(id) ? null : await lookupCity(db, id);
    if (c && c.cc === cc) ({ geonameId, lat, lon, name: cityText } = c);
    else errs[k('city')] = 'cityRequired';
  } else {
    cityText = text(b, k('city'), FIELD_MAX.city, errs);
    if (!errs[k('city')] && !(cityText && normalizeCity(cityText))) errs[k('city')] = 'cityRequired';
  }

  const age = int(b, k('age'));
  const [lo, hi] = p === 'own' ? [18, 99] : [13, 99];
  if (age !== null && !(age >= lo && age <= hi)) errs[k('age')] = 'ageRange';

  const sign = text(b, k('sign'), 20, errs)?.toLowerCase() ?? null;
  if (sign && !SIGNS.includes(sign)) errs[k('sign')] = 'invalid';
  const listens = text(b, k('listens'), 20, errs)?.toLowerCase() ?? null;
  if (listens && !LISTENS.includes(listens)) errs[k('listens')] = 'invalid';
  // The extra input is hidden by CSS only, so stale text under another choice is dropped, not an error.
  const other = text(b, k('listens_other'), FIELD_MAX.listensOther, errs);
  if (listens === 'other' && !other && !errs[k('listens_other')]) errs[k('listens_other')] = 'listensOther';

  const month = int(b, k('joined_month'));
  const year = int(b, k('joined_year'));
  if ((month === null) !== (year === null) || (month !== null && !(month >= 1 && month <= 12 && year! >= 2008 && year! <= now.getUTCFullYear()))) {
    errs[k('joined')] = 'joinedPair';
  }

  const seen = new Map<string, string>();
  for (const a of (text(b, k('artists'), FIELD_MAX.artists, errs) ?? '').split(',')) {
    const norm = normalizeCity(a);
    if (norm && !seen.has(norm)) seen.set(norm, a.trim());
  }
  if (seen.size > 3) errs[k('artists')] = 'tooLong';

  const genre = text(b, k('genre'), FIELD_MAX.genre, errs);
  const song = text(b, k('song'), FIELD_MAX.song, errs);
  const genreNorm = genre ? normalizeCity(genre) : '';
  const songNorm = song ? normalizeCity(song) : '';

  return {
    cc,
    geonameId,
    cityText,
    cityNorm: cityText ? normalizeCity(cityText) : '',
    lat,
    lon,
    age: age !== null && !Number.isNaN(age) ? age : null,
    sign: sign && SIGNS.includes(sign) ? sign : null,
    listens: listens && LISTENS.includes(listens) ? listens : null,
    listensOther: listens === 'other' ? other : null,
    joinedMonth: month !== null && !errs[k('joined')] ? month : null,
    joinedYear: year !== null && !errs[k('joined')] ? year : null,
    artists: seen.size ? [...seen.keys()] : null,
    artistsDisplay: seen.size ? [...seen.values()].join(', ') : null,
    genre: genreNorm ? genre : null,
    genreNorm: genreNorm || null,
    song: songNorm ? song : null,
    songNorm: songNorm || null,
  };
}

/** Validates one post body (flat keys `own_*`, `twin_*`, `share_email`, `instagram`, `discord`, `other`, `playlist`). Error codes equal the UI-SPEC error keys. */
export async function parsePostInput(body: Body, db: D1Database, now = new Date()): Promise<ParseResult> {
  const errs: Errors = {};
  const [own, twin] = await Promise.all([parseSide('own', body, db, now, errs), parseSide('twin', body, db, now, errs)]);

  const insta = text(body, 'instagram', FIELD_MAX.instagram, errs)?.replace(/^@/, '') ?? null;
  if (insta && !/^[A-Za-z0-9._]{1,30}$/.test(insta)) errs.instagram = 'invalid';
  const discord = text(body, 'discord', FIELD_MAX.discord, errs)?.toLowerCase() ?? null;
  if (discord && !/^[a-z0-9._]{2,32}$/.test(discord)) errs.discord = 'invalid';
  const other = text(body, 'other', FIELD_MAX.other, errs);
  // Validated on every save and never trusted from storage; only the bare id is kept (B-05).
  const rawPlaylist = body.playlist;
  let playlist: string | null = null;
  if (rawPlaylist != null && typeof rawPlaylist !== 'string') errs.playlist = 'playlistInvalid';
  else {
    const pl = parsePlaylist(rawPlaylist ?? '');
    if (pl.ok) playlist = pl.id;
    else errs.playlist = pl.error === 'kind' ? 'playlistKind' : 'playlistInvalid';
  }
  const shareEmail = body.share_email === true;
  if (!shareEmail && !insta && !discord && !other && !errs.instagram && !errs.discord && !errs.other) errs.contact = 'contactNone';

  if (Object.keys(errs).length) return { ok: false, errors: errs };
  return { ok: true, value: { own, twin, contacts: { shareEmail, instagram: insta, discord, other }, playlist } };
}

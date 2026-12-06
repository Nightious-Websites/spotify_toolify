-- Finder data model (D-04, D-05, D-06). Stamps are ISO-8601 UTC text written by the server (toISOString).
-- Foreign keys to "user" cascade unless a column says otherwise. No FK to cities: the city table is seeded outside
-- migrations, so a post keeps its own city text, normalised key and coordinates. Applies after 0005 on a database
-- that already has it, and in name order on a fresh one; nothing here depends on 0005.

CREATE TABLE posts (
  id                  TEXT PRIMARY KEY,
  user_id             TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  season              TEXT NOT NULL,
  clue_schema_version INTEGER NOT NULL,
  handle              TEXT NOT NULL,
  created_at          TEXT NOT NULL,
  published_at        TEXT NOT NULL,  -- created_at + 10 minutes; readers filter on it (D-06)
  expires_at          TEXT NOT NULL,  -- created_at + 60 days; editing never moves it
  hidden_at           TEXT,

  own_cc              TEXT NOT NULL CHECK (length(own_cc) = 2),
  own_geoname_id      INTEGER,
  own_city_text       TEXT,
  own_city_norm       TEXT NOT NULL,
  own_lat             REAL,
  own_lon             REAL,
  own_age             INTEGER CHECK (own_age BETWEEN 18 AND 99),
  own_sign            TEXT CHECK (own_sign IN ('aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces')),
  own_listens         TEXT CHECK (own_listens IN ('late_night', 'early_morning', 'daytime', 'evening', 'other')),
  own_listens_other   TEXT,
  own_joined_month    INTEGER CHECK (own_joined_month BETWEEN 1 AND 12),
  own_joined_year     INTEGER CHECK (own_joined_year BETWEEN 2008 AND 2100),
  own_artists         TEXT CHECK (own_artists IS NULL OR json_valid(own_artists)),  -- JSON array, up to 3 normalised names
  own_artists_display TEXT,
  own_genre           TEXT,
  own_genre_norm      TEXT,
  own_song            TEXT,
  own_song_norm       TEXT,

  twin_cc              TEXT NOT NULL CHECK (length(twin_cc) = 2),
  twin_geoname_id      INTEGER,
  twin_city_text       TEXT,
  twin_city_norm       TEXT NOT NULL,
  twin_lat             REAL,
  twin_lon             REAL,
  twin_age             INTEGER CHECK (twin_age BETWEEN 13 AND 99),
  twin_sign            TEXT CHECK (twin_sign IN ('aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces')),
  twin_listens         TEXT CHECK (twin_listens IN ('late_night', 'early_morning', 'daytime', 'evening', 'other')),
  twin_listens_other   TEXT,
  twin_joined_month    INTEGER CHECK (twin_joined_month BETWEEN 1 AND 12),
  twin_joined_year     INTEGER CHECK (twin_joined_year BETWEEN 2008 AND 2100),
  twin_artists         TEXT CHECK (twin_artists IS NULL OR json_valid(twin_artists)),
  twin_artists_display TEXT,
  twin_genre           TEXT,
  twin_genre_norm      TEXT,
  twin_song            TEXT,
  twin_song_norm       TEXT,

  CHECK (own_geoname_id IS NOT NULL OR own_city_text IS NOT NULL),
  CHECK (twin_geoname_id IS NOT NULL OR twin_city_text IS NOT NULL),
  CHECK ((own_joined_month IS NULL) = (own_joined_year IS NULL)),
  CHECK ((twin_joined_month IS NULL) = (twin_joined_year IS NULL)),
  CHECK (own_listens_other IS NULL OR own_listens = 'other'),
  CHECK (twin_listens_other IS NULL OR twin_listens = 'other'),
  UNIQUE (user_id, season)
) STRICT;

CREATE INDEX posts_live ON posts (season, own_cc, published_at, expires_at);
CREATE INDEX posts_twin ON posts (season, twin_cc);
CREATE INDEX posts_expiry ON posts (expires_at);

CREATE TABLE post_contacts (
  post_id     TEXT PRIMARY KEY REFERENCES posts (id) ON DELETE CASCADE,
  share_email INTEGER NOT NULL CHECK (share_email IN (0, 1)),
  instagram   TEXT,
  discord     TEXT,
  other       TEXT,
  CHECK (share_email = 1 OR instagram IS NOT NULL OR discord IS NOT NULL OR other IS NOT NULL)
) STRICT;

-- One row per pair of people. Posts are not referenced: a connection outlives both posts (R-11).
CREATE TABLE connections (
  id           TEXT PRIMARY KEY,
  user_lo      TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  user_hi      TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  sender_id    TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  recipient_id TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  state        TEXT NOT NULL CHECK (state IN ('pending', 'accepted', 'declined')),
  note         TEXT CHECK (note IS NULL OR length(note) <= 280),
  created_at   TEXT NOT NULL,
  decided_at   TEXT,
  CHECK (user_lo < user_hi),
  CHECK ((sender_id = user_lo AND recipient_id = user_hi) OR (sender_id = user_hi AND recipient_id = user_lo)),
  UNIQUE (user_lo, user_hi)
) STRICT;

CREATE INDEX connections_recipient ON connections (recipient_id, state);

CREATE TABLE connection_contacts (
  connection_id TEXT NOT NULL REFERENCES connections (id) ON DELETE CASCADE,
  side          TEXT NOT NULL CHECK (side IN ('sender', 'recipient')),
  kind          TEXT NOT NULL CHECK (kind IN ('email', 'instagram', 'discord', 'other')),
  value         TEXT NOT NULL,
  PRIMARY KEY (connection_id, side, kind)
) STRICT;

CREATE TABLE blocks (
  blocker_id TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
) STRICT;

CREATE INDEX blocks_blocked ON blocks (blocked_id);

CREATE TABLE reports (
  id                  TEXT PRIMARY KEY,
  reporter_id         TEXT REFERENCES "user" (id) ON DELETE SET NULL,
  reported_user_id    TEXT REFERENCES "user" (id) ON DELETE SET NULL,
  post_id             TEXT REFERENCES posts (id) ON DELETE SET NULL,
  reported_email_hmac TEXT,
  reason              TEXT NOT NULL CHECK (reason IN ('impersonation', 'harassment', 'spam', 'under18', 'other', 'scraping')),
  details             TEXT CHECK (details IS NULL OR length(details) <= 500),
  created_at          TEXT NOT NULL,
  resolved_at         TEXT,
  resolution          TEXT CHECK (resolution IS NULL OR resolution IN ('hidden', 'restored', 'banned', 'dismissed')),
  moderator_email     TEXT
) STRICT;

CREATE INDEX reports_resolved ON reports (resolved_at);

-- The audit trail outlives users and reports, so it has no foreign keys.
CREATE TABLE moderation_audit (
  id              TEXT PRIMARY KEY,
  report_id       TEXT,
  moderator_email TEXT NOT NULL,
  action          TEXT NOT NULL,
  target_user_id  TEXT,
  created_at      TEXT NOT NULL
) STRICT;

CREATE TABLE card_view (
  viewer_id TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  day       TEXT NOT NULL,
  post_id   TEXT NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  PRIMARY KEY (viewer_id, day, post_id)
) STRICT;

CREATE TABLE account_state (
  user_id       TEXT PRIMARY KEY REFERENCES "user" (id) ON DELETE CASCADE,
  banned_at     TEXT,
  last_seen_day TEXT NOT NULL
) STRICT;

-- No user foreign key: it outlives the account.
CREATE TABLE tombstone (
  email_hmac TEXT PRIMARY KEY,
  banned     INTEGER NOT NULL CHECK (banned IN (0, 1)),
  created_at TEXT NOT NULL
) STRICT;

CREATE TABLE email_outbox (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('request', 'report_review', 'data_request', 'moderator_alert')),
  to_role      TEXT NOT NULL CHECK (to_role IN ('user', 'operator', 'moderators')),
  recipient_id TEXT REFERENCES "user" (id) ON DELETE SET NULL,
  ref_id       TEXT,
  dedupe_key   TEXT NOT NULL UNIQUE,
  created_at   TEXT NOT NULL,
  sent_at      TEXT,
  attempts     INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE TABLE data_request (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES "user" (id) ON DELETE SET NULL,
  requested_at TEXT NOT NULL,
  fulfilled_at TEXT
) STRICT;

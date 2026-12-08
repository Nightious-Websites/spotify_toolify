-- Finder slice 1B schema. Playlist link (B-04), locale (B-01), reactions (B-07), notifications (B-11), digest prefs (B-10), digest mail kind (B-09).
-- posts.playlist_id: NULL or exactly 22 alphanumerics; the server parser is the first gate, this is the second.
ALTER TABLE posts ADD COLUMN playlist_id TEXT CHECK (playlist_id IS NULL OR (length(playlist_id) = 22 AND playlist_id NOT GLOB '*[^0-9A-Za-z]*'));

-- No CHECK on locale on purpose: a CHECK listing locales would force a table rebuild per new locale. The app validates against LOCALES.
ALTER TABLE account_state ADD COLUMN locale TEXT;

-- SQLite cannot alter a CHECK, so the outbox is rebuilt to accept 'digest': copy every row, drop, rename. dedupe_key stays UNIQUE.
CREATE TABLE email_outbox_new (
  id           TEXT PRIMARY KEY,
  kind         TEXT NOT NULL CHECK (kind IN ('request', 'report_review', 'data_request', 'moderator_alert', 'digest')),
  to_role      TEXT NOT NULL CHECK (to_role IN ('user', 'operator', 'moderators')),
  recipient_id TEXT REFERENCES "user" (id) ON DELETE SET NULL,
  ref_id       TEXT,
  dedupe_key   TEXT NOT NULL UNIQUE,
  created_at   TEXT NOT NULL,
  sent_at      TEXT,
  attempts     INTEGER NOT NULL DEFAULT 0
) STRICT;
INSERT INTO email_outbox_new SELECT id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at, sent_at, attempts FROM email_outbox;
DROP TABLE email_outbox;
ALTER TABLE email_outbox_new RENAME TO email_outbox;

-- One reaction per user and post; the kind list is REACTION_KINDS in src/config/finder.ts (a test keeps them equal).
CREATE TABLE reaction (
  post_id    TEXT NOT NULL REFERENCES posts (id) ON DELETE CASCADE,
  user_id    TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('headphones', 'heart', 'fire', 'sparkles', 'cheer')),
  created_at TEXT NOT NULL,
  PRIMARY KEY (post_id, user_id)
) STRICT;
CREATE INDEX reaction_user ON reaction (user_id);

-- ref_id is the other user's id for all three kinds; UNIQUE makes each notification fire once.
CREATE TABLE notification (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  kind       TEXT NOT NULL CHECK (kind IN ('request', 'accepted', 'match')),
  ref_id     TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at    TEXT,
  UNIQUE (user_id, kind, ref_id)
) STRICT;
CREATE INDEX notification_user ON notification (user_id, read_at, created_at DESC);

-- Digest opt-in is off until the user consents; the due index serves the daily evaluation scan.
CREATE TABLE notification_prefs (
  user_id         TEXT PRIMARY KEY REFERENCES "user" (id) ON DELETE CASCADE,
  digest_opt_in   INTEGER NOT NULL DEFAULT 0 CHECK (digest_opt_in IN (0, 1)),
  consented_at    TEXT,
  consent_version TEXT,
  opted_out_at    TEXT,
  last_eval_day   TEXT,
  last_digest_at  TEXT
) STRICT;
CREATE INDEX notification_prefs_due ON notification_prefs (digest_opt_in, last_eval_day, user_id);

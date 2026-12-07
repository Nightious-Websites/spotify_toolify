-- A moderator hide has to outlive the post it was applied to (WR-05): without this, the owner deletes the hidden post and writes a fresh one.
-- One row per user and season, written by the moderator "hide" action and removed by "restore"; createPost gives a new post the same hidden_at.
-- Cascades with the user, so account deletion erases it (the ban, not this row, is what survives deletion, through the tombstone).
CREATE TABLE post_hidden (
  user_id   TEXT NOT NULL REFERENCES "user" (id) ON DELETE CASCADE,
  season    TEXT NOT NULL,
  hidden_at TEXT NOT NULL,
  PRIMARY KEY (user_id, season)
) STRICT;

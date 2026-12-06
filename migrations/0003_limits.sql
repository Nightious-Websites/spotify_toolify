-- Exact hour and day counters (D-10, ABUSE-01): one row per (key, window). Keys are keyed digests, never raw emails or IPs.
-- The daily cron purges rows older than eight days (02-11); the repeat-offender check looks back seven days.
CREATE TABLE rate_counter (
  key    TEXT NOT NULL,
  window TEXT NOT NULL,   -- ISO UTC start of the hour or day
  n      INTEGER NOT NULL CHECK (n >= 0),
  PRIMARY KEY (key, window)
) STRICT;

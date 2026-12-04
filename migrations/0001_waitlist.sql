-- Waitlist (D-04): one row per consenting address; the row count is the demand signal.
CREATE TABLE waitlist (
  email           TEXT PRIMARY KEY NOT NULL CHECK (length(email) <= 254 AND email = lower(email)),
  consent_at      TEXT NOT NULL,   -- ISO-8601 UTC, written by the server
  consent_version TEXT NOT NULL    -- legal.consentVersion at signup, written by the server
) STRICT;

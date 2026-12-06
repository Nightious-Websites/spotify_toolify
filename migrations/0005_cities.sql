-- City typeahead data (D-11, FIND-01): GeoNames cities15000, licence CC BY 4.0 (attribution: README "City data").
-- Own columns only; alternate names are never imported. The rows are NOT in this migration (34k rows would be
-- replayed by every test file): generate them with `python3 -I scripts/seed-cities.py --write` and load them with
-- `wrangler d1 execute DB --local --file .wrangler/seed/cities.sql` (remote: owner step, see README).
CREATE TABLE cities (
  geoname_id INTEGER PRIMARY KEY,
  cc         TEXT NOT NULL CHECK (length(cc) = 2),
  name       TEXT NOT NULL,
  name_norm  TEXT NOT NULL,   -- NFKD, combining marks dropped, lower-case, single spaces, 80 code points
  region     TEXT,            -- admin1 name, shown as "City, Region"
  lat        REAL NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lon        REAL NOT NULL CHECK (lon BETWEEN -180 AND 180),
  population INTEGER NOT NULL DEFAULT 0
) STRICT;

CREATE INDEX cities_cc_name ON cities (cc, name_norm);

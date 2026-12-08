#!/usr/bin/env bash
# Restore drill (B-14): migrate and seed a scratch local D1, export it, import the dump into a FRESH state, and prove the two are
# identical. Local only: scratch directories from mktemp, no login, no remote database. A dump imports only into a fresh state.
# wrangler's local D1 refuses `PRAGMA integrity_check` (SQLITE_AUTH), so that runs in scripts/restore-drill-check.py on the files.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."
ROOT=$PWD
START=$SECONDS
SCRATCH=$(mktemp -d)
FRESH=$(mktemp -d)
trap 'rm -rf "$SCRATCH" "$FRESH"' EXIT

fail() { echo "FAIL: $*" >&2; exit 1; }
# Each state dir holds a copy of the config and a symlink to migrations/, so wrangler keeps its state under that dir, not the repo's.
for d in "$SCRATCH" "$FRESH"; do cp wrangler.jsonc "$d/"; ln -s "$ROOT/migrations" "$d/migrations"; done
w() { npx wrangler "$@" --cwd "$DIR"; }

DIR=$SCRATCH
echo "== migrate and seed the scratch state"
w d1 migrations apply DB --local >/dev/null
w d1 execute DB --local --file "$ROOT/test/fixtures/drill-seed.sql" >/dev/null
echo "== export"
w d1 export DB --local --output "$SCRATCH/dump.sql" >/dev/null

DIR=$FRESH
echo "== import into a fresh state"
w d1 execute DB --local --file "$SCRATCH/dump.sql" >/dev/null

# quick_check must answer ok, foreign_key_check must return no rows.
quick=$(w d1 execute DB --local --command "PRAGMA quick_check" --json 2>/dev/null)
python3 -I -c 'import json,sys; r=json.load(sys.stdin)[0]["results"]; sys.exit(0 if r==[{"quick_check":"ok"}] else 1)' <<<"$quick" || fail "quick_check: $quick"
echo "quick_check ok"
fks=$(w d1 execute DB --local --command "PRAGMA foreign_key_check" --json 2>/dev/null)
python3 -I -c 'import json,sys; sys.exit(0 if json.load(sys.stdin)[0]["results"]==[] else 1)' <<<"$fks" || fail "foreign_key_check: $fks"
echo "foreign_key_check empty"

python3 -I scripts/restore-drill-check.py "$SCRATCH" "$FRESH"

# The restored state must carry its own migration history: nothing is left to apply.
again=$(w d1 migrations apply DB --local 2>&1)
grep -q 'No migrations to apply' <<<"$again" || fail "migrations apply on the restored state found work: $again"
echo "migrations apply: nothing to do"

echo "elapsed: $((SECONDS - START))s"
echo "RESTORE DRILL OK ($((SECONDS - START))s)"

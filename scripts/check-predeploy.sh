#!/usr/bin/env bash
# Pre-deploy gate: fails while an unfilled template token ships in the built site. Needs a prior `npx astro build`.
# Not part of the Wave A suite: it fails by design until the owner supplies the legal entity (site.ts CONTROLLER).
#   bash scripts/check-predeploy.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

DIST=${DIST:-dist/client}
[ -d "$DIST" ] || { echo "FAIL: $DIST missing, run npx astro build first" >&2; exit 1; }
if hits=$(grep -rlF '{CONTROLLER}' "$DIST"); then
  echo "FAIL: unfilled {CONTROLLER} in the built output (set the legal entity in src/config/site.ts):" >&2
  echo "$hits" >&2
  exit 1
fi
echo "PREDEPLOY OK"

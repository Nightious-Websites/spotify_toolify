#!/usr/bin/env bash
# Pre-deploy gate: fails while anything not fit to ship is in the built site or the deploy config. Needs a prior `npx astro build`.
# Not part of the Wave A suite: it fails by design until the owner supplies the legal entity, real Turnstile key and counsel sign-off.
#   bash scripts/check-predeploy.sh
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

DIST=${DIST:-dist/client}
[ -d "$DIST" ] || { echo "FAIL: $DIST missing, run npx astro build first" >&2; exit 1; }
fail=0
check() { # $1 label, $2 fixed string, rest: paths. grep exit 1 = clean, 0 = hit, 2 = error (fails too).
  local label=$1 needle=$2; shift 2
  hits=$(grep -rlF -- "$needle" "$@"); rc=$?
  if [ $rc -eq 0 ]; then echo "FAIL: $label:" >&2; echo "$hits" >&2; fail=1
  elif [ $rc -ne 1 ]; then echo "FAIL: grep error ($rc) checking $label" >&2; fail=1; fi
}
check "unfilled {CONTROLLER} (set the legal entity in src/config/site.ts)" '{CONTROLLER}' "$DIST"
check "unfilled {GOVERNING_LAW}" '{GOVERNING_LAW}' "$DIST"
check "draft-for-counsel note still shipped" 'Needs counsel review' "$DIST"
check "Turnstile test site key in deploy config" '1x00000000000000000000AA' wrangler.jsonc "$DIST"
[ $fail -eq 0 ] || exit 1
echo "PREDEPLOY OK"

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
# D-03: mail capacity is a config switch the owner flips. wrangler.jsonc allows comments, so read the var with grep.
var() { grep -oE "\"$1\"[[:space:]]*:[[:space:]]*\"[^\"]*\"" wrangler.jsonc | head -1 | sed -E 's/.*:[[:space:]]*"([^"]*)"$/\1/'; }
for k in MAIL_PRIMARY MAIL_FALLBACK; do
  v=$(var "$k")
  if [ -z "$v" ] || [ "$v" = stub ]; then
    echo "FAIL: MAIL_PRIMARY check: $k is '${v:-missing}' in wrangler.jsonc (set a real sender at launch)" >&2; fail=1
  fi
done
# R-48: the draft switch is dev and test only (smoke and e2e pass it as a --var), and an unreviewed locale must not be offered to visitors.
if grep -qF LOCALES_DRAFT wrangler.jsonc; then echo "FAIL: LOCALES_DRAFT in wrangler.jsonc (drafts are dev and test only)" >&2; fail=1; fi
for f in src/config/locales/*.ts; do
  [ -f "$f" ] && [ "$(basename "$f")" != index.ts ] || continue
  tag=$(basename "$f" .ts)
  if grep -qF 'export const reviewed = false' "$f" && grep -E '^export const ENABLED_LOCALES' src/config/finder.ts | grep -qE "['\"]$tag['\"]"; then
    echo "FAIL: $tag is enabled but $f has reviewed = false (a native-speaker review is an owner stop: flip reviewed or drop the tag from ENABLED_LOCALES)" >&2; fail=1
  fi
done
# Exact origin, not a prefix: `https://toolify.services.evil.test` and `https://toolify.services@evil.test` both start with it.
EXPECTED_ORIGIN=https://toolify.services
[ "$(var BETTER_AUTH_URL)" = "$EXPECTED_ORIGIN" ] || { echo "FAIL: BETTER_AUTH_URL in wrangler.jsonc must be exactly $EXPECTED_ORIGIN (got '$(var BETTER_AUTH_URL)')" >&2; fail=1; }
[ $fail -eq 0 ] || exit 1
echo "PREDEPLOY OK"

#!/usr/bin/env bash
# Glass revamp gate (phases 01.1 and 01.2): checks the BUILT output and the frozen invariants. Read-only: no writes.
# Needs a prior `npx astro build`. Rules (each prints `FAIL: <rule> <detail>`; every failure is collected):
#   1 unprefixed backdrop-filter:blur( literal in built CSS   2 no var( inside any backdrop-filter value
#   3 -webkit- copies >= unprefixed                           4 @supports-not, reduced-transparency, prefers-contrast blocks
#   5 no inline style attribute on the five pages (CSP)       6 no compositing hint / drift keyframes / drift class in src/
#   7 D-10 IDs (incl. fine, exhibit, m-score) and data hooks (incl. data-clue-meter, data-art-family) on the home page
#   8 [data-form-body][hidden] rule intact
#   9 form.ts and _headers equal PHASE_BASE; legal-text.ts equals the reviewed finder draft (LEGAL_SHA256); site.ts is free to change (test/copy-frozen.test.ts pins its frozen keys)
#   10 every V3 vocabulary class (UI-SPEC "Class vocabulary") is defined in the built CSS; scoped selectors count
#   11 no executable inline <script>, no on*= handler, no javascript: URL on the five pages (CSP script-src 'self')
#   12 no brightness() inside any backdrop-filter in the built CSS (glass is an ink tint, never a dimmed backdrop)
# Env: DIST (default dist/client), PHASE_BASE (default 76b54d2, this phase's base).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

DIST=${DIST:-dist/client}
PHASE_BASE=${PHASE_BASE:-76b54d2}
fails=0
fail() { echo "FAIL: $1 $2"; fails=$((fails + 1)); }

css=$(cat "$DIST"/_astro/*.css)

# 1
grep -Eq '(^|[;{])backdrop-filter:blur\(' <<<"$css" || fail 1 "no unprefixed backdrop-filter:blur( declaration in built CSS"
# 2
if hits=$(grep -oE '(-webkit-)?backdrop-filter:[^;{}]*var\(' <<<"$css"); then fail 2 "var() inside backdrop-filter: $(head -n1 <<<"$hits")"; fi
# 3
plain=$(grep -oE '(^|[;{])backdrop-filter:blur' <<<"$css" | wc -l)
webkit=$(grep -oE -- '-webkit-backdrop-filter:blur' <<<"$css" | wc -l)
[ "$webkit" -ge "$plain" ] || fail 3 "-webkit- copies ($webkit) fewer than unprefixed ($plain)"
# 4
grep -Eq '@supports not[^{]*backdrop-filter' <<<"$css" || fail 4 "@supports not block for backdrop-filter missing"
grep -q 'prefers-reduced-transparency' <<<"$css" || fail 4 "prefers-reduced-transparency block missing"
grep -Eq 'prefers-contrast: ?more' <<<"$css" || fail 4 "prefers-contrast:more block missing"
# 5
for p in index.html remove/index.html privacy/index.html terms/index.html 404.html; do
  [ -f "$DIST/$p" ] || { fail 5 "missing built page $DIST/$p"; continue; }
  if grep -q 'style="' "$DIST/$p"; then fail 5 "inline style attribute in $p (CSP style-src 'self')"; fi
done
# 6 (the drift crop NAME used by Field calls must not match: only keyframes, selector, animation use and class token do)
if hits=$(grep -rnE 'will-change|@keyframes field-drift|animation(-name)?:[^;]*field-drift|\.drift\b|class="[^"]*\bdrift\b|[" ]drift"' src); then
  fail 6 "forbidden pattern in src: $(head -n1 <<<"$hits")"
fi
# 7
home="$DIST/index.html"
for id in email consent email-helper consent-note email-error consent-error signup-panel how fine exhibit m-score updates; do
  grep -Eq "[ <]id=\"?$id[\" >]" "$home" || fail 7 "id=$id missing from index.html"
done
for h in data-form data-form-body data-success data-alert data-error-for data-turnstile data-clue-meter data-art-family; do
  grep -Eq "[ ]$h([ =>]|$)" "$home" || fail 7 "$h missing from index.html"
done
# 8
grep -Eq '\[data-form-body\]\[hidden\]\{display:none' <<<"$css" || fail 8 "[data-form-body][hidden] display:none rule missing"
# 10 every V3 vocabulary class is defined in the built CSS. The pattern accepts scoped selectors such as .receipt[data-astro-cid-x]
# (Astro scopes page rules, so a literal ".receipt{" match would miss them).
VOCAB="rail ch ch-hero ch-how ch-fine ch-exhibit ch-next wrap opener strip plate plate-a plate-b plate-c steps step run tile tile-fact tile-tint unit receipt close-unit signup-panel label textlink chip pip sprite"
for c in $VOCAB; do
  grep -Eq "\.$c([^a-zA-Z0-9_-]|\$)" <<<"$css" || fail 10 "class .$c is in the V3 vocabulary but not defined in the built CSS"
  grep -Eq "class=\"[^\"]*\b$c\b" "$home" || echo "note: .$c not used on home" >&2
done
# 9
git diff --quiet "$PHASE_BASE" -- src/scripts/form.ts public/_headers \
  || fail 9 "frozen file differs from $PHASE_BASE"
# legal-text.ts was unfrozen for the finder legal set (02-06, D-15). Any later edit to it must update LEGAL_SHA256 deliberately
# (sha256sum src/config/legal-text.ts); 02-15 re-pins if its fix batch touches legal copy.
LEGAL_SHA256=047bf22f2131425da264340454e6f836c86e1ad1712af082269cf0a32e68b9e9
[ "$(sha256sum src/config/legal-text.ts | cut -d' ' -f1)" = "$LEGAL_SHA256" ] \
  || fail 9 "src/config/legal-text.ts differs from the reviewed finder draft (re-pin LEGAL_SHA256 if the edit is deliberate)"
# 11 (data blocks such as type=application/json are never executed, so they pass)
for p in index.html remove/index.html privacy/index.html terms/index.html 404.html; do
  [ -f "$DIST/$p" ] || continue
  python3 -I - "$DIST/$p" <<'PY' || fail 11 "inline script or handler in $p"
import re, sys
h = open(sys.argv[1], encoding='utf-8').read()
bad = []
for attrs, body in re.findall(r'<script\b([^>]*)>(.*?)</script>', h, re.S | re.I):
    if re.search(r'\bsrc=', attrs): continue
    if re.search(r'type=["\']?application/(ld\+)?json', attrs): continue
    bad.append(attrs.strip() or body[:40])
bad += re.findall(r'\son[a-z]+=["\']', h) + re.findall(r'href=["\']javascript:', h, re.I)
if bad:
    print(bad[:3], file=sys.stderr)
    sys.exit(1)
PY
done
# 12
if grep -Eq 'backdrop-filter:[^;{}]*brightness' <<<"$css"; then fail 12 "brightness() inside backdrop-filter"; fi

if [ "$fails" -ne 0 ]; then
  echo "FAIL: $fails rule hit(s)" >&2
  exit 1
fi
echo "GLASS CSS OK"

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
#   13 every finder vocabulary class (FINDER_VOCAB below) is defined in the built CSS, checked like rule 10
#   14 no backdrop-filter on a dialog, .evidence or an inbox row (built CSS, and no glass-* class on those elements in src)
#   15 no brightness() anywhere in the finder CSS (src/styles/finder.css, finder components, finder and admin pages)
#   16 a dialog sets `display` only under dialog[open] / :modal (a bare `dialog { display }` would override the closed state)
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
# (sha256sum src/config/legal-text.ts); 02-15 re-pinned for its fix batch, and 02.1-21 re-pinned it for the 1B finder legal set (B-15).
LEGAL_SHA256=736a4a862756eec715239a5cab9944d6d9aadf42a9d9f8d4071c88293f52aa37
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

# 13 FINDER_VOCAB: the classes the finder pages and components style (02-14). The plan's expected set was `finder-nav evidence is-mutual redact
# badge concealed filters contacts`; there is no `.contacts` (the contact block is `.theirs`), and `.is-inbox` is a markup hook with no rule, so
# neither is listed. The rest are the real names, plus the shell and dialog classes the gates below rely on.
FINDER_VOCAB="finder-nav finder-status finder-page finder-col finder-head finder-case evidence is-mutual redact badge concealed filters direction linkbtn finder-dialog confirm theirs shares segments rows reports reactions reaction is-pressed updates unread sla admin-nav"
for c in $FINDER_VOCAB; do
  grep -Eq "\.$c([^a-zA-Z0-9_-]|\$)" <<<"$css" || fail 13 "finder class .$c is in FINDER_VOCAB but not defined in the built CSS"
done
# 14, 16: read the built CSS rule by rule (innermost blocks; the selector is the text since the last brace).
python3 -I - "$DIST" <<'PY' || fails=$((fails + 1))
import glob, re, sys
css = "".join(open(f, encoding="utf-8").read() for f in sorted(glob.glob(sys.argv[1] + "/_astro/*.css")))
rules, sel, body, depth, buf = [], "", "", 0, ""
i = 0
stack = []
for ch in css:
    if ch == "{":
        stack.append(buf.strip()); buf = ""
    elif ch == "}":
        if buf.strip(): rules.append((stack[-1], buf.strip()))
        stack.pop(); buf = ""
    elif ch == ";" and not stack:
        buf = ""
    else:
        buf += ch
errs = []
def compounds(selector):
    # Last compound of each top-level selector in the list; commas, spaces and combinators inside (), [] do not split.
    out, depth, cur, lists = [], 0, "", []
    for ch in selector + ",":
        if ch in "([": depth += 1
        elif ch in ")]": depth -= 1
        if depth == 0 and ch == ",": lists.append(cur.strip()); cur = ""
        else: cur += ch
    for part in lists:
        last, depth, cur = "", 0, ""
        for ch in part + " ":
            if ch in "([": depth += 1
            elif ch in ")]": depth -= 1
            if depth == 0 and ch in " >+~":
                if cur: last = cur
                cur = ""
            else: cur += ch
        out.append(last)
    return out
for selector, body in rules:
    if selector.startswith("@"): continue
    has_bf = re.search(r"(^|;)(-webkit-)?backdrop-filter:", ";" + body)
    sets_display = re.search(r"(^|;)display:", ";" + body)
    for c in compounds(selector):
        pseudo_el = "::" in c
        if has_bf and (re.match(r"dialog\b", c) or re.search(r"\.evidence\b|\.is-inbox\b|\.inbox\b|\.rows\b", c)):
            errs.append(f"14 backdrop-filter on {c}")
        if sets_display and re.match(r"dialog\b", c) and not pseudo_el and not re.search(r"\[open\]|:modal|:open", c):
            errs.append(f"16 display set on {c} outside dialog[open]")
import os
for root in ("src/components/finder", "src/pages/finder", "src/pages/admin"):
    for f in glob.glob(root + "/*.astro"):
        for tag in re.findall(r"<[a-z][^>]*>", open(f, encoding="utf-8").read(), re.S):
            if re.search(r"glass-[0-9]", tag) and (tag.startswith("<dialog") or re.search(r"\b(evidence|is-inbox|inbox)\b", tag)):
                errs.append(f"14 glass class on a dialog, evidence or inbox element in {f}: {tag[:60]}")
if errs:
    print("\n".join("FAIL: " + e for e in sorted(set(errs))), file=sys.stderr)
    sys.exit(1)
PY
# 15
if hits=$(grep -rnE 'brightness\(' src/styles/finder.css src/components/finder src/pages/finder src/pages/admin src/layouts/FinderLayout.astro); then
  fail 15 "brightness() in finder CSS: $(head -n1 <<<"$hits")"
fi

if [ "$fails" -ne 0 ]; then
  echo "FAIL: $fails rule hit(s)" >&2
  exit 1
fi
echo "GLASS CSS OK"

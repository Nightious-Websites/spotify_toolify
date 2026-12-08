#!/usr/bin/env bash
# End-to-end smoke: build, run `wrangler dev` locally, drive the real endpoints.
# Local only: Turnstile test keys, local D1, no login, no deploy.
# Later plans append their own sections where marked.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

SITE_KEY=1x00000000000000000000AA
TEST_SECRET=1x0000000000000000000000000000000AA
SERVER_PID=""
LOG=$(mktemp)

fail() { echo "FAIL: $*" >&2; exit 1; }

free_port() {
  python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])'
}

# start_server PORT [extra wrangler dev args...]
start_server() {
  local port=$1; shift
  : > "$LOG"
  setsid npx wrangler dev --port "$port" \
    --var "TURNSTILE_SECRET_KEY:$TEST_SECRET" --var "TURNSTILE_HOSTNAMES:example.com" \
    --var "BETTER_AUTH_URL:http://127.0.0.1:$port" --var "BETTER_AUTH_SECRET:test-only-fake-secret-0123456789abcdefghij" \
    --var "CURSOR_HMAC_KEY:test-only-fake-cursor-key" --var "TOMBSTONE_HMAC_KEY:test-only-fake-tombstone-key" \
    --var "UNSUB_HMAC_KEY:test-only-fake-unsub-key" \
    --var "MAIL_PRIMARY:stub" --var "MAIL_FALLBACK:stub" "$@" \
    >"$LOG" 2>&1 &
  SERVER_PID=$!
  for _ in $(seq 1 60); do
    curl -sf "http://127.0.0.1:$port/" >/dev/null 2>&1 && return 0
    sleep 1
  done
  tail -n 30 "$LOG" >&2
  fail "server did not start on port $port"
}

# Stop by saved PID (process group), never by command-line pattern.
stop_server() {
  if [ -n "$SERVER_PID" ]; then
    kill -- "-$SERVER_PID" 2>/dev/null || kill "$SERVER_PID" 2>/dev/null || true
    wait "$SERVER_PID" 2>/dev/null || true
    SERVER_PID=""
  fi
}
trap 'stop_server; rm -f "$LOG"' EXIT

# post_json URL BODY -> sets STATUS, BODY_OUT, HEADERS_OUT
post_json() {
  local out
  out=$(curl -s -D - -o /tmp/smoke-body.$$ -w '%{http_code}' -X POST -H 'content-type: application/json' \
    --data "$2" "$1" | tr -d '\r')
  STATUS=${out##*$'\n'}
  HEADERS_OUT=${out%$'\n'*}
  BODY_OUT=$(cat /tmp/smoke-body.$$)
  rm -f /tmp/smoke-body.$$
  ALL_HEADERS+="$HEADERS_OUT"$'\n'
  grep -qi '^cache-control:.*no-store' <<<"$HEADERS_OUT" || fail "POST $1 response lacks cache-control no-store"
  grep -qi '^x-content-type-options:[[:space:]]*nosniff' <<<"$HEADERS_OUT" || fail "POST $1 response lacks nosniff"
}
ALL_HEADERS=""

# assert_headers_match "RESPONSE HEADERS" LABEL: every header named in public/_headers is present with the identical value
# (parsed from the file, never re-typed).
assert_headers_match() {
  python3 -I - "$1" "$2" <<'PY' || exit 1
import sys
got = {}
for line in sys.argv[1].splitlines():
    if ":" in line:
        k, v = line.split(":", 1)
        got[k.strip().lower()] = v.strip()
want = {}
for line in open("public/_headers", encoding="utf-8"):
    if line.startswith("  ") and ":" in line:
        k, v = line.strip().split(":", 1)
        want[k.strip().lower()] = v.strip()
if len(want) != 5: sys.exit(f"FAIL: expected 5 headers in public/_headers, parsed {len(want)}")
bad = [k for k, v in want.items() if got.get(k) != v]
if bad: sys.exit(f"FAIL: {sys.argv[2]} headers differ from public/_headers: " + ", ".join(bad))
PY
}

# ---- Section: setup (clean local state, schema, build) ----
rm -rf .wrangler/state
npx wrangler d1 migrations apply DB --local >/dev/null
npx astro build >/dev/null
# HI-01 regression: an author display on the form body must not defeat `hidden` (success state).
grep -Eq '\[data-form-body\]\[hidden\]\{display:none' dist/client/_astro/*.css || fail "built CSS lacks the [data-form-body][hidden] display:none rule"
# LO-05: the deployed config must send /api/* to the Worker before the asset router can answer 404.html.
grep -q '"run_worker_first":\["/api/\*","/finder","/finder/\*","/admin/\*"\]' dist/server/wrangler.json || fail "built wrangler config lacks the four run_worker_first patterns"
grep -q '"\*/5 \* \* \* \*"' dist/server/wrangler.json || fail "built wrangler config lacks the */5 cron"
grep -q '"17 3 \* \* \*"' dist/server/wrangler.json || fail "built wrangler config lacks the 17 3 cron"
grep -q 'scheduled' dist/server/entry.mjs || fail "built entry.mjs has no scheduled handler"
BRAND=$(bash scripts/check-brand.sh) || fail "check-brand.sh: $BRAND"
case "$BRAND" in "BRAND OK"*) ;; *) fail "check-brand.sh did not print BRAND OK: $BRAND" ;; esac
[ "$(bash scripts/check-brand-probe.sh)" = "PROBE OK" ] || fail "brand mutation probe did not print PROBE OK"
[ "$(bash scripts/check-predeploy-probe.sh)" = "PROBE OK" ] || fail "predeploy auth-origin probe did not print PROBE OK"

PORT=$(free_port)
start_server "$PORT"
BASE="http://127.0.0.1:$PORT"

# ---- Section: phase pages, footer, Turnstile, headers (plan 06; before any collection, D-07) ----
PAGES_DIR=$(mktemp -d)
trap 'stop_server; rm -rf "$LOG" "$PAGES_DIR"' EXIT
for pair in home:/ remove:/remove privacy:/privacy terms:/terms notfound:/no-such-page-$RANDOM; do
  name=${pair%%:*}; route=${pair#*:}
  code=$(curl -sS -L -D "$PAGES_DIR/$name.hdr" -o "$PAGES_DIR/$name.html" -w '%{http_code}' "$BASE$route")
  want=200; [ "$name" = notfound ] && want=404
  [ "$code" = "$want" ] || fail "GET $route status $code, expected $want"
done
python3 -I - "$PAGES_DIR" <<'PY' || exit 1
import re, sys
d = sys.argv[1]
FOOT = "Not affiliated with or endorsed by"
DRAFT = "Draft. Needs counsel review before launch."
errs = []
def bad(route, rule): errs.append(f"{route}: {rule}")
for name, route in [("home", "/"), ("remove", "/remove"), ("privacy", "/privacy"), ("terms", "/terms"), ("notfound", "404 page")]:
    html = open(f"{d}/{name}.html", encoding="utf-8").read()
    hdr = open(f"{d}/{name}.hdr", encoding="utf-8").read()
    if len(re.findall(r"<h1[\s>]", html)) != 1: bad(route, "expected exactly one h1")
    m = re.search(r"<footer\b.*?</footer>", html, re.S)
    foot = m.group(0) if m else ""
    i = foot.find(FOOT)
    if i < 0 or i > foot.rfind('href="/privacy"'): bad(route, "footer non-affiliation line missing or after the footer links")
    for h in ("/privacy", "/terms", "/remove"):
        if f'href="{h}"' not in foot: bad(route, f"footer link {h} missing")
    if re.search(r"^set-cookie:", hdr, re.I | re.M): bad(route, "response set a cookie")
    ts = html.count("api.js?render=explicit")
    if ts != (1 if name in ("home", "remove") else 0): bad(route, f"Turnstile script count {ts}")
    names = set(re.findall(r'<input\b[^>]*\bname="([^"]*)"', html))
    want = {"home": {"email", "consent"}, "remove": {"email"}}.get(name)
    if want is not None and names != want: bad(route, f"input names {sorted(names)}, expected {sorted(want)}")
    for m in re.findall(r"<input\b[^>]*>", html):
        if 'type="checkbox"' in m and re.search(r"\bchecked\b", m): bad(route, "checkbox is pre-ticked")
    if name == "notfound" and "The link may be old or mistyped." not in html: bad(route, "404 copy missing")
    if name == "remove" and "noindex" not in html: bad(route, "missing noindex")
    if not re.search(r"^x-frame-options:\s*DENY", hdr, re.I | re.M): bad(route, "missing X-Frame-Options DENY")
    if not re.search(r"^referrer-policy:\s*strict-origin-when-cross-origin", hdr, re.I | re.M): bad(route, "missing Referrer-Policy")
    if not re.search(r"^permissions-policy:.*camera=\(\).*microphone=\(\)", hdr, re.I | re.M): bad(route, "missing Permissions-Policy")
    if name in ("home", "remove"):
        if "frame-ancestors 'none'" not in hdr: bad(route, "CSP lacks frame-ancestors 'none'")
        if not re.search(r"^x-content-type-options:\s*nosniff", hdr, re.I | re.M): bad(route, "missing nosniff")
    if name in ("privacy", "terms"):
        body = html.split("<footer")[0]
        n, h2 = body.count(DRAFT), len(re.findall(r"<h2[\s>]", body))
        if n != h2 or h2 < 6: bad(route, f"draft notes {n} vs h2 {h2} (need equal and >= 6)")
if errs:
    print("\n".join("FAIL: " + e for e in errs), file=sys.stderr)
    sys.exit(1)
PY

# ---- Section: home page (plan 01) ----
PAGE=$(curl -s -w '\n%{http_code}' -D /tmp/smoke-home.$$ "$BASE/")
[ "${PAGE##*$'\n'}" = 200 ] || fail "GET / not 200"
grep -q 'name="email"' <<<"$PAGE" || fail "home page has no email input"
grep -q 'api.js?render=explicit' <<<"$PAGE" || fail "home page has no Turnstile script"
grep -q "$SITE_KEY" <<<"$PAGE" || fail "home page lacks the Turnstile site key"
ALL_HEADERS+=$(tr -d '\r' </tmp/smoke-home.$$)$'\n'; rm -f /tmp/smoke-home.$$

# ---- Section: signup (plan 01) ----
SIGNUP='{"email":" Smoke@Example.COM ","consent":true,"cf-turnstile-response":"XXXX.DUMMY.TOKEN.XXXX"}'
post_json "$BASE/api/waitlist" "$SIGNUP"
[ "$STATUS" = 200 ] || fail "signup status $STATUS"
[ "$BODY_OUT" = '{"ok":true}' ] || fail "signup body: $BODY_OUT"
FIRST="$STATUS $BODY_OUT"
post_json "$BASE/api/waitlist" "$SIGNUP"
[ "$STATUS $BODY_OUT" = "$FIRST" ] || fail "duplicate signup differs: $STATUS $BODY_OUT"

ROWS=$(npx wrangler d1 execute DB --local --json --command "SELECT email, consent_version FROM waitlist")
node -e '
  const r = JSON.parse(process.argv[1])[0].results;
  if (r.length !== 1 || r[0].email !== "smoke@example.com" || !r[0].consent_version) {
    console.error("rows: " + JSON.stringify(r)); process.exit(1);
  }' "$ROWS" || fail "waitlist rows unexpected"

post_json "$BASE/api/waitlist" '{"email":"nope@example.com","consent":true}'
[ "$STATUS" = 403 ] || fail "missing token status $STATUS"
[ "$BODY_OUT" = '{"ok":false,"code":"turnstile_failed"}' ] || fail "missing token body: $BODY_OUT"

grep -qi '^set-cookie:' <<<"$ALL_HEADERS" && fail "a response carried Set-Cookie"

# row_count -> number of waitlist rows in local D1
row_count() {
  npx wrangler d1 execute DB --local --json --command "SELECT count(*) AS c FROM waitlist" |
    node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s)[0].results[0].c))'
}

# ---- Section: consent, malformed body, removal (plan 02) ----
post_json "$BASE/api/waitlist" '{"email":"c@example.com","consent":false,"cf-turnstile-response":"XXXX.DUMMY.TOKEN.XXXX"}'
[ "$STATUS" = 400 ] || fail "consent false status $STATUS"
[ "$BODY_OUT" = '{"ok":false,"code":"consent_required"}' ] || fail "consent false body: $BODY_OUT"

# text/plain must get JSON, never an HTML error page
TP=$(curl -s -D /tmp/smoke-tp.$$ -w '\n%{http_code}' -X POST -H 'content-type: text/plain' --data 'a@b.co' "$BASE/api/waitlist" | tr -d '\r')
[ "${TP##*$'\n'}" = 400 ] || fail "text/plain status ${TP##*$'\n'}"
[ "${TP%$'\n'*}" = '{"ok":false,"code":"email_invalid"}' ] || fail "text/plain body: ${TP%$'\n'*}"
grep -qi '^content-type: application/json' /tmp/smoke-tp.$$ || fail "text/plain answer is not application/json"
rm -f /tmp/smoke-tp.$$

# removal: hit and miss are byte-identical, then the row is gone
REMOVE='{"email":" SMOKE@example.com ","cf-turnstile-response":"XXXX.DUMMY.TOKEN.XXXX"}'
[ "$(row_count)" = 1 ] || fail "expected 1 row before removal"
post_json "$BASE/api/remove" "$REMOVE"
[ "$STATUS" = 200 ] || fail "remove status $STATUS"
[ "$BODY_OUT" = '{"ok":true}' ] || fail "remove body: $BODY_OUT"
HIT="$STATUS $BODY_OUT"
post_json "$BASE/api/remove" "$REMOVE"
[ "$STATUS $BODY_OUT" = "$HIT" ] || fail "removal of a missing address differs: $STATUS $BODY_OUT"
[ "$(row_count)" = 0 ] || fail "row still present after removal"
grep -qi '^set-cookie:' <<<"$ALL_HEADERS" && fail "a removal or consent response carried Set-Cookie"

# ---- Section: always-fail Turnstile secret (plan 02) ----
stop_server
PORT=$(free_port)
start_server "$PORT" --var "TURNSTILE_SECRET_KEY:2x0000000000000000000000000000000AA"
BASE="http://127.0.0.1:$PORT"
post_json "$BASE/api/waitlist" "$SIGNUP"
[ "$STATUS" = 403 ] || fail "always-fail secret status $STATUS"
[ "$BODY_OUT" = '{"ok":false,"code":"turnstile_failed"}' ] || fail "always-fail secret body: $BODY_OUT"
[ "$(row_count)" = 0 ] || fail "row stored despite a rejected token"

# ---- Section: hostname mismatch, then the 11th request is rate limited (plan 02) ----
stop_server
PORT=$(free_port)
start_server "$PORT" --var "TURNSTILE_HOSTNAMES:toolify.services"
BASE="http://127.0.0.1:$PORT"
for i in $(seq 1 11); do
  post_json "$BASE/api/waitlist" "$SIGNUP"
  if [ "$i" = 1 ]; then
    [ "$STATUS" = 403 ] || fail "hostname mismatch status $STATUS"
    [ "$BODY_OUT" = '{"ok":false,"code":"turnstile_failed"}' ] || fail "hostname mismatch body: $BODY_OUT"
  fi
done
[ "$STATUS" = 429 ] || fail "11th request status $STATUS, expected 429"
[ "$BODY_OUT" = '{"ok":false,"code":"rate_limited"}' ] || fail "11th request body: $BODY_OUT"
[ "$(row_count)" = 0 ] || fail "row stored despite a hostname mismatch"

# ---- Section: finder rails (plan 02-16) ----
RAILS_HDR=$(curl -s -D - -o /dev/null -w 'status:%{http_code}\n' "$BASE/finder/settings" | tr -d '\r')
grep -q '^status:302$' <<<"$RAILS_HDR" || fail "GET /finder/settings is not 302: $RAILS_HDR"
grep -Eqi '^location: .*/finder/sign-in\?next=%2Ffinder%2Fsettings$' <<<"$RAILS_HDR" || fail "finder redirect location wrong: $RAILS_HDR"
assert_headers_match "$RAILS_HDR" "finder redirect"
grep -Eqi '^cache-control:.*private' <<<"$RAILS_HDR" && grep -Eqi '^cache-control:.*no-store' <<<"$RAILS_HDR" || fail "finder cache-control is not private, no-store: $RAILS_HDR"
echo "FINDER RAILS OK"

# ---- Section: finder tracer (plan 02-01) ----
# A fresh server: the earlier sections left one with a rejecting hostname list and a used rate limit.
stop_server
PORT=$(free_port)
start_server "$PORT"
BASE="http://127.0.0.1:$PORT"
SESSION=$(node scripts/lib/finder-session.cjs --base "$BASE" --log "$LOG" --email tracer@example.com) || fail "finder-session sign-in failed: $SESSION"
COOKIE=${SESSION#cookie=}
[ "$COOKIE" != "$SESSION" ] && [ -n "$COOKIE" ] || fail "finder-session printed no cookie: $SESSION"
SETTINGS=$(curl -s -D /tmp/smoke-settings.$$ -w '\n%{http_code}' -H "cookie: $COOKIE" "$BASE/finder/settings")
[ "${SETTINGS##*$'\n'}" = 200 ] || fail "signed-in GET /finder/settings status ${SETTINGS##*$'\n'}"
grep -q 'tracer@example.com' <<<"$SETTINGS" || fail "settings page does not name the signed-in address"
SETTINGS_HDR=$(tr -d '\r' </tmp/smoke-settings.$$); rm -f /tmp/smoke-settings.$$
OUT=$(curl -s -D - -o /dev/null -w 'status:%{http_code}\n' "$BASE/finder/settings" | tr -d '\r')
grep -q '^status:302$' <<<"$OUT" || fail "signed-out GET /finder/settings is not 302: $OUT"
grep -Eqi '^location: .*/finder/sign-in\?next=%2Ffinder%2Fsettings$' <<<"$OUT" || fail "signed-out redirect location wrong: $OUT"
echo "FINDER TRACER OK"

# ---- Section: finder headers (plan 02-01) ----
assert_headers_match "$SETTINGS_HDR" "signed-in /finder/settings"
grep -Eqi '^cache-control:.*private' <<<"$SETTINGS_HDR" && grep -Eqi '^cache-control:.*no-store' <<<"$SETTINGS_HDR" || fail "signed-in settings cache-control is not private, no-store"
grep -qi '^content-type: text/html; charset=utf-8$' <<<"$SETTINGS_HDR" || fail "signed-in settings content-type is not text/html; charset=utf-8"
# An auth route that is not on the allowlist is a 404 with the same headers.
UNLISTED=$(curl -s -D - -o /dev/null -w 'status:%{http_code}\n' -X POST -H 'content-type: application/json' -H "origin: $BASE" \
  --data '{}' "$BASE/api/auth/email-otp/check-verification-otp" | tr -d '\r')
grep -q '^status:404$' <<<"$UNLISTED" || fail "unlisted auth route is not 404: $UNLISTED"
assert_headers_match "$UNLISTED" "unlisted auth route"
# Form sign-out: 303 back to the sign-in page, session cookie cleared.
OUT=$(curl -s -D - -o /dev/null -w 'status:%{http_code}\n' -X POST -H 'content-type: application/x-www-form-urlencoded' \
  -H "origin: $BASE" -H "cookie: $COOKIE" --data '' "$BASE/api/auth/sign-out" | tr -d '\r')
grep -q '^status:303$' <<<"$OUT" || fail "form sign-out is not 303: $OUT"
grep -Eqi '^location: .*/finder/sign-in\?status=signedOut$' <<<"$OUT" || fail "sign-out location wrong: $OUT"
grep -Eqi '^set-cookie: [^=]*session_token=;.*(max-age=0|expires=)' <<<"$OUT" || fail "sign-out did not clear the session cookie: $OUT"
AFTER=$(curl -s -o /dev/null -w '%{http_code}' -H "cookie: $COOKIE" "$BASE/finder/settings")
[ "$AFTER" = 302 ] || fail "old session cookie still works after sign-out ($AFTER)"
# P4: bundle tripwire, gzip size of the deployable Worker (a dry run: no login, nothing uploaded).
DRY_DIR=$(mktemp -d)
DRY=$(npx wrangler deploy --dry-run --config dist/server/wrangler.json --outdir "$DRY_DIR" 2>&1) || { echo "$DRY" >&2; fail "wrangler deploy --dry-run failed"; }
rm -rf "$DRY_DIR"
GZIP_KIB=$(sed -nE 's/.*gzip: ([0-9.]+) KiB.*/\1/p' <<<"$DRY" | tail -1)
[ -n "$GZIP_KIB" ] || { echo "$DRY" >&2; fail "could not read the gzip size from the dry run"; }
awk -v k="$GZIP_KIB" 'BEGIN { exit !(k <= 1500) }' || fail "Worker bundle is $GZIP_KIB KiB gzip, over the 1500 KiB tripwire"
echo "worker bundle: $GZIP_KIB KiB gzip (tripwire 1500)"
echo "FINDER HEADERS OK"

# ---- Section: finder rendered gates (plan 02-14) ----
# One seeded scenario (a viewer with a post, a user with none, a conflicting sentinel candidate, an accepted pair) and every finder route
# fetched signed out and signed in. Finder cookies are passed per request and never enter ALL_HEADERS.
SENTINEL=ZQSENTINEL7781
SEED=$(node scripts/lib/e2e-seed.cjs --base "$BASE" --log "$LOG" --scenario sentinel) || fail "e2e-seed sentinel scenario failed: $SEED"
seed_val() { sed -n "s/^$1=//p" <<<"$SEED" | head -n1; }
VIEWER=$(seed_val viewer_cookie); OTHER=$(seed_val other_cookie); SENT_POST=$(seed_val sentinel_post_id)
[ -n "$VIEWER" ] && [ -n "$OTHER" ] && [ -n "$SENT_POST" ] || fail "e2e-seed printed no viewer_cookie, other_cookie or sentinel_post_id: $SEED"

# page NAME ROUTE [COOKIE]: one GET, no redirect followed; sets P_STATUS and P_LOC and keeps headers and body in $PAGES_DIR/NAME.{hdr,html}.
page() {
  P_STATUS=$(curl -sS -D "$PAGES_DIR/$1.hdr" -o "$PAGES_DIR/$1.html" -w '%{http_code}' ${3:+-H "cookie: $3"} "$BASE$2")
  tr -d '\r' <"$PAGES_DIR/$1.hdr" >"$PAGES_DIR/$1.hdr.tmp" && mv "$PAGES_DIR/$1.hdr.tmp" "$PAGES_DIR/$1.hdr"
  P_LOC=$(grep -i '^location:' "$PAGES_DIR/$1.hdr" | head -n1 | sed 's/^[^:]*: *//' || true)
}
# expect NAME ROUTE COOKIE STATUS [LOCATION-REGEX]
expect() {
  page "$1" "$2" "$3"
  [ "$P_STATUS" = "$4" ] || fail "finder route $1 ($2): status $P_STATUS, expected $4"
  [ -z "${5:-}" ] || grep -Eq "$5" <<<"$P_LOC" || fail "finder route $1 ($2): location '$P_LOC' does not match $5"
}

expect out-finder /finder "" 200
expect out-signin /finder/sign-in "" 200
expect out-post /finder/post "" 302 "/finder/sign-in\?next=%2Ffinder%2Fpost$"
expect out-requests /finder/requests "" 302 "/finder/sign-in\?next=%2Ffinder%2Frequests$"
expect out-settings /finder/settings "" 302 "/finder/sign-in\?next=%2Ffinder%2Fsettings$"
expect out-admin /admin/reports "" 404
expect out-admin-audit /admin/audit "" 404
expect out-admin-acct /admin/accounts/any-id "" 404
for who in v:"$VIEWER" o:"$OTHER"; do
  p=${who%%:*}; c=${who#*:}
  expect $p-finder /finder "$c" 200
  expect $p-post /finder/post "$c" 200
  expect $p-requests /finder/requests "$c" 200
  expect $p-settings /finder/settings "$c" 200
  expect $p-signin /finder/sign-in "$c" 302 "/finder(/post)?$"
  expect $p-admin /admin/reports "$c" 404
  expect $p-admin-audit /admin/audit "$c" 404
  expect $p-admin-acct /admin/accounts/any-id "$c" 404
done

# Every 200 page: the static-page rules plus the finder ones. Names ending in "!" are indexable (signed-out /finder only).
FINDER_PAGES="out-finder! out-signin v-finder v-post v-requests v-settings o-finder o-post o-requests o-settings"
for n in ${FINDER_PAGES//!/}; do
  assert_headers_match "$(cat "$PAGES_DIR/$n.hdr")" "finder page $n"
  grep -Eqi '^cache-control:.*private' "$PAGES_DIR/$n.hdr" && grep -Eqi '^cache-control:.*no-store' "$PAGES_DIR/$n.hdr" || fail "finder page $n cache-control is not private, no-store"
done
python3 -I - "$PAGES_DIR" $FINDER_PAGES <<'PY' || exit 1
import re, sys
d = sys.argv[1]
FOOT = "Not affiliated with or endorsed by"
errs = []
for arg in sys.argv[2:]:
    indexable = arg.endswith("!")
    name = arg.rstrip("!")
    html = open(f"{d}/{name}.html", encoding="utf-8").read()
    hdr = open(f"{d}/{name}.hdr", encoding="utf-8").read()
    def bad(rule): errs.append(f"{name}: {rule}")
    if len(re.findall(r"<h1[\s>]", html)) != 1: bad("expected exactly one h1")
    m = re.search(r'<footer\b[^>]*class="[^"]*site-footer.*?</footer>', html, re.S)  # not an evidence card's own footer
    foot = m.group(0) if m else ""
    i = foot.find(FOOT)
    if i < 0 or i > foot.rfind('href="/privacy"'): bad("footer non-affiliation line missing or after the footer links")
    for h in ("/privacy", "/terms", "/remove"):
        if f'href="{h}"' not in foot: bad(f"footer link {h} missing")
    robots = bool(re.search(r'<meta[^>]*name="robots"[^>]*noindex', html)) or bool(re.search(r"^x-robots-tag:.*noindex", hdr, re.I | re.M))
    if indexable:
        if robots: bad("signed-out /finder must not be noindex")
        if not re.search(r'<link[^>]*rel="canonical"', html): bad("signed-out /finder lacks a canonical link")
    elif not robots: bad("missing noindex")
    ts = html.count("api.js?render=explicit")
    # The sign-in page and the editor (create for a user with no post, edit since WR-04) load Turnstile; no other finder page does.
    if ts != (1 if name in ("out-signin", "o-post", "v-post") else 0): bad(f"Turnstile script count {ts}")
    if re.search(r"\sdata-form(?:-body)?(?=[\s=>/])", html): bad("carries the waitlist data-form hook")
    if re.search(r"\sstyle=", html): bad("inline style attribute (CSP style-src 'self')")
    for attrs, body in re.findall(r"<script\b([^>]*)>(.*?)</script>", html, re.S | re.I):
        if re.search(r"\bsrc=", attrs) or re.search(r'type=["\']?application/(ld\+)?json', attrs): continue
        bad(f"executable inline script: {(attrs.strip() or body[:40])!r}")
    if re.search(r"\son[a-z]+=[\"']", html) or re.search(r'href=["\']javascript:', html, re.I): bad("inline handler or javascript: URL")
    if name.startswith("out-") and re.search(r"^set-cookie:", hdr, re.I | re.M): bad("a signed-out render set a cookie")
if errs:
    print("\n".join("FAIL: " + e for e in errs), file=sys.stderr)
    sys.exit(1)
PY
# Links on signed-out /finder are checked like every other page: each internal href answers below 400 (no exemption).
for href in $(grep -oE 'href="/[^"#?]*"' "$PAGES_DIR/out-finder.html" | sed 's/^href="//; s/"$//' | sort -u); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE$href")
  [ "$code" -lt 400 ] || fail "signed-out /finder links to $href which answers $code"
done
# Admin 404 is the site 404 page, for signed out and for a non-moderator.
for n in out-admin out-admin-audit out-admin-acct v-admin v-admin-audit v-admin-acct o-admin o-admin-audit o-admin-acct; do
  grep -q "That page doesn&#39;t exist\.\|That page doesn't exist\." "$PAGES_DIR/$n.html" && grep -q 'The link may be old or mistyped.' "$PAGES_DIR/$n.html" || fail "$n: the admin 404 body is not the site 404 page"
done
# Positive control for the probe below: the candidate really is in the viewer's feed, with the conflict redacted.
grep -q 'Dusk Harp 404' "$PAGES_DIR/v-finder.html" || fail "the sentinel candidate is not in the viewer feed, so the sentinel probe would prove nothing"
grep -q 'Differs (value hidden)' "$PAGES_DIR/v-finder.html" || fail "the conflicting row is not redacted in the viewer feed"
# Sentinel probe: the viewer asks the candidate to connect; the JSON, then /finder, /finder/requests and /finder/post, hold no byte of it.
OUT=$(curl -s -D "$PAGES_DIR/req.hdr" -o "$PAGES_DIR/req.json" -w '%{http_code}' -X POST -H 'content-type: application/json' -H "origin: $BASE" -H "cookie: $VIEWER" \
  --data "{\"postId\":\"$SENT_POST\",\"note\":\"smoke hello\"}" "$BASE/api/finder/request")
[ "$OUT" = 201 ] || fail "viewer POST /api/finder/request status $OUT: $(cat "$PAGES_DIR/req.json")"
page v-finder-after /finder "$VIEWER"; page v-requests-after /finder/requests "$VIEWER"
grep -q 'Dusk Harp 404' "$PAGES_DIR/v-requests-after.html" || fail "the outgoing request is not in the viewer's inbox, so the inbox probe would prove nothing"
for n in v-finder v-finder-after v-requests v-requests-after v-post v-settings req o-finder o-requests out-finder; do
  for ext in hdr html json; do
    [ -f "$PAGES_DIR/$n.$ext" ] || continue
    ! grep -qi "$SENTINEL" "$PAGES_DIR/$n.$ext" || fail "the conflicting sentinel is in $n.$ext (disclosure leak)"
  done
done
for u in /api/finder/cities?q=lis /api/finder/cities?q=zq; do
  ! curl -s -D - -H "cookie: $VIEWER" "$BASE$u" | grep -qi "$SENTINEL" || fail "the sentinel is in the response of $u"
done
# No list endpoint, and export is POST-only (02.1-09): these answer 404 or 405 to a GET for the viewer and for nobody (T-02-67, ABUSE-01).
for u in /api/finder/feed /api/finder/posts /api/finder/export /api/finder/preview; do
  for c in "$VIEWER" ""; do
    code=$(curl -s -o /dev/null -w '%{http_code}' ${c:+-H "cookie: $c"} "$BASE$u")
    case "$code" in 404|405) ;; *) fail "GET $u answered $code, expected 404 or 405 (no list endpoint, export is POST-only)" ;; esac
  done
done
# Export (02.1-09): signed-out POST is 401; the viewer's POST is a JSON attachment that parses and holds no byte of the sentinel.
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H "origin: $BASE" "$BASE/api/finder/export")
[ "$code" = 401 ] || fail "signed-out POST /api/finder/export answered $code, expected 401"
code=$(curl -s -D "$PAGES_DIR/export.hdr" -o "$PAGES_DIR/export.json" -w '%{http_code}' -X POST -H "origin: $BASE" -H "cookie: $VIEWER" "$BASE/api/finder/export")
[ "$code" = 200 ] || fail "viewer POST /api/finder/export answered $code: $(head -c 200 "$PAGES_DIR/export.json")"
grep -qi '^content-disposition:.*attachment' "$PAGES_DIR/export.hdr" || fail "export has no attachment content-disposition"
python3 -I -c 'import json,sys; json.load(sys.stdin)' < "$PAGES_DIR/export.json" || fail "the export body is not JSON"
! grep -qi "$SENTINEL" "$PAGES_DIR/export.json" || fail "the sentinel is in the export (disclosure leak)"
# DAL boundary (D-04): no SQL against posts or post_contacts outside src/lib/dal/.
if hits=$(grep -rnIiE '\b(from|join|into|update)[[:space:]]+"?(posts|post_contacts)"?\b' src --include='*.ts' --include='*.astro' --include='*.js' --include='*.mjs' | grep -v '^src/lib/dal/'); then
  fail "SQL against posts outside src/lib/dal/: $(head -n1 <<<"$hits")"
fi
echo "FINDER SMOKE OK"

# ---- Section: finder sign-in page (plan 02-14, moved from 02-03) ----
H="$PAGES_DIR/out-signin.html"
[ "$(grep -o '<h1[ >]' "$H" | wc -l)" = 1 ] || fail "/finder/sign-in does not have exactly one h1"
grep -Eq '<form[^>]*data-finder-form="sign-in"' "$H" || fail "/finder/sign-in has no form[data-finder-form=sign-in]"
[ "$(grep -o 'api.js?render=explicit' "$H" | wc -l)" = 1 ] || fail "/finder/sign-in does not have exactly one Turnstile api.js script"
# signed in: the default goes to /finder or /finder/post; next= is honoured only for an internal path
expect si-default "/finder/sign-in" "$VIEWER" 302 "/finder(/post)?$"; DEFAULT=$P_LOC
expect si-requests "/finder/sign-in?next=%2Ffinder%2Frequests" "$VIEWER" 302 "/finder/requests$"
for evil in '%2F%2Fevil.example' 'https%3A%2F%2Fevil.example'; do
  expect si-evil "/finder/sign-in?next=$evil" "$VIEWER" 302 "/finder(/post)?$"
  [ "$P_LOC" = "$DEFAULT" ] || fail "next=$evil redirects to $P_LOC, expected the default $DEFAULT"
done
page si-out "/finder/sign-in?status=signedOut" ""
[ "$P_STATUS" = 200 ] || fail "/finder/sign-in?status=signedOut status $P_STATUS"
grep -Eq "You(&#39;|')re signed out\." "$PAGES_DIR/si-out.html" || fail "/finder/sign-in?status=signedOut does not show the signed-out text"
echo "FINDER SIGNIN OK"

# ---- Section: finder unsubscribe (plan 02.1-18) ----
# Signed out, no Turnstile, no session: the signed token is the credential. A GET never changes anything (mail scanners fetch links).
d1_json() { npx wrangler d1 execute DB --local --json --command "$1" | python3 -I -c 'import json,sys; t=sys.stdin.read(); print(json.dumps(json.loads(t[t.index("["):])[0]["results"], separators=(",", ":")))'; }
UNSUB_USER=$(d1_json "SELECT id FROM \"user\" WHERE email = 'smoke-viewer@example.com'" | python3 -I -c 'import json,sys; print(json.load(sys.stdin)[0]["id"])') || fail "no seeded viewer id for the unsubscribe checks"
UNSUB_TOKEN=$(UNSUB_USER="$UNSUB_USER" node -e '
  const c = require("node:crypto"), id = process.env.UNSUB_USER;
  const mac = c.createHmac("sha256", "test-only-fake-unsub-key").update("unsub:v1:" + id).digest("base64url");
  console.log(Buffer.from(id).toString("base64url") + "." + mac);
')
d1_json "INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) VALUES ('$UNSUB_USER', 1, '2026-12-06T00:00:00.000Z', 'smoke') ON CONFLICT(user_id) DO UPDATE SET digest_opt_in = 1, opted_out_at = NULL" >/dev/null || fail "could not seed the unsubscribe fixture"
unsub_state() { d1_json "SELECT (SELECT count(*) FROM notification_prefs) AS prefs, (SELECT count(*) FROM email_outbox) AS outbox, (SELECT digest_opt_in FROM notification_prefs WHERE user_id = '$UNSUB_USER') AS opt_in, (SELECT opted_out_at FROM notification_prefs WHERE user_id = '$UNSUB_USER') AS opted_out_at"; }
UNSUB_BEFORE=$(unsub_state)
case "$UNSUB_BEFORE" in *'"opt_in":1,'*) ;; *) fail "the unsubscribe fixture is not opted in: $UNSUB_BEFORE" ;; esac
UNSUB_URL="/finder/unsubscribe?t=$UNSUB_TOKEN"
page unsub "$UNSUB_URL" ""
[ "$P_STATUS" = 200 ] || fail "signed-out GET $UNSUB_URL status $P_STATUS"
H="$PAGES_DIR/unsub.html"
[ "$(grep -o '<h1[ >]' "$H" | wc -l)" = 1 ] || fail "/finder/unsubscribe does not have exactly one h1"
grep -Eq '<meta[^>]*name="robots"[^>]*noindex' "$H" || fail "/finder/unsubscribe lacks the noindex meta"
grep -Eqi '^cache-control:.*private' "$PAGES_DIR/unsub.hdr" && grep -Eqi '^cache-control:.*no-store' "$PAGES_DIR/unsub.hdr" || fail "/finder/unsubscribe cache-control is not private, no-store"
grep -qi '^referrer-policy: no-referrer$' "$PAGES_DIR/unsub.hdr" || fail "/finder/unsubscribe does not send Referrer-Policy: no-referrer"
! grep -q 'api.js?render=explicit' "$H" || fail "/finder/unsubscribe loads the Turnstile script"
grep -Eq '<input[^>]*type="hidden"[^>]*name="token"' "$H" || fail "the confirm state has no hidden token field"
[ "$(unsub_state)" = "$UNSUB_BEFORE" ] || fail "a GET of /finder/unsubscribe changed state: $UNSUB_BEFORE then $(unsub_state)"
page unsub-bad "/finder/unsubscribe?t=${UNSUB_TOKEN}x" ""
[ "$P_STATUS" = 200 ] && grep -q "valid any more" "$PAGES_DIR/unsub-bad.html" || fail "an invalid token does not render the invalid state ($P_STATUS)"
! grep -q 'name="token"' "$PAGES_DIR/unsub-bad.html" || fail "the invalid state carries a token form"
[ "$(unsub_state)" = "$UNSUB_BEFORE" ] || fail "an invalid-token GET changed state"
# A cross-site form POST is refused by Astro's origin check; nothing changes.
code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'origin: https://evil.example' --data-urlencode "token=$UNSUB_TOKEN" "$BASE/finder/unsubscribe")
[ "$code" = 403 ] || fail "a cross-site POST to /finder/unsubscribe answered $code, expected 403"
[ "$(unsub_state)" = "$UNSUB_BEFORE" ] || fail "a refused cross-site POST changed state"
# RFC 8058 one-click: no cookie, no Origin; 200, empty body, no redirect; the opt-in turns off. Repeats stay 200.
for shape in urlencoded multipart; do
  if [ "$shape" = multipart ]; then ARGS=(--form-string 'List-Unsubscribe=One-Click'); else ARGS=(--data-urlencode 'List-Unsubscribe=One-Click'); fi
  code=$(curl -s -D "$PAGES_DIR/oneclick.hdr" -o "$PAGES_DIR/oneclick.out" -w '%{http_code}' -X POST "${ARGS[@]}" "$BASE$UNSUB_URL")
  [ "$code" = 200 ] || fail "$shape one-click POST answered $code, expected 200"
  [ ! -s "$PAGES_DIR/oneclick.out" ] || fail "$shape one-click POST body is not empty"
  ! grep -qi '^location:' "$PAGES_DIR/oneclick.hdr" || fail "$shape one-click POST redirected"
  case "$(unsub_state)" in *'"opt_in":0,'*) ;; *) fail "$shape one-click POST did not turn match updates off: $(unsub_state)" ;; esac
done
code=$(curl -s -o "$PAGES_DIR/oneclick.out" -w '%{http_code}' -X POST --data-urlencode 'List-Unsubscribe=One-Click' "$BASE/finder/unsubscribe?t=${UNSUB_TOKEN}x")
[ "$code" = 400 ] && [ ! -s "$PAGES_DIR/oneclick.out" ] || fail "a one-click POST with a bad token answered $code, expected an empty 400"
# The confirm form after it: same-origin POST is a 303 to the done page (no token in the URL); already off reads as success.
OUT=$(curl -s -D - -o /dev/null -w 'status:%{http_code}\n' -X POST -H "origin: $BASE" --data-urlencode "token=$UNSUB_TOKEN" "$BASE/finder/unsubscribe" | tr -d '\r')
grep -q '^status:303$' <<<"$OUT" && grep -Eqi '^location: .*/finder/unsubscribe\?done=1$' <<<"$OUT" || fail "the confirm POST is not a 303 to ?done=1: $OUT"
page unsub-done "/finder/unsubscribe?done=1" ""
[ "$P_STATUS" = 200 ] && grep -q 'Match updates are off' "$PAGES_DIR/unsub-done.html" || fail "the done state does not render ($P_STATUS)"
echo "FINDER UNSUB OK"

# ---- Section: finder locale (plan 02.1-02) ----
# Production resolution: drafts and the pseudo-locale are unreachable. The switch is passed explicitly, since a local .dev.vars may set it.
stop_server
PORT=$(free_port)
start_server "$PORT" --var LOCALES_DRAFT:0
for al in es en-XA; do
  curl -sf -H "accept-language: $al" "http://127.0.0.1:$PORT/finder/sign-in" | grep -q '<html lang="en"' || fail "Accept-Language $al without LOCALES_DRAFT did not resolve to en"
done
# Dev and test resolution: the pseudo-locale renders end to end (html lang, pseudo-localised sign-in strings).
stop_server
PORT=$(free_port)
start_server "$PORT" --var LOCALES_DRAFT:1
XA=$(curl -sf -H "accept-language: en-XA" "http://127.0.0.1:$PORT/finder/sign-in") || fail "GET /finder/sign-in with en-XA failed"
grep -q '<html lang="en-XA"' <<<"$XA" || fail "Accept-Language en-XA with LOCALES_DRAFT=1 did not set lang=en-XA"
grep -q '⟦' <<<"$XA" || fail "the en-XA sign-in page carries no pseudo-localised string"
echo "FINDER LOCALE OK"

# ---- Section: a later plan appends privacy/terms checks here ----
# ---- Section: plan 06 appends the brand and build-output checks here ----

stop_server
echo "SMOKE OK"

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

# ---- Section: a later plan appends privacy/terms checks here ----
# ---- Section: plan 06 appends the brand and build-output checks here ----

stop_server
echo "SMOKE OK"

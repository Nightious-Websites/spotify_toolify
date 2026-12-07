#!/usr/bin/env bash
# Glass wave suite: build, run the static gate, serve the built site with `wrangler dev` (public/_headers,
# so the CSP is applied; astro dev applies neither the CSP nor the build's -webkit- prefixing, RESEARCH Pitfall 7),
# then run the rendered checks. Local only: Turnstile test keys, no login, no deploy.
#   bash scripts/glass-suite.sh [--wave A|B] [--checks layout,contrast,scroll,stripes] [--routes /,/remove]
# --routes applies to layout, contrast and scroll; stripes ignores it (the family minimum differs per route). Wave B also renders the
# finder: signed-out /finder and /finder/sign-in with the static routes, then a signed-in pass over /finder, /finder/post, /finder/requests
# and /finder/settings (a seeded viewer on a throwaway D1; the cookie reaches the render scripts as FINDER_COOKIE). Giving --routes runs
# the signed-out pass only, on exactly those routes.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

TEST_SECRET=1x0000000000000000000000000000000AA
STATE=""
SERVER_PID=""
LOG=$(mktemp)
WAVE=A
CHECKS=layout,contrast,scroll,stripes
ROUTES=""

fail() { echo "FAIL: $*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --wave) [ $# -ge 2 ] || fail "--wave needs A or B"; WAVE=$(printf '%s' "$2" | tr a-z A-Z); shift 2 ;;
    --checks) [ $# -ge 2 ] || fail "--checks needs a list"; CHECKS=$2; shift 2 ;;
    --routes) [ $# -ge 2 ] || fail "--routes needs a list"; ROUTES=$2; shift 2 ;;
    *) fail "unknown argument $1" ;;
  esac
done
case "$WAVE" in A|B) ;; *) fail "--wave must be A or B" ;; esac
for c in ${CHECKS//,/ }; do
  case "$c" in layout|contrast|scroll|stripes) ;; *) fail "unknown check $c (layout, contrast, scroll, stripes)" ;; esac
done

if [ "$WAVE" = B ]; then
  RENDER_ROUTES=/,/remove,/privacy,/terms,/no-such-page,/finder,/finder/sign-in
  SCROLL_ROUTES=/,/remove,/privacy,/finder
  SIGNED_IN_ROUTES=/finder,/finder/post,/finder/requests,/finder/settings
else
  RENDER_ROUTES=/
  SCROLL_ROUTES=/
  SIGNED_IN_ROUTES=""
fi

free_port() {
  python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])'
}

# start_server PORT [extra wrangler dev args...]
start_server() {
  local port=$1; shift
  : > "$LOG"
  setsid npx wrangler dev --port "$port" ${STATE:+--persist-to "$STATE"} \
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
trap 'stop_server; rm -f "$LOG"; [ -z "$STATE" ] || rm -rf "$STATE"' EXIT

npx astro build >/dev/null
bash scripts/check-glass-css.sh

# Wave B drives signed-in finder pages: a throwaway D1 (never .wrangler/state), the schema, one seeded viewer.
if [ "$WAVE" = B ] && [ -z "$ROUTES" ]; then
  STATE=$(mktemp -d)
  npx wrangler d1 migrations apply DB --local --persist-to "$STATE" >/dev/null
fi

PORT=$(free_port)
start_server "$PORT"
BASE="http://127.0.0.1:$PORT"

VIEWER=""
if [ -n "$STATE" ]; then
  SEED=$(node scripts/lib/e2e-seed.cjs --base "$BASE" --log "$LOG" --scenario states --persist-to "$STATE") || fail "e2e-seed states scenario failed: $SEED"
  VIEWER=$(sed -n 's/^viewer_cookie=//p' <<<"$SEED" | head -n1)
  [ -n "$VIEWER" ] || fail "e2e-seed printed no viewer_cookie: $SEED"
fi

# The render scripts follow redirects, so a dead cookie would quietly re-render the sign-in page: prove each signed-in route answers 200 first.
for r in ${SIGNED_IN_ROUTES//,/ }; do
  [ -z "$VIEWER" ] && break
  code=$(curl -s -o /dev/null -w '%{http_code}' -H "cookie: $VIEWER" "$BASE$r")
  [ "$code" = 200 ] || fail "signed-in $r answered $code for the seeded viewer, not 200"
done

# signed_in CMD...: runs a render script with the seeded viewer's cookie (an env prefix, so only this pass is signed in).
signed_in() { FINDER_COOKIE="$VIEWER" FINDER_BASE="$BASE" "$@"; }

for c in ${CHECKS//,/ }; do
  echo "== $c (wave $WAVE)"
  case "$c" in
    layout)
      node scripts/glass-layout.cjs --base "$BASE" --routes "${ROUTES:-$RENDER_ROUTES}"
      [ -z "$VIEWER" ] || signed_in node scripts/glass-layout.cjs --base "$BASE" --routes "$SIGNED_IN_ROUTES" ;;
    contrast)
      node scripts/glass-contrast.cjs --base "$BASE" --wave "$WAVE" --routes "${ROUTES:-$RENDER_ROUTES}"
      [ -z "$VIEWER" ] || signed_in node scripts/glass-contrast.cjs --base "$BASE" --wave "$WAVE" --routes "$SIGNED_IN_ROUTES" ;;
    scroll)
      node scripts/glass-scroll.cjs --base "$BASE" --routes "${ROUTES:-$SCROLL_ROUTES}"
      [ -z "$VIEWER" ] || signed_in node scripts/glass-scroll.cjs --base "$BASE" --routes "$SIGNED_IN_ROUTES" ;;
    stripes)
      node scripts/layout-stripes.cjs --base "$BASE" --routes / --families 6
      if [ "$WAVE" = B ]; then
        node scripts/layout-stripes.cjs --base "$BASE" --routes /remove,/privacy,/terms,/no-such-page --families 3
        node scripts/layout-stripes.cjs --base "$BASE" --routes /finder --families 3
        node scripts/layout-stripes.cjs --base "$BASE" --routes /finder/sign-in --families 3
      fi ;;
  esac
done

echo "GLASS SUITE OK"

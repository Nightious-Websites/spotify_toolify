#!/usr/bin/env bash
# Glass wave suite: build, run the static gate, serve the built site with `wrangler dev` (public/_headers,
# so the CSP is applied; astro dev applies neither the CSP nor the build's -webkit- prefixing, RESEARCH Pitfall 7),
# then run the rendered checks. Local only: Turnstile test keys, no login, no deploy.
#   bash scripts/glass-suite.sh [--wave A|B] [--checks layout,contrast,scroll,stripes] [--routes /,/remove]
# --routes applies to layout, contrast and scroll; stripes ignores it (the family minimum differs per route).
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

TEST_SECRET=1x0000000000000000000000000000000AA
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
  RENDER_ROUTES=/,/remove,/privacy,/terms,/no-such-page
  SCROLL_ROUTES=/,/remove,/privacy
else
  RENDER_ROUTES=/
  SCROLL_ROUTES=/
fi

free_port() {
  python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1])'
}

# start_server PORT [extra wrangler dev args...]
start_server() {
  local port=$1; shift
  : > "$LOG"
  setsid npx wrangler dev --port "$port" \
    --var "TURNSTILE_SECRET_KEY:$TEST_SECRET" --var "TURNSTILE_HOSTNAMES:example.com" "$@" \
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

npx astro build >/dev/null
bash scripts/check-glass-css.sh

PORT=$(free_port)
start_server "$PORT"
BASE="http://127.0.0.1:$PORT"

for c in ${CHECKS//,/ }; do
  echo "== $c (wave $WAVE)"
  case "$c" in
    layout) node scripts/glass-layout.cjs --base "$BASE" --routes "${ROUTES:-$RENDER_ROUTES}" ;;
    contrast) node scripts/glass-contrast.cjs --base "$BASE" --wave "$WAVE" --routes "${ROUTES:-$RENDER_ROUTES}" ;;
    scroll) node scripts/glass-scroll.cjs --base "$BASE" --routes "${ROUTES:-$SCROLL_ROUTES}" ;;
    stripes)
      node scripts/layout-stripes.cjs --base "$BASE" --routes / --families 6
      if [ "$WAVE" = B ]; then
        node scripts/layout-stripes.cjs --base "$BASE" --routes /remove,/privacy,/terms,/no-such-page --families 3
      fi ;;
  esac
done

echo "GLASS SUITE OK"

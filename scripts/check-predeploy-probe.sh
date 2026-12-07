#!/usr/bin/env bash
# Probe for the BETTER_AUTH_URL rule of scripts/check-predeploy.sh (security audit note), run in a throwaway directory so the real
# wrangler.jsonc is never touched. The script always fails here (stub senders, the Turnstile test key), so the probe reads its message.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/scripts" "$tmp/dist"
cp "$here/check-predeploy.sh" "$tmp/scripts/"
echo ok > "$tmp/dist/index.html"
run() { # $1 = BETTER_AUTH_URL value; prints the script's stderr, never fails the probe itself
  printf '{ "vars": { "MAIL_PRIMARY": "stub", "MAIL_FALLBACK": "stub", "BETTER_AUTH_URL": "%s" } }\n' "$1" > "$tmp/wrangler.jsonc"
  (cd "$tmp" && DIST=dist bash scripts/check-predeploy.sh 2>&1 >/dev/null) || true
}
for bad in 'https://toolify.services.evil.test' 'https://toolify.services@evil.test' 'https://toolify.services/' 'http://toolify.services' 'https://TOOLIFY.services' ''; do
  run "$bad" | grep -q 'BETTER_AUTH_URL' || { echo "FAIL: '$bad' was accepted as the auth origin"; exit 1; }
done
run 'https://toolify.services' | grep -q 'BETTER_AUTH_URL' && { echo "FAIL: the exact origin was refused"; exit 1; }
# The placeholders still fail the gate: stub mail is refused, and the exit status is non-zero.
run 'https://toolify.services' | grep -q 'MAIL_PRIMARY check' || { echo "FAIL: stub mail no longer fails the gate"; exit 1; }
(cd "$tmp" && DIST=dist bash scripts/check-predeploy.sh >/dev/null 2>&1) && { echo "FAIL: placeholders exited zero"; exit 1; }
echo "PROBE OK"

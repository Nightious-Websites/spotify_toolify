#!/usr/bin/env bash
# Mutation probe for scripts/check-brand.sh (BRAND-01, T-01-20), run in a throwaway git repo so src/ is never touched.
set -euo pipefail
here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/scripts" "$tmp/src"
cp "$here/check-brand.sh" "$tmp/scripts/"
cd "$tmp"
git init -q
# empty scan set must fail (only the guard itself exists)
bash scripts/check-brand.sh >/dev/null 2>&1 && { echo "FAIL: empty scan set passed"; exit 1; }
printf 'export const ok = 1;\n' > src/a.ts
bash scripts/check-brand.sh | grep -q '^BRAND OK' || { echo "FAIL: clean tree not green"; exit 1; }
# prefix-led camelCase identifier must turn it red
printf 'export const %sMode = 1;\n' "sp""otlight" > src/a.ts
bash scripts/check-brand.sh >/dev/null 2>&1 && { echo "FAIL: probe identifier not caught"; exit 1; }
echo "PROBE OK"

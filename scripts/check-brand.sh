#!/usr/bin/env bash
# BRAND-01 guard (D-08): the third-party trademark may appear only as the plain capitalised word inside
# string values of the two config files (and the README archive note). Read-only: no writes, no temp files.
#   Rule A  every scanned source file except the two config files: no mark, no word starting with its prefix
#   Rule B  the two config files: only the exact capitalised standalone word, no identifier or object key
#   Rule C  built output in dist/client: file names and content
#   Rule D  sources and built output: no line or path that only spells the mark after NFKC and case folding
#           (fullwidth and other compatibility look-alikes; Rules A to C match ASCII only)
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

# The mark is spelled from two halves so this script never contains the whole word.
first=spot
rest=ify
mark="$first$rest"
cap="S${first#s}$rest"
glue='[A-Za-z0-9_-]'

allow=(src/config/site.ts src/config/legal-text.ts README.md) # README: archive note names the platform it was built for
fails=0

report() { # rule path, reads "line:..." rows from stdin
  local l
  while IFS= read -r l; do
    [ -n "$l" ] || continue
    echo "FAIL: $1 $2:${l%%:*}"
    fails=$((fails + 1))
  done
}

is_allowed() {
  local a
  for a in "${allow[@]}"; do [ "$a" = "$1" ] && return 0; done
  return 1
}

# Every case variant of the mark except the exact capitalised word, then the mark glued to identifier characters.
check_mark() { # rule path
  report "$1" "$2" < <(grep -noiE "$mark" "$2" | grep -vE ":$cap\$" || true)
  report "$1" "$2" < <(grep -nE "$glue$cap|$cap$glue|[A-Za-z0-9_]\\.$cap|$cap\\.[A-Za-z_]" "$2" || true)
}

# ---- Scan set ----
mapfile -d '' listed < <(git ls-files -z --cached --others --exclude-standard -- \
  src public migrations scripts test package.json wrangler.jsonc astro.config.mjs tsconfig.json \
  vitest.config.ts README.md .dev.vars.example | sort -z)
files=()
for f in "${listed[@]}"; do
  [ "$f" = scripts/check-brand.sh ] && continue
  [ -f "$f" ] && files+=("$f")
done
if [ "${#files[@]}" -eq 0 ]; then
  echo "FAIL: empty scan set" >&2
  exit 1
fi

for f in "${files[@]}"; do
  case "${f,,}" in
    *"$first"*) echo "FAIL: A $f (path)"; fails=$((fails + 1)) ;;
  esac
  if is_allowed "$f"; then
    # Rule B
    check_mark B "$f"
    report B "$f" < <(grep -niE "(^|[{,])[[:space:]]*['\"]?$first[A-Za-z0-9_]*['\"]?[[:space:]]*:|\\b(const|let|var|function|type|class|interface)[[:space:]]+$first|\\.$first" "$f" || true)
  else
    # Rule A (-I skips binaries such as public/og.png)
    report A "$f" < <(grep -InioE "$mark|(^|[^a-z])$first" "$f" || true)
    report A "$f" < <(grep -InoE "[a-z]S${first#s}" "$f" || true)
  fi
done

# ---- Rule C: built client output only ----
built=0
outputs=()
if [ -d dist/client ]; then
  mapfile -d '' outputs < <(find dist/client -type f -print0 | sort -z)
  for f in "${outputs[@]}"; do
    built=$((built + 1))
    base=${f##*/}
    case "${base,,}" in
      "$first"*) echo "FAIL: C $f (name)"; fails=$((fails + 1)) ;;
    esac
    # Binary files are skipped by grep -I.
    report C "$f" < <(grep -InoiE "$mark" "$f" | grep -vE ":$cap\$" || true)
    report C "$f" < <(grep -InE "$glue$cap|$cap$glue|[A-Za-z0-9_]\\.$cap|$cap\\.[A-Za-z_]" "$f" || true)
  done
fi

# ---- Rule D: NFKC spellings in the scan set and built output (both sorted, so hits list in a stable order) ----
d_hits=$(python3 -I - "$mark" "${files[@]}" "${outputs[@]}" <<'PY' || true
import sys, unicodedata
mark = sys.argv[1]
norm = lambda t: unicodedata.normalize('NFKC', t).casefold()
for path in sys.argv[2:]:
    if mark in norm(path) and mark not in path.casefold():
        print(f"FAIL: D {path} (path)")
    try:
        with open(path, 'rb') as fh:
            data = fh.read()
    except OSError:
        continue
    if b'\0' in data[:8192]:
        continue
    for n, line in enumerate(data.decode('utf-8', 'replace').splitlines(), 1):
        if mark in norm(line) and mark not in line.casefold():
            print(f"FAIL: D {path}:{n}")
PY
)
if [ -n "$d_hits" ]; then
  echo "$d_hits"
  fails=$((fails + $(wc -l <<<"$d_hits")))
fi

if [ "$fails" -ne 0 ]; then
  echo "FAIL: $fails hit(s)" >&2
  exit 1
fi
echo "BRAND OK (${#files[@]} source, $built built)"

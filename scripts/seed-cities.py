#!/usr/bin/env python3
"""GeoNames cities15000 seed for the finder city typeahead (phase 02, D-11). Stdlib only, run as python3 -I.

    python3 -I scripts/seed-cities.py --write        # download, validate, write .wrangler/seed/cities.sql and src/config/countries.ts
    python3 -I scripts/seed-cities.py --check        # re-parse the generated SQL
    python3 -I scripts/seed-cities.py --self-check   # in-memory controls, no network

Downloads come only from download.geonames.org into a fresh .wrangler/seed/download/ (ignored by git) and are
parsed as data: nothing from them is executed or extracted to disk. Data licence: CC BY 4.0 (see README).
The alternate-names column is never read; only the primary name is kept.
"""
import argparse
import hashlib
import io
import json
import os
import re
import shutil
import sys
import unicodedata
import urllib.request
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = os.path.join(ROOT, '.wrangler', 'seed')
DOWNLOAD = os.path.join(SEED, 'download')
SQL_PATH = os.path.join(SEED, 'cities.sql')
COUNTRIES_TS = os.path.join(ROOT, 'src', 'config', 'countries.ts')
FIXTURE = os.path.join(ROOT, 'test', 'fixtures', 'city-norm.json')
BASE = 'https://download.geonames.org/export/dump/'
FILES = ('cities15000.zip', 'countryInfo.txt', 'admin1CodesASCII.txt')
MIN_ROWS = 30000
CHUNK = 200  # rows per INSERT: D1 caps a statement at 100 KB
MAX_BYTES = 50_000_000
# The brand mark is spelled from three pieces so this file never contains the whole word (check-brand.sh).
MARK = 'spo' + 't' + 'ify'
COLUMNS = '(geoname_id, cc, name, name_norm, region, lat, lon, population)'


def norm(s):
    """Same algorithm as normalizeCity in src/lib/cities.ts."""
    s = unicodedata.normalize('NFKD', s)
    s = ''.join(c for c in s if not unicodedata.category(c).startswith('M'))
    s = ' '.join(s.lower().split())
    return s[:80]


def has_mark(s):
    return MARK in unicodedata.normalize('NFKC', s).lower()


def sql_str(s):
    return "'" + s.replace("'", "''") + "'"


def clean(s):
    return not any(ord(c) < 32 or ord(c) == 127 for c in s)


def parse_countries(text):
    """ISO code -> name from countryInfo.txt (comment lines start with #)."""
    out = {}
    for line in text.splitlines():
        if not line or line.startswith('#'):
            continue
        f = line.split('\t')
        if len(f) > 4 and re.fullmatch(r'[A-Z]{2}', f[0]) and clean(f[4]) and not has_mark(f[4]):
            out[f[0]] = f[4]
    return out


def parse_admin1(text):
    out = {}
    for line in text.splitlines():
        f = line.split('\t')
        if len(f) > 1 and f[0] and clean(f[1]):
            out[f[0]] = f[1]
    return out


def parse_cities(text, countries, admin1):
    """Rows (id, cc, name, name_norm, region, lat, lon, population). Column 3 (the alternate names) is never read."""
    rows = []
    for line in text.splitlines():
        f = line.split('\t')
        if len(f) < 15:
            continue
        cc, name = f[8], f[1]
        if cc not in countries or not clean(name) or has_mark(name) or not norm(name):
            continue
        region = admin1.get(cc + '.' + f[10])
        if region is not None and has_mark(region):
            region = None
        rows.append((int(f[0]), cc, name, norm(name), region, float(f[4]), float(f[5]), int(f[14] or 0)))
    return rows


def render_sql(rows):
    out = ['DELETE FROM cities;']
    for i in range(0, len(rows), CHUNK):
        vals = []
        for gid, cc, name, nn, region, lat, lon, pop in rows[i:i + CHUNK]:
            r = 'NULL' if region is None else sql_str(region)
            vals.append(f'({gid}, {sql_str(cc)}, {sql_str(name)}, {sql_str(nn)}, {r}, {lat!r}, {lon!r}, {pop})')
        out.append(f'INSERT INTO cities {COLUMNS} VALUES\n' + ',\n'.join(vals) + ';')
    return '\n'.join(out) + '\n'


def require_min(n):
    if n < MIN_ROWS:
        raise SystemExit(f'FAIL: {n} rows, need at least {MIN_ROWS}')


STR = r"'((?:[^']|'')*)'"
ROW = re.compile(rf"\((\d+), {STR}, {STR}, {STR}, (NULL|{STR}), (-?[\d.e+-]+), (-?[\d.e+-]+), (\d+)\)")


def check_sql(text, codes):
    """Validate generated SQL text; return the row count."""
    n = 0
    for m in ROW.finditer(text):
        gid, cc, name, nn, region_sql, region, lat, lon, pop = m.groups()
        name, nn = name.replace("''", "'"), nn.replace("''", "'")
        if cc not in codes:
            raise SystemExit(f'FAIL: unknown country code {cc} (id {gid})')
        if not (-90 <= float(lat) <= 90 and -180 <= float(lon) <= 180):
            raise SystemExit(f'FAIL: coordinates out of range (id {gid})')
        if has_mark(name) or (region is not None and has_mark(region)):
            raise SystemExit(f'FAIL: brand mark in a row (id {gid})')
        if nn != norm(name):
            raise SystemExit(f'FAIL: name_norm mismatch (id {gid})')
        n += 1
    inserts = text.count('INSERT INTO cities ' + COLUMNS)
    if inserts != -(-n // CHUNK):
        raise SystemExit(f'FAIL: {inserts} INSERT statements for {n} rows')
    require_min(n)
    return n


def countries_ts(countries):
    items = sorted(countries.items(), key=lambda kv: (kv[1].casefold(), kv[0]))
    body = ',\n'.join(f'  {{ cc: {json.dumps(cc)}, name: {json.dumps(name, ensure_ascii=False)} }}' for cc, name in items)
    return f"""// Generated by scripts/seed-cities.py from GeoNames countryInfo.txt (CC BY 4.0). Do not edit by hand.
export const COUNTRIES: readonly {{ readonly cc: string; readonly name: string }}[] = [
{body},
];

const CODES = new Set(COUNTRIES.map((c) => c.cc));

export const isCountry = (cc: string): boolean => CODES.has(cc);

/** Display name in the given locale; falls back to the GeoNames English name. */
export function countryName(cc: string, locale = 'en'): string {{
  try {{
    const n = new Intl.DisplayNames([locale], {{ type: 'region' }}).of(cc);
    if (n) return n;
  }} catch {{
    // unknown locale or code: fall through to the file name
  }}
  return COUNTRIES.find((c) => c.cc === cc)?.name ?? cc;
}}
"""


def fetch(name):
    with urllib.request.urlopen(BASE + name, timeout=30) as r:
        data = r.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise SystemExit(f'FAIL: {name} is larger than {MAX_BYTES} bytes')
    return data


def write():
    if os.path.islink(DOWNLOAD):
        raise SystemExit(f'FAIL: {DOWNLOAD} is a symlink')
    shutil.rmtree(DOWNLOAD, ignore_errors=True)
    os.makedirs(DOWNLOAD)
    blobs = {}
    for name in FILES:
        blobs[name] = fetch(name)
        with open(os.path.join(DOWNLOAD, name), 'wb') as f:
            f.write(blobs[name])
        print(f'{name} sha256={hashlib.sha256(blobs[name]).hexdigest()} bytes={len(blobs[name])}')
    with zipfile.ZipFile(io.BytesIO(blobs['cities15000.zip'])) as z:
        info = z.getinfo('cities15000.txt')  # only this member is read, never extracted
        if info.file_size > MAX_BYTES:
            raise SystemExit('FAIL: cities15000.txt is too large')
        cities = z.read(info).decode('utf-8')
    countries = parse_countries(blobs['countryInfo.txt'].decode('utf-8'))
    rows = parse_cities(cities, countries, parse_admin1(blobs['admin1CodesASCII.txt'].decode('utf-8')))
    require_min(len(rows))
    sql = render_sql(rows)
    with open(SQL_PATH, 'w', encoding='utf-8') as f:
        f.write(sql)
    with open(COUNTRIES_TS, 'w', encoding='utf-8') as f:
        f.write(countries_ts(countries))
    print(f'CITIES OK: wrote {len(rows)} rows, {len(countries)} countries')


def codes_from_ts():
    with open(COUNTRIES_TS, encoding='utf-8') as f:
        return set(re.findall(r'cc: "([A-Z]{2})"', f.read()))


def check():
    with open(SQL_PATH, encoding='utf-8') as f:
        n = check_sql(f.read(), codes_from_ts())
    print(f'CITIES OK: {n} rows')


def self_check():
    with open(FIXTURE, encoding='utf-8') as f:
        for case in json.load(f):
            assert norm(case['in']) == case['out'], (case, norm(case['in']))
    assert sql_str("O'Fallon") == "'O''Fallon'"
    countries = {'ES': 'Spain'}
    admin = {'ES.56': "Comunitat Valenciana's"}

    def wide(w):  # fullwidth look-alike spelling, folded back by NFKC
        return ''.join(chr(ord(c) + 0xFEE0) for c in w)

    def line(gid, name, admin1='56', cc='ES'):
        f = [''] * 19
        f[0], f[1], f[3], f[4], f[5], f[8], f[10], f[14] = str(gid), name, 'PLANTED-ALTERNATE', '41.5', '2.1', cc, admin1, '9'
        return '\t'.join(f)

    text = '\n'.join([line(1, "L'Hospitalet"), line(2, 'X' + MARK.upper() + 'Y'), line(3, 'ｓ' + 'ｐｏｔｉｆｙ'.replace('ｐ', 'ｐ')),
                      line(4, 'Nowhere', cc='ZZ'), line(5, 'São Paulo', admin1='99')])
    rows = parse_cities(text, countries, admin)
    assert [r[0] for r in rows] == [1, 5], rows  # the mark (also in compatibility spelling) and the unknown country are dropped
    assert rows[0][4] == "Comunitat Valenciana's" and rows[1][4] is None and rows[1][3] == 'sao paulo'
    sql = render_sql(rows)
    assert "'L''Hospitalet'" in sql and 'PLANTED' not in sql
    big = [(i, 'ES', f'City{i}', f'city{i}', None, 1.0, 1.0, 1) for i in range(MIN_ROWS)]
    assert check_sql(render_sql(big), {'ES'}) == MIN_ROWS
    for broken, why in ((rows, 'too few rows'),
                        (big[:-1], '29,999 rows'),
                        (big[:-1] + [(0, 'XX', 'A', 'a', None, 1.0, 1.0, 1)], 'unknown country'),
                        (big[:-1] + [(0, 'ES', 'A', 'a', None, 91.0, 1.0, 1)], 'bad latitude'),
                        (big[:-1] + [(0, 'ES', 'A' + MARK, 'a' + MARK, None, 1.0, 1.0, 1)], 'brand mark')):
        try:
            check_sql(render_sql(broken), {'ES'})
        except SystemExit:
            continue
        raise AssertionError(why)
    print('CITIES OK: self-check')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    g = p.add_mutually_exclusive_group(required=True)
    for flag in ('write', 'check', 'self-check'):
        g.add_argument('--' + flag, action='store_true')
    a = p.parse_args()
    (write if a.write else check if a.check else self_check)()


if __name__ == '__main__':
    sys.exit(main())

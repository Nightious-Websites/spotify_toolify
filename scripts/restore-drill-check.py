"""Compares two local D1 states (source and restored): integrity_check, tables, row counts, STRICT count, d1_migrations.
Usage: python3 -I scripts/restore-drill-check.py SRC_DIR RESTORED_DIR   (standard library only)
integrity_check is not authorised through wrangler's local D1, so it runs here on the persisted file."""
import glob
import os
import sqlite3
import sys


def sqlite_file(root):
    found = glob.glob(os.path.join(root, ".wrangler", "state", "v3", "d1", "**", "*.sqlite"), recursive=True)
    found = [f for f in found if not os.path.basename(f).startswith("metadata")]
    if len(found) != 1:
        sys.exit(f"MISMATCH: expected one .sqlite under {root}, found {len(found)}")
    return found[0]


def snapshot(path):
    # Read-only: the check must not change either file.
    db = sqlite3.connect(f"file:{path}?mode=ro", uri=True)
    try:
        integrity = [r[0] for r in db.execute("PRAGMA integrity_check")]
        rows = db.execute("SELECT name, sql FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name").fetchall()
        counts = {n: db.execute(f'SELECT count(*) FROM "{n}"').fetchone()[0] for n, _ in rows}
        strict = sum(1 for _, sql in rows if sql and sql.rstrip().upper().endswith("STRICT"))
        migrations = sorted(r[0] for r in db.execute("SELECT name FROM d1_migrations"))
        return integrity, counts, strict, migrations
    finally:
        db.close()


def main():
    a, b = (snapshot(sqlite_file(d)) for d in sys.argv[1:3])
    bad = []
    for label, snap in (("source", a), ("restored", b)):
        if snap[0] != ["ok"]:
            bad.append(f"integrity_check {label}: {snap[0]}")
    if sorted(a[1]) != sorted(b[1]):
        bad.append(f"tables differ: {sorted(set(a[1]) ^ set(b[1]))}")
    for t in sorted(set(a[1]) & set(b[1])):
        if a[1][t] != b[1][t]:
            bad.append(f"row count {t}: {a[1][t]} != {b[1][t]}")
    if a[2] != b[2]:
        bad.append(f"STRICT tables: {a[2]} != {b[2]}")
    if a[3] != b[3]:
        bad.append(f"d1_migrations differ: {a[3]} != {b[3]}")
    if bad:
        print("\n".join("MISMATCH: " + m for m in bad))
        sys.exit(1)
    print(f"DRILL CHECK OK ({len(a[1])} tables, {a[2]} STRICT, {sum(a[1].values())} rows, {len(a[3])} migrations)")


main()

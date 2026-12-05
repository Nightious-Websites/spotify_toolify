#!/usr/bin/env python3
"""Ordered visible-text freeze over the five built pages (phase 01.1, D-09: no copy changes).

Scope: reads index, remove, privacy, terms and 404 HTML under --dist (default dist/client) and
extracts per page the title, the meta description, then in document order every non-empty
whitespace-collapsed body text run (script/style/template skipped, noscript kept) plus the values of
the attributes alt, aria-label, placeholder, title, data-echo and data-label-loading.
Only --write writes (the baseline JSON); --check is read-only.
    python3 -I scripts/copy-freeze.py --write     # record from an untouched build
    python3 -I scripts/copy-freeze.py --check     # compare, exit 1 on any difference
    python3 -I scripts/copy-freeze.py --check --routes /remove,/privacy,/terms,/404   # compare only these routes
--routes takes a comma list of PAGES keys (default: all five). --write refuses to run with a filter (exit 2):
a partial baseline would silently drop the other routes. --baseline names the JSON (default: the 01.1 baseline).
The four-digit year inside the footer copyright run is normalised so a build after 1 January passes.
"""
import argparse
import json
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = {
    '/': 'index.html',
    '/remove': 'remove/index.html',
    '/privacy': 'privacy/index.html',
    '/terms': 'terms/index.html',
    '/404': '404.html',
}
ATTRS = ('alt', 'aria-label', 'placeholder', 'title', 'data-echo', 'data-label-loading')
SKIP = {'script', 'style', 'template'}
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'}
YEAR = re.compile(r'\b(?:19|20)\d{2}\b')


class Extract(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.items = []
        self.title = ''
        self.desc = ''
        self.in_title = False
        self.in_body = False
        self.skip = 0
        self.stack = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        elif tag == 'meta' and a.get('name') == 'description':
            self.desc = a.get('content') or ''
        elif tag == 'body':
            self.in_body = True
        if self.in_body:
            for k in ATTRS:
                if a.get(k):
                    self.items.append(f'@{k}={" ".join(a[k].split())}')
        if tag in SKIP:
            self.skip += 1
        if tag not in VOID:
            self.stack.append(tag)

    def handle_startendtag(self, tag, attrs):
        # self-closing form: attributes only, no text and no stack push
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag in SKIP and self.skip:
            self.skip -= 1
        if tag in self.stack:
            while self.stack and self.stack.pop() != tag:
                pass

    def handle_data(self, data):
        t = ' '.join(data.split())
        if not t:
            return
        if self.in_title:
            self.title += t
        elif self.in_body and not self.skip:
            if 'footer' in self.stack and ('©' in t or '(c)' in t.lower()):
                t = YEAR.sub('YYYY', t)
            self.items.append(t)


def extract(path):
    p = Extract()
    with open(path, encoding='utf-8') as f:
        p.feed(f.read())
    return [f'@title={p.title}', f'@description={p.desc}'] + p.items


def collect(dist, routes=None):
    out = {}
    for route, rel in PAGES.items():
        if routes is not None and route not in routes:
            continue
        path = os.path.join(dist, rel)
        if not os.path.isfile(path):
            sys.exit(f'missing built page {path} (run npx astro build first)')
        out[route] = extract(path)
    return out


def main():
    ap = argparse.ArgumentParser()
    mode = ap.add_mutually_exclusive_group(required=True)
    mode.add_argument('--write', action='store_true', help='record the baseline')
    mode.add_argument('--check', action='store_true', help='compare against the baseline')
    ap.add_argument('--dist', default=os.path.join(ROOT, 'dist', 'client'))
    ap.add_argument('--baseline', default=os.path.join(
        ROOT, '.planning', 'phases', '01.1-glass-revamp', '01.1-copy-baseline.json'))
    ap.add_argument('--routes', help='comma list of routes to compare (default: all); not allowed with --write')
    args = ap.parse_args()
    routes = None
    if args.routes:
        routes = [r.strip() for r in args.routes.split(',') if r.strip()]
        unknown = [r for r in routes if r not in PAGES]
        if unknown:
            print(f'unknown route(s): {", ".join(unknown)} (known: {", ".join(PAGES)})', file=sys.stderr)
            sys.exit(2)
        if args.write:
            print('--write cannot be combined with --routes: a partial baseline would drop the other routes', file=sys.stderr)
            sys.exit(2)
    cur = collect(args.dist, routes)
    if args.write:
        with open(args.baseline, 'w', encoding='utf-8') as f:
            json.dump(cur, f, indent=2, sort_keys=True, ensure_ascii=False)
            f.write('\n')
        print(f'baseline written: {args.baseline} ({len(cur)} pages, {sum(map(len, cur.values()))} items)')
        return
    with open(args.baseline, encoding='utf-8') as f:
        base = json.load(f)
    bad = 0
    if routes is not None:
        base = {r: v for r, v in base.items() if r in routes}
    for route in sorted(set(base) | set(cur)):
        exp, act = base.get(route), cur.get(route)
        if exp == act:
            continue
        bad += 1
        exp, act = exp or [], act or []
        i = next((k for k in range(min(len(exp), len(act))) if exp[k] != act[k]), min(len(exp), len(act)))
        e = exp[i] if i < len(exp) else '<end of page>'
        a = act[i] if i < len(act) else '<end of page>'
        print(f'DIFF {route}: first differing index {i}\n  expected: {e!r}\n  actual:   {a!r}', file=sys.stderr)
    if bad:
        sys.exit(1)
    print(f'COPY FROZEN OK ({len(cur)} pages, {sum(map(len, cur.values()))} items)')


if __name__ == '__main__':
    main()

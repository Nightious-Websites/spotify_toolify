#!/usr/bin/env python3
"""Crop logo-free texture bands from references/other/ into public/art/ as AVIF + WebP.

Every box sits outside the centred lockup band (y 340-660 on the 1920x1080 sources), so no
logo, wordmark, UI or face reaches public/. Re-check the contact sheet by eye after any change:
    python3 scripts/art-crops.py --sheet .impeccable/review/crops-sheet.jpg
Output names stay neutral (no brand word) so scripts/check-brand.sh stays green.
shortcut: sources are 1920 wide, so widths stop at 1600 (no 2400 upscale); add 2400 if larger masters arrive.
Needs Pillow (WebP) and ffmpeg with libaom-av1 (AVIF). Each output gets its origin embedded with the
Impeccable launcher (AVIF falls back to a .json sidecar) so every shipped raster carries provenance.
"""
import argparse
import glob
import os
import subprocess
import sys
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'references', 'other')
OUT = os.path.join(ROOT, 'public', 'art')
LAUNCHER = os.path.join(ROOT, '.claude', 'skills', 'impeccable', 'scripts', 'impeccable')
WIDTHS = (800, 1600)
TOP = (0, 0, 1920, 330)
BOTTOM = (0, 680, 1920, 1080)
LOCKUP = (340, 660)  # vertical band holding the lockup on every 1920x1080 source

# name -> (source prefix, box)
CROPS = {
    'field-dusk': ('3.Bass-P_', TOP),  # hero top edge
    'field-swirl': ('3.Bass-G_', BOTTOM),  # hero bottom edge
    'field-reverb': ('1.Reverb-G_', BOTTOM),  # step 1
    'field-beat': ('2.Beat-P_', BOTTOM),  # step 2
    'field-echo': ('4.Echo-P_', TOP),  # step 3
    'field-blob': ('2.Beat-G_', TOP),  # receipt header
    'field-tide': ('1.Reverb-P_', BOTTOM),  # privacy band
    'field-glow': ('4.Echo-G_', BOTTOM),  # signup panel edge
    'field-ripple': ('1.Reverb-G_', TOP),  # step 1 bottom edge
    'field-pulse': ('2.Beat-P_', TOP),  # step 2 bottom edge
    'field-drift': ('4.Echo-P_', BOTTOM),  # step 3 bottom edge
}

# Per-file budgets in bytes (plan: LCP <= 200 KB at 1600w, everything else <= 120 KB).
# PRODUCT.md bans the platform's green: the -R source variants carry it, so only -G / -P sources are used.
LCP = 'field-dusk'
BUDGET_LCP = 200_000
BUDGET = 120_000


def source(prefix):
    hits = glob.glob(os.path.join(SRC, prefix + '*.jpg'))
    if len(hits) != 1:
        sys.exit(f'expected one source for {prefix}, found {hits}')
    return hits[0]


def clear_of_lockup(box):
    return box[3] <= LOCKUP[0] or box[1] >= LOCKUP[1]


def crop(name):
    prefix, box = CROPS[name]
    assert clear_of_lockup(box), f'{name} overlaps the lockup band'
    im = Image.open(source(prefix))
    assert im.size == (1920, 1080), f'{name}: unexpected source size {im.size}'
    return im.convert('RGB').crop(box)  # convert() drops EXIF/ICC metadata


def export(name, im):
    for w in WIDTHS:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        base = os.path.join(OUT, f'{name}-{w}')
        r.save(base + '.webp', 'WEBP', quality=72, method=6)
        with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
            r.save(tmp.name)
            subprocess.run(
                ['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-map_metadata', '-1',
                 '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', '18', '-b:v', '0',
                 '-cpu-used', '4', '-pix_fmt', 'yuv444p', base + '.avif'],
                check=True,
            )
        origin = (f'Crop of third-party campaign texture {os.path.basename(source(CROPS[name][0]))} '
                  f'(references/other), box {CROPS[name][1]}, cut by scripts/art-crops.py. '
                  'Accepted pre-launch risk: license or replace before deploy (README, Deploy is held).')
        for ext in ('avif', 'webp'):
            subprocess.run([LAUNCHER, 'embed-prompt', f'{base}.{ext}', '--prompt', origin],
                           check=True, stdout=subprocess.DEVNULL)
            size = os.path.getsize(f'{base}.{ext}')
            cap = BUDGET_LCP if name == LCP else BUDGET
            assert size <= cap, f'{base}.{ext} is {size} B, over {cap}'
            print(f'{os.path.relpath(base, ROOT)}.{ext}\t{r.width}x{r.height}\t{size // 1024} KB')


def sheet(path):
    tiles = [(n, crop(n)) for n in CROPS]
    w = 640
    rows = []
    for n, im in tiles:
        rows.append((n, im.resize((w, round(im.height * w / im.width)))))
    h = sum(r.height + 18 for _, r in rows)
    out = Image.new('RGB', (w, h), 'white')
    from PIL import ImageDraw
    d = ImageDraw.Draw(out)
    y = 0
    for n, r in rows:
        out.paste(r, (0, y))
        d.text((4, y + r.height + 3), f'{n}  <- {CROPS[n][0]}  box {CROPS[n][1]}', fill='black')
        y += r.height + 18
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, quality=85)
    print('sheet', path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sheet', help='write a contact sheet of every crop and exit')
    args = ap.parse_args()
    if args.sheet:
        sheet(args.sheet)
        return
    os.makedirs(OUT, exist_ok=True)
    for name in CROPS:
        export(name, crop(name))


if __name__ == '__main__':
    main()

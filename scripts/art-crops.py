#!/usr/bin/env python3
"""Crop logo-free texture bands from references/other/ into public/art/ as AVIF + WebP.

Every box sits outside the centred lockup band (y 340-660 on the 1920x1080 sources), so no
logo, wordmark, UI or face reaches public/. Re-check the contact sheet by eye after any change:
    python3 scripts/art-crops.py --sheet .impeccable/review/crops-sheet.jpg
Output names stay neutral (no brand word) so scripts/check-brand.sh stays green.
shortcut: sources are 1920 wide, so widths stop at 1600 (no 2400 upscale); add 2400 if larger masters arrive.
Needs Pillow (WebP) and ffmpeg with libaom-av1 (AVIF). Each output gets its origin embedded with the
Impeccable launcher (AVIF falls back to a .json sidecar) so every shipped raster carries provenance.
    python3 scripts/art-crops.py --only ev-cover     # encode just these entries (asserts run first)
    python3 scripts/art-crops.py --manifest          # write src/config/art-manifest.json only
    python3 scripts/art-crops.py --check             # no encoding: re-assert sources, outputs, budgets, provenance, manifest
    python3 scripts/art-crops.py --self-check        # in-memory controls prove the asserts trip
    python3 scripts/art-crops.py --sheet P --width N [--only a,b]   # contact sheet at width N
Entries: folder (under references/), prefix, kind ('single' one box | 'stack' TOP then BOTTOM boxes),
boxes, size (asserted source size), widths, exclude (source row ranges no box may touch),
avoid (source rectangles x0,y0,x1,y1 no box may intersect: logos that row bands can't express).
"""
import argparse
import glob
import hashlib
import json
import os
import subprocess
import sys
import tempfile

from PIL import Image, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'art')
LAUNCHER = os.path.join(ROOT, '.claude', 'skills', 'impeccable', 'scripts', 'impeccable')
TOP = (0, 0, 1920, 330)
BOTTOM = (0, 680, 1920, 1080)
LOCKUP = (340, 660)  # vertical band holding the lockup on every 1920x1080 source
MANIFEST = os.path.join(ROOT, 'src', 'config', 'art-manifest.json')
OVERLAP = 120  # rows shared by the two stack bands (see stack())


def _e(prefix, box, folder='other', kind='single', size=(1920, 1080), widths=(800, 1600), exclude=(LOCKUP,), avoid=()):
    return {'folder': folder, 'prefix': prefix, 'kind': kind, 'boxes': box, 'size': size, 'widths': widths,
            'exclude': exclude, 'avoid': avoid}


GRILLZ = '2026_Wrapped_Static_Logo_Grillz_Tease_Global_Clean_16x9_'
GRILLZ_4X5 = GRILLZ.replace('16x9', '4x5')
GRILLZ_1X1 = GRILLZ.replace('16x9', '1x1')
BEANIE_9X16 = '2026_Wrapped_Static_Logo_Beanie_Tease_Global_Clean_9x16_'
BEANIE_1X1 = BEANIE_9X16.replace('9x16', '1x1')


# name -> entry. The 01.2 Dark editorial set plus five Wave B spares and the q4k swirl crops (ev-close retired, D-14 opened).
CROPS = {
    'ev-cover': _e(GRILLZ, (560, 430, 1580, 1705), folder='miscimages', size=(3840, 2160), widths=(600, 1020),
                   exclude=(), avoid=((1580, 780, 2260, 1440),)),  # avoid = the logo disc and its bezel
    'ev-step1': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_9x16_', (0, 40, 800, 640), folder='miscimages',
                   size=(2160, 3840), widths=(400, 800), exclude=(), avoid=((250, 1300, 1500, 2400),)),  # melon mark
    'ev-step2': _e('26W_Audiobooks_02_Books_', (440, 175, 912, 529), folder='listener_experience', size=(913, 1974),
                   widths=(400, 472), exclude=((0, 135), (680, 1974)), avoid=((70, 430, 440, 1200),)),  # status icons, book covers
    'ev-step3': _e('Pink_2026Wrapped_', (900, 0, 1340, 330), widths=(440,)),
    'ev-exhibit': _e('2026-Expressive-Logo-BTS-Clean-4x5_', (0, 0, 900, 900), folder='miscimages', size=(2160, 2700),
                     widths=(450, 900), exclude=(), avoid=((440, 900, 1660, 2120), (1580, 0, 2160, 980))),  # beanie mark, hand
    'ev-tile-a': _e('V3_Creators_Purple_', (1180, 830, 1680, 1080), widths=(400, 500), exclude=((250, 825),)),  # two-line lockup
    # Wave B fix batch (plan 14): re-cut from the lower swirl of the Audiobooks intro card (a region sw-iris-top does not use), 3:4 like the gems plate.
    'ev-tile-d': _e('26W_Audiobooks_01', (160, 1350, 616, 1958), folder='listener_experience', size=(913, 1974),
                    widths=(456,), exclude=((0, 170), (880, 1180)), avoid=((0, 1700, 150, 1974),)),  # icons, headline text, Next button (x 40-155 at most)
    'ev-tile-e': _e('4.Echo-P_', (1300, 0, 1630, 330), widths=(330,)),
    'ev-spare': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_16x9_', (100, 0, 1700, 470), folder='miscimages',
                   size=(3840, 2160), widths=(800, 1600), exclude=(), avoid=((0, 470, 2400, 1100), (1100, 600, 3000, 2160))),  # arm, hand, melon
    # sketch 002 critiques (research/05, ev2 section): real-subject photos replace five look-alike gradients.
    'ev2-step3': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_1x1_', (1180, 1440, 1980, 2040), folder='miscimages',
                    size=(2160, 2160), widths=(400, 800), exclude=(),
                    avoid=((600, 500, 1560, 1440), (0, 1380, 1000, 2160))),  # melon mark, lower hand
    'ev2-tile-a': _e('PR_WrappedParty_OUTRO_', (1200, 1125, 1820, 1435), folder='wrapped_party', size=(3840, 2160),
                     widths=(400, 620), exclude=((0, 1000), (1470, 2160)),
                     avoid=((330, 290, 1150, 1880), (1960, 290, 2720, 1880))),  # card text rows, phones 1 and 3
    'ev2-tile-b': _e('2026_Wrapped_Static_Logo_Ashtray_Tease_Global_Clean_16x9_', (3080, 220, 3740, 1540),
                     folder='miscimages', size=(3840, 2160), widths=(400, 660), exclude=(),
                     avoid=((1440, 620, 2400, 1620), (1950, 0, 3060, 560))),  # ashtray mark, hand
    'ev2-tile-d': _e('PR_WrappedParty_SUPERLATIVES_', (2795, 1010, 3225, 1235), folder='wrapped_party',
                     size=(3840, 2160), widths=(430,), exclude=((0, 900), (1380, 2160)),
                     avoid=((3226, 960, 3520, 1260), (1960, 290, 2720, 1880))),  # clock numerals + glyph charm, phone 3
    'ev2-tile-e': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_4x5_', (0, 790, 420, 1210), folder='miscimages',
                     size=(2160, 2700), widths=(420,), exclude=(),
                     avoid=((430, 700, 1500, 1200), (600, 870, 1560, 1800))),  # hand and forearm, melon mark
    # D-14 opened (quick 261205-q4k): iridescent swirl crops from the Wrapped campaign art, alongside the photo crops.
    'sw-ink': _e('26W_MinsListened_01', (0, 1300, 776, 1672), folder='listener_experience', size=(777, 1680),
                 widths=(480, 776), exclude=((0, 150), (480, 1300))),  # status icons, then the Nice / number / label text
    'sw-iris-top': _e('26W_Audiobooks_01', (0, 170, 912, 740), folder='listener_experience', size=(913, 1974),
                      widths=(480,), exclude=((0, 170), (740, 1974))),  # icons above, text rows below; card use only
    'sw-dusk': _e('Blue_2026Wrapped_', (480, 0, 1120, 330), widths=(480, 640)),  # TOP rows only: clear of the lockup band
    'sw-reverb': _e('1.Reverb-P_', (0, 0, 640, 330), widths=(480, 640)),  # TOP rows only: clear of the lockup band
    'sw-echo': _e('4.Echo-P_', (1200, 0, 1840, 330), widths=(480, 640)),  # TOP rows only: Exhibit opener card (replaced ev-tile-d, flat and muddy on render)
    'sw-pearl': _e('3.Bass-P_', BOTTOM, widths=(1600,)),  # full-bleed band, 1920 source; BOTTOM clears the lockup band
    'sw-ember': _e('Pink_2026Wrapped_', BOTTOM, widths=(1600,)),  # full-bleed band, 1920 source
    # Wave B (plan 10, research/07): /remove, /privacy, /terms and 404. Photos where the pool has one;
    # the two plates marked swirl are cut from the iridescent story-card art, clear of every sw-* region.
    'ev3-remove': _e(GRILLZ_4X5, (0, 1000, 870, 2160), folder='miscimages', size=(2160, 2700), widths=(480, 640),
                     exclude=(), avoid=((880, 1040, 1360, 1700),)),  # logo disc
    'ev3-privacy': _e(BEANIE_9X16, (100, 600, 1340, 1013), folder='miscimages', size=(2160, 3840), widths=(640, 960),
                      exclude=(), avoid=((450, 1500, 1600, 2700), (1550, 640, 2160, 1500))),  # beanie mark, hand
    'ev3-terms-a': _e('26W_Audiobooks_01', (160, 1470, 890, 1713), folder='listener_experience', size=(913, 1974),
                      widths=(480, 730), exclude=((0, 170), (880, 1180), (1740, 1974))),  # swirl: icons, headline text, Next button
    'ev3-terms-b': _e(BEANIE_1X1, (0, 1260, 400, 1660), folder='miscimages', size=(2160, 2160), widths=(400,),
                      exclude=(), avoid=((504, 684, 1584, 1800),)),  # beanie mark
    'ev3-404-a': _e('2026_wrapped_ooh_melon_tease_global_nashville9001_', (0, 0, 225, 300), folder='miscimages',
                    size=(1056, 1120), widths=(225,), exclude=(), avoid=((250, 270, 690, 430),)),  # hand
    'ev3-404-b': _e('2.Beat-P_', (520, 0, 850, 330), widths=(330,)),  # swirl: TOP rows only, clear of the lockup band
    'ev3-404-c': _e(GRILLZ_1X1, (0, 1180, 700, 1900), folder='miscimages', size=(2160, 2160), widths=(480, 640),
                    exclude=(), avoid=((810, 720, 1390, 1390), (0, 1900, 2160, 2160))),  # logo disc, skin
}

# Per-file budgets in bytes (plan: LCP <= 200 KB at 1600w, everything else <= 120 KB).
# PRODUCT.md bans the platform's green: the -R source variants carry it, so only -G / -P sources are used.
LCP = 'ev-cover'
HOME = ('ev-cover', 'ev2-tile-b', 'ev2-tile-a', 'ev-step1', 'ev-step2', 'ev2-step3', 'ev2-tile-e', 'ev2-tile-d', 'ev-exhibit',
        'sw-pearl', 'sw-ember', 'sw-ink', 'sw-iris-top', 'sw-dusk', 'sw-reverb', 'sw-echo')  # 16: ev-tile-c retired (D-23)
BUDGET_HOME = 350_000  # sum of the largest-width AVIFs of the 16 home crops (UI-SPEC gates Wave A)
BUDGET_LCP = 200_000
BUDGET = 120_000
BUDGET_EV3 = 60_000  # per file, Wave B crops (UI-SPEC Wave B)
BUDGET_ROUTE = 150_000  # per route: sum of the largest-width AVIFs it renders, reused ev- crops included
# Wave B routes -> the crops each renders (research/07-wave-b-art.md).
ROUTE_ART = {
    '/remove': ('ev-spare', 'ev3-remove', 'ev-tile-d'),
    '/privacy': ('ev3-privacy', 'ev-step3', 'ev-tile-e'),
    '/terms': ('ev3-terms-a', 'ev-tile-a', 'ev3-terms-b'),
    '/404': ('ev3-404-a', 'ev3-404-b', 'ev3-404-c'),
    '/finder/sign-in': ('ev-exhibit', 'ev2-tile-a', 'sw-echo'),  # 02-03: all three are existing CROPS entries
    '/finder': ('ev-cover', 'sw-reverb', 'sw-ink', 'sw-iris-top', 'sw-dusk', 'sw-ember'),  # 02-22: signed-out preview; 108 KB of the 150 KB route budget
}
GREEN_MAX = 0.015
DARK_L = 40  # luma below this counts as dark
DARK_MAX = 0.35  # Wave B crops: at most this share of dark pixels, so a plate never reads as an image that failed to load
ROUTED = {n for names in ROUTE_ART.values() for n in names}


def cap_for(name):
    return BUDGET_LCP if name == LCP else BUDGET_EV3 if name.startswith('ev3-') else BUDGET


def source(entry):
    d = os.path.join(ROOT, 'references', entry['folder'])
    hits = [h for h in glob.glob(os.path.join(glob.escape(d), glob.escape(entry['prefix']) + '*'))
            if h.lower().endswith(('.jpg', '.png'))]
    if len(hits) != 1:
        sys.exit(f"expected one source for {entry['folder']}/{entry['prefix']}, found {hits}")
    return hits[0]


def source_id(path):
    """Sanitised provenance id: folder plus first 8 hex of the sha1 of the file bytes (never the basename)."""
    with open(path, 'rb') as f:
        return f"{os.path.basename(os.path.dirname(path))}-{hashlib.sha1(f.read()).hexdigest()[:8]}"


def touches(box, band):
    return box[1] < band[1] and box[3] > band[0]


def assert_clear(name, box, exclude):
    for band in exclude:
        assert not touches(box, band), f'{name}: box {box} touches exclude rows {band}'


def assert_avoids(name, box, avoid):
    for r in avoid:
        assert box[2] <= r[0] or box[0] >= r[2] or box[3] <= r[1] or box[1] >= r[3], \
            f'{name}: box {box} intersects avoid rect {r}'


def assert_opaque(name, im, box):
    """Rounded phone screenshots carry transparent corners; a box must sit fully inside the opaque area."""
    if 'A' in im.getbands():
        lo = im.getchannel('A').crop(box).getextrema()[0]
        assert lo == 255, f'{name}: transparent pixel (alpha {lo}) inside box {box}'


def box_list(entry):
    return list(entry['boxes']) if entry['kind'] == 'stack' else [entry['boxes']]


def stack(top, bot, ov=OVERLAP, blur=14, win=100):
    """TOP over BOTTOM: linear ramp over `ov` rows plus a Gaussian blur around the seam (soft fold)."""
    w = top.width
    out = Image.new('RGB', (w, top.height + bot.height - ov))
    out.paste(top.crop((0, 0, w, top.height - ov)), (0, 0))
    ramp = Image.linear_gradient('L').resize((w, ov))  # 0 top .. 255 bottom
    seam = Image.composite(bot.crop((0, 0, w, ov)), top.crop((0, top.height - ov, w, top.height)), ramp)
    out.paste(seam, (0, top.height - ov))
    out.paste(bot.crop((0, ov, w, bot.height)), (0, top.height))
    if blur:
        y0 = top.height - ov // 2
        a, b = max(0, y0 - win), min(out.height, y0 + win)
        band = out.crop((0, a, w, b)).filter(ImageFilter.GaussianBlur(blur))
        mask = Image.new('L', (w, b - a))
        for y in range(b - a):
            mask.paste(int(255 * (1 - abs(2 * y / (b - a - 1) - 1))), (0, y, w, y + 1))
        out.paste(band, (0, a), mask)
    return out


def green_share(im, lo=89, hi=113):
    """Share of pixels with hue 125-160 deg (PIL 89-113), S > .45, V > .35 at quarter resolution (D-07)."""
    q = im.resize((max(1, im.width // 4), max(1, im.height // 4))).convert('HSV')
    H, S, V = q.split()
    m = lambda b, lo, hi: b.point(lambda v: 255 if lo <= v <= hi else 0)
    g = ImageChops.multiply(ImageChops.multiply(m(H, lo, hi), m(S, 115, 255)), m(V, 90, 255))
    return g.histogram()[255] / (q.width * q.height)


def dark_share(im, lim=DARK_L):
    """Share of pixels with luma below `lim` (quarter resolution)."""
    h = im.resize((max(1, im.width // 4), max(1, im.height // 4))).convert('L').histogram()
    return sum(h[:lim]) / sum(h)


def assert_lit(name, im):
    d = dark_share(im)
    assert d <= DARK_MAX, f'{name}: {d:.0%} of pixels below L{DARK_L}, over {DARK_MAX:.0%} (a dead plate)'


def crop(name):
    e = CROPS[name]
    bs = box_list(e)
    for b in bs:
        assert_clear(name, b, e['exclude'])
        assert_avoids(name, b, e['avoid'])
    im = Image.open(source(e))
    assert im.size == e['size'], f"{name}: unexpected source size {im.size}"
    for b in bs:
        assert_opaque(name, im, b)
    im = im.convert('RGB')  # drops EXIF/ICC metadata
    out = stack(im.crop(bs[0]), im.crop(bs[1])) if e['kind'] == 'stack' else im.crop(bs[0])
    g = green_share(out)
    print(f'{name}\tgreen share {g:.4%}\tolive share {green_share(out, 43, 88):.4%}')
    assert g <= GREEN_MAX, f'{name}: green share {g:.2%} over {GREEN_MAX:.1%}'
    if name in ROUTED:
        assert_lit(name, out)
    return out


def out_size(entry):
    """(width, height) of the stitched crop at source scale."""
    bs = box_list(entry)
    w = bs[0][2] - bs[0][0]
    h = sum(b[3] - b[1] for b in bs) - (OVERLAP if entry['kind'] == 'stack' else 0)
    return w, h


def manifest_text():
    """name -> {widths, width, height} at the largest width, in CROPS order."""
    m = {}
    for name, e in CROPS.items():
        w, h = out_size(e)
        big = max(e['widths'])
        m[name] = {'widths': list(e['widths']), 'width': big, 'height': round(h * big / w)}
    return json.dumps(m, indent=2) + '\n'


def write_manifest():
    """Temp file + os.replace (atomic)."""
    fd, tmp = tempfile.mkstemp(dir=os.path.dirname(MANIFEST), suffix='.tmp')
    try:
        with os.fdopen(fd, 'w') as f:
            f.write(manifest_text())
        os.replace(tmp, MANIFEST)
    except BaseException:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise
    print('manifest', os.path.relpath(MANIFEST, ROOT))


def export(name, im):
    e = CROPS[name]
    crf, pix, q = '28', 'yuv420p', 60
    sid = source_id(source(e))
    origin = (f"Crop of third-party campaign texture {sid} (references/{e['folder']}), box {e['boxes']}, "
              'cut by scripts/art-crops.py. '
              'Accepted pre-launch risk: license or replace before deploy (README, Deploy is held).')
    big_avif = 0
    for w in e['widths']:
        r = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        base = os.path.join(OUT, f'{name}-{w}')
        r.save(base + '.webp', 'WEBP', quality=q, method=6)
        with tempfile.NamedTemporaryFile(suffix='.png') as tmp:
            r.save(tmp.name)
            subprocess.run(
                ['ffmpeg', '-v', 'error', '-y', '-i', tmp.name, '-map_metadata', '-1',
                 '-c:v', 'libaom-av1', '-still-picture', '1', '-crf', crf, '-b:v', '0',
                 '-cpu-used', '4', '-pix_fmt', pix, base + '.avif'],
                check=True,
            )
        for ext in ('avif', 'webp'):
            subprocess.run([LAUNCHER, 'embed-prompt', f'{base}.{ext}', '--prompt', origin],
                           check=True, stdout=subprocess.DEVNULL)
            size = os.path.getsize(f'{base}.{ext}')
            cap = cap_for(name)
            assert size <= cap, f'{base}.{ext} is {size} B, over {cap}'
            print(f'{os.path.relpath(base, ROOT)}.{ext}\t{r.width}x{r.height}\t{size // 1024} KB')
            if ext == 'avif' and w == max(e['widths']):
                big_avif = size
    return big_avif


def largest_avif(name):
    return os.path.join(OUT, f"{name}-{max(CROPS[name]['widths'])}.avif")


def home_sum():
    """Bytes of the largest-width AVIF of every HOME entry that exists on disk, and that entry count."""
    paths = [largest_avif(n) for n in HOME if n in CROPS]
    return sum(os.path.getsize(p) for p in paths if os.path.exists(p)), len(paths)


def route_fails(routes=None, size=None):
    """Per-route largest-AVIF sums over BUDGET_ROUTE, and route entries with no CROPS entry."""
    routes = ROUTE_ART if routes is None else routes
    size = size or (lambda n: os.path.getsize(largest_avif(n)) if os.path.exists(largest_avif(n)) else 0)
    fails = []
    for r, names in routes.items():
        fails += [f'route {r}: {n} has no CROPS entry' for n in names if n not in CROPS]
        total = sum(size(n) for n in names if n in CROPS)
        if total > BUDGET_ROUTE:
            fails.append(f'route {r} largest-AVIF sum {total} B over {BUDGET_ROUTE}')
    return fails


def orphans(out=OUT):
    """Files in `out` that no CROPS entry and width expects (a pruned crop must not linger and ship)."""
    want = {f'{n}-{w}.{ext}{suf}' for n, e in CROPS.items() for w in e['widths']
            for ext in ('avif', 'webp') for suf in ('', '.json')}
    return sorted(set(os.listdir(out)) - want)


def check():
    fails = [f'{n}: home backdrop has no CROPS entry' for n in HOME if n not in CROPS]
    for name, e in CROPS.items():
        try:
            crop(name)
        except AssertionError as err:
            fails.append(str(err))
            continue
        sid, prefix = source_id(source(e)), e['prefix']
        for w in e['widths']:
            for ext in ('avif', 'webp'):
                f = os.path.join(OUT, f'{name}-{w}.{ext}')
                rel = os.path.relpath(f, ROOT)
                if not os.path.exists(f):
                    fails.append(f'{rel}: missing')
                    continue
                cap = cap_for(name)
                if os.path.getsize(f) > cap:
                    fails.append(f'{rel}: {os.path.getsize(f)} B over {cap}')
                if not os.path.exists(f + '.json'):
                    fails.append(f'{rel}.json: sidecar missing')
                else:
                    text = open(f + '.json').read()
                    if sid not in text or prefix in text:
                        fails.append(f'{rel}.json: provenance is not the sanitised id {sid}')
    fails += [f'public/art/{f}: orphan (no CROPS entry or width)' for f in orphans()]
    total, _ = home_sum()
    if total > BUDGET_HOME:
        fails.append(f'home largest-AVIF sum {total} B over {BUDGET_HOME}')
    fails += route_fails()
    if not os.path.exists(MANIFEST) or open(MANIFEST).read() != manifest_text():
        fails.append('art-manifest.json differs from the computed manifest (run --manifest)')
    if fails:
        sys.exit('\n'.join(f'FAIL: {f}' for f in fails))
    print(f'CROPS OK ({len(CROPS)} entries, {total // 1024} KB largest AVIFs)')


def sheet(path, width, names):
    from PIL import ImageDraw
    rows = [(n, (lambda im: im.resize((width, round(im.height * width / im.width))))(crop(n))) for n in names]
    out = Image.new('RGB', (width, sum(r.height + 18 for _, r in rows)), 'white')
    d = ImageDraw.Draw(out)
    y = 0
    for n, r in rows:
        e = CROPS[n]
        out.paste(r, (0, y))
        d.text((4, y + r.height + 3), f"{n}  <- {e['folder']}/{e['prefix']}  box {e['boxes']}", fill='black')
        y += r.height + 18
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out.save(path, quality=85)
    print('sheet', path)


def trips(fn):
    try:
        fn()
    except AssertionError:
        return True
    return False


def selfcheck():
    """In-memory controls: each assert must trip on its bad input and pass on a good one."""
    assert green_share(Image.new('RGB', (64, 64), (40, 200, 80))) > 0.9, 'green control not detected'
    assert green_share(Image.new('RGB', (64, 64), (120, 120, 120))) == 0, 'grey control flagged'
    assert trips(lambda: assert_lit('ctl', Image.new('RGB', (64, 64), (8, 8, 8)))), 'dead plate control did not trip'
    assert not trips(lambda: assert_lit('ctl', Image.new('RGB', (64, 64), (120, 120, 120)))), 'lit plate tripped the dark assert'
    assert trips(lambda: assert_clear('ctl', (0, 300, 100, 400), (LOCKUP,))), 'exclude band control did not trip'
    assert not trips(lambda: assert_clear('ctl', (0, 0, 100, 330), (LOCKUP,))), 'clean box tripped the exclude band'
    assert trips(lambda: assert_avoids('ctl', (0, 0, 100, 100), ((50, 50, 200, 200),))), 'avoid rect control did not trip'
    assert not trips(lambda: assert_avoids('ctl', (0, 0, 50, 100), ((50, 50, 200, 200),))), 'adjacent box tripped avoid'
    hole = Image.new('RGBA', (64, 64), (0, 0, 0, 255))
    hole.putpixel((10, 10), (0, 0, 0, 0))
    assert trips(lambda: assert_opaque('ctl', hole, (0, 0, 64, 64))), 'transparent pixel control did not trip'
    assert not trips(lambda: assert_opaque('ctl', hole, (20, 20, 64, 64))), 'opaque box tripped the opacity assert'
    assert route_fails({'/ctl': ('ev-cover',)}, size=lambda n: BUDGET_ROUTE + 1) == [
        f'route /ctl largest-AVIF sum {BUDGET_ROUTE + 1} B over {BUDGET_ROUTE}'], 'over-budget route control did not trip'
    assert route_fails({'/ctl': ('ev-cover',)}, size=lambda n: BUDGET_ROUTE) == [], 'in-budget route tripped'
    assert route_fails({'/ctl': ('zz-none',)}, size=lambda n: 0) == ['route /ctl: zz-none has no CROPS entry'], \
        'unknown route crop control did not trip'
    with tempfile.TemporaryDirectory() as tmp:
        first = next(iter(CROPS))
        w = CROPS[first]['widths'][0]
        for f in (f'{first}-{w}.avif', 'zz-stray-1.avif'):
            open(os.path.join(tmp, f), 'wb').close()
        assert orphans(out=tmp) == ['zz-stray-1.avif'], 'orphan control did not report exactly the stray file'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--sheet', help='write a contact sheet of the selected crops and exit')
    ap.add_argument('--width', type=int, default=1440, help='contact sheet width (default 1440)')
    ap.add_argument('--only', help='comma-separated entry names to encode (or to put on the sheet)')
    ap.add_argument('--manifest', action='store_true', help='write the manifest only and exit')
    ap.add_argument('--check', action='store_true', help='re-assert everything without encoding')
    ap.add_argument('--self-check', action='store_true', help='run the in-memory assert controls and exit')
    args = ap.parse_args()
    selfcheck()
    if args.self_check:
        print('SELF-CHECK OK')
        return
    names = args.only.split(',') if args.only else list(CROPS)
    unknown = [n for n in names if n not in CROPS]
    if unknown:
        sys.exit(f'unknown crop name(s): {unknown}')
    if args.check:
        check()
        return
    if args.sheet:
        sheet(args.sheet, args.width, names)
        return
    if args.manifest:
        write_manifest()
        return
    images = {n: crop(n) for n in names}  # every source resolved and every assert run before the first encode
    os.makedirs(OUT, exist_ok=True)
    for n in names:
        export(n, images[n])
    total, _ = home_sum()
    print(f'home largest-width AVIF sum: {total // 1024} KB')
    assert total <= BUDGET_HOME, f'home largest-AVIF sum {total} B over {BUDGET_HOME}'
    for r, names in ROUTE_ART.items():
        print(f'route {r}\t' + ' + '.join(f'{n} {os.path.getsize(largest_avif(n)) // 1024} KB' for n in names
                                          if os.path.exists(largest_avif(n))))
    assert not (f := route_fails()), f
    write_manifest()


if __name__ == '__main__':
    main()

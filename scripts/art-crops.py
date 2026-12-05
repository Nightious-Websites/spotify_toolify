#!/usr/bin/env python3
"""Crop logo-free texture bands from references/other/ into public/art/ as AVIF + WebP.

Every box sits outside the centred lockup band (y 340-660 on the 1920x1080 sources), so no
logo, wordmark, UI or face reaches public/. Re-check the contact sheet by eye after any change:
    python3 scripts/art-crops.py --sheet .impeccable/review/crops-sheet.jpg
Output names stay neutral (no brand word) so scripts/check-brand.sh stays green.
shortcut: sources are 1920 wide, so widths stop at 1600 (no 2400 upscale); add 2400 if larger masters arrive.
Needs Pillow (WebP) and ffmpeg with libaom-av1 (AVIF). Each output gets its origin embedded with the
Impeccable launcher (AVIF falls back to a .json sidecar) so every shipped raster carries provenance.
    python3 scripts/art-crops.py --only bd-hero      # encode just these entries (asserts run first)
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


# Beanie 16x9 clean master (3840x2160): the beanie IS the platform mark, plus two hands. Boxes must clear all three.
BEANIE = '2026_Wrapped_Static_Logo_Beanie_Tease_Global_Clean_16x9_'
BEANIE_AVOID = ((1300, 650, 2420, 1860), (1728, 1426, 2743, 2160), (2450, 0, 3180, 710))
GRILLZ = '2026_Wrapped_Static_Logo_Grillz_Tease_Global_Clean_16x9_'
MINS00 = '26W_MinsListened_00_Intro_'


# name -> entry. Every entry is a bd-* backdrop (encoded small, it sits behind blur).
CROPS = {
    'bd-hero': _e('3.Bass-P_', (TOP, BOTTOM), kind='stack'),  # hero backdrop (all -P)
    # Wave A home backdrops (UI-SPEC table). Listener PNG boxes are inset 1px where the phone corners are rounded.
    'bd-step1': _e('26W_Audiobooks_01_Intro_', (0, 170, 912, 740), folder='listener_experience',
                   size=(913, 1974), widths=(800, 1200), exclude=((0, 170),)),
    'bd-step2': _e('26W_MinsListened_04_Stupendous_', (1, 1200, 776, 1679), folder='listener_experience',
                   size=(777, 1680), widths=(800, 1200), exclude=((0, 1200),)),
    'bd-step3': _e('Blue_2026Wrapped_', ((0, 0, 1920, 330), (0, 690, 1920, 1080)), kind='stack',
                   widths=(800, 1200, 1600)),
    'bd-ticker': _e('Pink_2026Wrapped_', (0, 680, 1920, 1080), widths=(800, 1200, 1600)),
    'bd-receipt': _e('2.Beat-G_', (TOP, BOTTOM), kind='stack', widths=(800, 1200, 1600)),
    # Narrow 960-wide stack at x 192-1152: the sage-richest slice of the plate (18% sage vs 12% full width,
    # butter 3.5% vs 6.4%). No source region is sage-dominant (all -P/-G plates peak near 18%), so this is the most sage-led cut.
    'bd-trust': _e('1.Reverb-P_', ((192, 0, 1152, 330), (192, 680, 1152, 1080)), kind='stack', widths=(800, 960)),
    'bd-signup': _e('4.Echo-G_', (TOP, BOTTOM), kind='stack', widths=(800, 1200, 1600)),
    # 01.2 direction sketches (research/01-03). Prune the losing directions' entries after the owner picks.
    # Dark editorial: framed cover plates.
    'ed-cover': _e(BEANIE, (0, 0, 1200, 1500), folder='miscimages', size=(3840, 2160), widths=(600, 1200),
                   exclude=(), avoid=BEANIE_AVOID),
    'ed-step-toile': _e(BEANIE, (950, 0, 1590, 480), folder='miscimages', size=(3840, 2160), widths=(400, 640),
                        exclude=(), avoid=BEANIE_AVOID),
    'ed-step-bloom': _e('2.Beat-P_', (380, 0, 820, 330), widths=(440,)),
    # Every swirl but MinsListened_00 carries platform green; the duotone is CSS on top of this green-free crop.
    'ed-step-swirl': _e(MINS00, (1, 145, 576, 470), folder='listener_experience', size=(777, 1680),
                        widths=(400, 575), exclude=((0, 145), (560, 1680))),
    'ed-quote': _e(BEANIE, (3190, 640, 3840, 1260), folder='miscimages', size=(3840, 2160), widths=(400, 650),
                   exclude=(), avoid=BEANIE_AVOID),
    'ed-close-ink': _e('4.Echo-P_', (0, 0, 900, 330), widths=(450, 900)),
    # Ambient canvas: one fixed page field plus two small accents.
    'am-field': _e(MINS00, ((1, 145, 776, 470), (1, 1100, 776, 1470)), folder='listener_experience', kind='stack',
                   size=(777, 1680), widths=(800, 1200), exclude=((0, 145), (560, 1000), (1475, 1680))),
    'am-arc': _e('Pink_2026Wrapped_', (760, 40, 1760, 160), widths=(600, 1000)),
    'am-gems': _e(GRILLZ, (1680, 1500, 2260, 2140), folder='miscimages', size=(3840, 2160), widths=(400, 580),
                  exclude=((827, 1393),)),
    # Bento board: art inside tiles only.
    'bn-hero': _e('4.Echo-P_', ((960, 0, 1920, 330), (960, 680, 1920, 1080)), kind='stack', widths=(480, 960)),
    'bn-clues': _e(BEANIE, (40, 40, 1240, 1240), folder='miscimages', size=(3840, 2160), widths=(400, 800),
                   exclude=(), avoid=BEANIE_AVOID),
    'bn-connect': _e('Blue_2026Wrapped_', ((1200, 0, 1920, 330), (1200, 680, 1920, 1080)), kind='stack',
                     widths=(360, 720)),
    'bn-receipt': _e(MINS00, (160, 1170, 776, 1678), folder='listener_experience', size=(777, 1680),
                     widths=(400, 616), exclude=((0, 150), (480, 1100))),
    'bn-overlap': _e('Pink_2026Wrapped_', (480, 0, 1440, 330), widths=(480, 960)),
    'bn-signup': _e('3.Bass-P_', (1100, 680, 1920, 1080), widths=(400, 820)),
    # 01.2 Dark editorial art set (research/05): 12 crops, 12 different source files, 9 families.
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
    'ev-tile-b': _e('PR_WrappedParty_QUIZ_', (0, 0, 720, 1440), folder='wrapped_party', size=(3840, 2160),
                    widths=(400, 560), exclude=(), avoid=((720, 280, 3110, 1880), (3560, 40, 3820, 290))),  # phones, logo
    'ev-tile-c': _e('2026_Wrapped_Static_Logo_Ashtray_Tease_Global_Clean_1x1_653', (1580, 680, 2160, 1260),
                    folder='miscimages', size=(2160, 2160), widths=(400, 580), exclude=(),
                    avoid=((580, 520, 1570, 1520), (1150, 0, 2160, 610))),  # ashtray mark, sunglasses
    'ev-tile-d': _e('26W_Genre_04_LatinTrap_', (300, 160, 780, 400), folder='listener_experience', size=(913, 1974),
                    widths=(480,), exclude=((0, 158), (400, 1974))),  # track pill above, genre list below
    'ev-tile-e': _e('4.Echo-P_', (1300, 0, 1630, 330), widths=(330,)),
    'ev-close': _e('2.Beat-P_', ((300, 0, 1620, 330), (300, 680, 1620, 1080)), kind='stack', widths=(800, 1320)),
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
}

# Per-file budgets in bytes (plan: LCP <= 200 KB at 1600w, everything else <= 120 KB).
# PRODUCT.md bans the platform's green: the -R source variants carry it, so only -G / -P sources are used.
LCP = 'bd-hero'
HOME = ('bd-hero', 'bd-step1', 'bd-step2', 'bd-step3', 'bd-ticker', 'bd-receipt', 'bd-trust', 'bd-signup')
BUDGET_HOME = 350_000  # sum of the largest-width AVIFs of the home backdrops (UI-SPEC gates Wave A)
BUDGET_LCP = 200_000
BUDGET = 120_000
GREEN_MAX = 0.015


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
            cap = BUDGET_LCP if name == LCP else BUDGET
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
                cap = BUDGET_LCP if name == LCP else BUDGET
                if os.path.getsize(f) > cap:
                    fails.append(f'{rel}: {os.path.getsize(f)} B over {cap}')
                if not os.path.exists(f + '.json'):
                    fails.append(f'{rel}.json: sidecar missing')
                else:
                    text = open(f + '.json').read()
                    if sid not in text or prefix in text:
                        fails.append(f'{rel}.json: provenance is not the sanitised id {sid}')
    total, _ = home_sum()
    if total > BUDGET_HOME:
        fails.append(f'home largest-AVIF sum {total} B over {BUDGET_HOME}')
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
    assert trips(lambda: assert_clear('ctl', (0, 300, 100, 400), (LOCKUP,))), 'exclude band control did not trip'
    assert not trips(lambda: assert_clear('ctl', (0, 0, 100, 330), (LOCKUP,))), 'clean box tripped the exclude band'
    assert trips(lambda: assert_avoids('ctl', (0, 0, 100, 100), ((50, 50, 200, 200),))), 'avoid rect control did not trip'
    assert not trips(lambda: assert_avoids('ctl', (0, 0, 50, 100), ((50, 50, 200, 200),))), 'adjacent box tripped avoid'
    hole = Image.new('RGBA', (64, 64), (0, 0, 0, 255))
    hole.putpixel((10, 10), (0, 0, 0, 0))
    assert trips(lambda: assert_opaque('ctl', hole, (0, 0, 64, 64))), 'transparent pixel control did not trip'
    assert not trips(lambda: assert_opaque('ctl', hole, (20, 20, 64, 64))), 'opaque box tripped the opacity assert'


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
    write_manifest()


if __name__ == '__main__':
    main()

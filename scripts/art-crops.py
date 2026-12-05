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
boxes, size (asserted source size), widths, exclude (source row ranges no box may touch). bd-* entries encode small (behind blur); field-* stay as-is
until Plan 05 deletes them.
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


def _e(prefix, box, folder='other', kind='single', size=(1920, 1080), widths=(800, 1600), exclude=(LOCKUP,)):
    return {'folder': folder, 'prefix': prefix, 'kind': kind, 'boxes': box, 'size': size, 'widths': widths,
            'exclude': exclude}


# name -> entry. The field-* entries stay only so the manifest covers every name the page still uses.
CROPS = {
    'field-dusk': _e('3.Bass-P_', TOP),  # hero top edge
    'field-swirl': _e('3.Bass-G_', BOTTOM),  # hero bottom edge
    'field-reverb': _e('1.Reverb-G_', BOTTOM),  # step 1
    'field-beat': _e('2.Beat-P_', BOTTOM),  # step 2
    'field-echo': _e('4.Echo-P_', TOP),  # step 3
    'field-blob': _e('2.Beat-G_', TOP),  # receipt header
    'field-tide': _e('1.Reverb-P_', BOTTOM),  # privacy band
    'field-glow': _e('4.Echo-G_', BOTTOM),  # signup panel edge
    'field-ripple': _e('1.Reverb-G_', TOP),  # step 1 bottom edge
    'field-pulse': _e('2.Beat-P_', TOP),  # step 2 bottom edge
    'field-drift': _e('4.Echo-P_', BOTTOM),  # step 3 bottom edge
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
    'bd-trust': _e('1.Reverb-P_', (TOP, BOTTOM), kind='stack', widths=(800, 1200, 1600)),
    'bd-signup': _e('4.Echo-G_', (TOP, BOTTOM), kind='stack', widths=(800, 1200, 1600)),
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
    im = Image.open(source(e))
    assert im.size == e['size'], f"{name}: unexpected source size {im.size}"
    for b in bs:
        assert_opaque(name, im, b)
    im = im.convert('RGB')  # drops EXIF/ICC metadata
    out = stack(im.crop(bs[0]), im.crop(bs[1])) if e['kind'] == 'stack' else im.crop(bs[0])
    if name.startswith('bd-'):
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
    small = name.startswith('bd-')
    crf, pix, q = ('28', 'yuv420p', 60) if small else ('18', 'yuv444p', 72)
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
                elif name.startswith('bd-'):  # shortcut: legacy field-* sidecars carry raw names, Plan 05 deletes them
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

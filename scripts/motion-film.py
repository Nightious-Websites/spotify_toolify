"""Filmstrip sheet from numbered capture frames. Local verification only.
    python3 -I scripts/motion-film.py <frames-dir> [thumb-width]
Reads NN-*.png in the directory (written by motion-capture.cjs) and writes filmstrip.png beside them.
"""
import sys, glob, os
from PIL import Image, ImageDraw
if len(sys.argv) < 2 or not os.path.isdir(sys.argv[1]):
    sys.exit(__doc__)
d = sys.argv[1]
fs = sorted(glob.glob(os.path.join(d, '[0-9][0-9]-*.png')))
if not fs:
    sys.exit(f'no NN-*.png frames in {d}')
ims = [Image.open(f).convert('RGB') for f in fs]
tw = int(sys.argv[2]) if len(sys.argv) > 2 else 480
ts = [im.resize((tw, int(im.size[1] * tw / im.size[0]))) for im in ims]
cols = 3
rows = (len(ts) + cols - 1) // cols
th = ts[0].size[1]
sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (20, 20, 20))
dr = ImageDraw.Draw(sheet)
for i, (t, f) in enumerate(zip(ts, fs)):
    x = (i % cols) * tw
    y = (i // cols) * (th + 18)
    sheet.paste(t, (x, y + 18))
    dr.text((x + 4, y + 3), os.path.basename(f), fill=(230, 230, 230))
sheet.save(os.path.join(d, 'filmstrip.png'))
print(sheet.size)

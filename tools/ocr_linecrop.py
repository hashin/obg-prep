#!/usr/bin/env python3
"""Crop OCR lines from page images to check numbers the OCR garbled (needs Pillow and poppler's pdftoppm).

    python3 tools/ocr_linecrop.py BOOK.pdf OCR_DIR OUT.png "PAGE|REGEX" ["PAGE|REGEX" ...]

PAGE is the PDF page number (1-based, as in OCR_DIR/pNNNN.tsv written by tools/ocr_book.py). REGEX is
searched in each OCR line of that page; the first matching line is cropped (with a line of context above
and below) from a 220-dpi render and stacked into OUT.png, which you then view. Lines that match nothing
are reported as MISS: widen the regex or crop by hand. Renders are cached in OCR_DIR/crops/.
Never commit the renders or the crops: they are the book.
"""
import csv, os, re, subprocess, sys
from PIL import Image

PDF, OCR, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
tiles = []
for spec in sys.argv[4:]:
    page, rx = spec.split('|', 1)
    page = int(page)
    rows = [r for r in csv.reader(open(os.path.join(OCR, f'p{page:04d}.tsv')), delimiter='\t', quoting=csv.QUOTE_NONE)
            if len(r) == 12 and r[0] == '5']
    lines = {}
    for r in rows:
        lines.setdefault((r[2], r[3], r[4]), []).append(r)
    cache = os.path.join(OCR, 'crops'); os.makedirs(cache, exist_ok=True)
    png = os.path.join(cache, f'pg{page}')
    if not os.path.exists(png + '.png'):
        subprocess.run(['pdftoppm', '-r', '220', '-f', str(page), '-l', str(page), '-singlefile', '-png', PDF, png], check=True)
    im = Image.open(png + '.png')
    for words in lines.values():
        if re.search(rx, ' '.join(w[11] for w in words)):
            l = min(int(w[6]) for w in words); t = min(int(w[7]) for w in words)
            r_ = max(int(w[6]) + int(w[8]) for w in words); b = max(int(w[7]) + int(w[9]) for w in words)
            tiles.append(im.crop((max(0, l - 20), max(0, t - 50), min(im.width, r_ + 20), min(im.height, b + 50))))
            break
    else:
        print('MISS', spec)
if not tiles:
    sys.exit('nothing matched')
W = max(t.width for t in tiles); H = sum(t.height + 6 for t in tiles)
canvas = Image.new('RGB', (W, H), 'white'); y = 0
for t in tiles:
    canvas.paste(t, (0, y)); y += t.height + 6
canvas.save(OUT)
print('ok', len(tiles), canvas.size)

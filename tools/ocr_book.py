#!/usr/bin/env python3
"""OCR a scanned textbook PDF page by page (PyMuPDF render at 220 dpi + Tesseract 5, psm 1, 4 workers).

    pip install pymupdf  &&  apt-get install tesseract-ocr
    python3 tools/ocr_book.py BOOK.pdf OCR_DIR FIRST_PAGE_INDEX END_PAGE_INDEX

Writes OCR_DIR/pNNNN.txt and pNNNN.tsv (word boxes). Never commit the output: it is the book text.
"""
import pymupdf, subprocess, sys, os
from concurrent.futures import ProcessPoolExecutor
PDF = sys.argv[1]; OUT = sys.argv[2]; a, b = int(sys.argv[3]), int(sys.argv[4])
def work(pn):
    base = os.path.join(OUT, f'p{pn+1:04d}')
    if os.path.exists(base + '.tsv'): return pn
    d = pymupdf.open(PDF)
    pix = d[pn].get_pixmap(dpi=220, colorspace=pymupdf.csGRAY)
    img = base + '.png'; pix.save(img)
    subprocess.run(['tesseract', img, base, '--psm', '1', '-l', 'eng', 'txt', 'tsv'],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, env=dict(os.environ, OMP_THREAD_LIMIT='1'))
    os.remove(img)
    return pn
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex:
        for i, pn in enumerate(ex.map(work, range(a, b))):
            if i % 50 == 0: print('done', pn + 1, flush=True)

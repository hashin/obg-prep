#!/usr/bin/env python3
"""Draft a concept outline for Williams Gynecology 4e from OCR output.

This produced the raw material for content/books/gyn/outline.txt, which was then cleaned
by hand. Keep it for reproducibility; it is not part of the build.

Usage:  python3 -I tools/extract_gyn_structure.py OCR_DIR > outline-raw.txt
        (OCR_DIR holds pNNNN.txt files written by tools/ocr_book.py)

Method (see docs/DECISIONS.md D-026):
  * Chapter starts are fixed PRINTED pages (STARTS) confirmed from chapter-opener pages,
    which carry a dotted mini-contents list. PDF page = printed page + 27 in the owner's copy.
  * Level-1 headings are set in ALL CAPS on their own line.
  * Level-2 headings start with a square bullet that OCR reads as one of: © @ ■ ® • ¢ e
  * Collection for a chapter stops at its REFERENCES heading.
Earlier attempts that matched running heads were unreliable and were dropped.
"""
import re, sys

STARTS = [2, 29, 56, 92, 111, 137, 161, 179, 204, 219, 233, 253, 279, 302, 320, 336, 371, 389,
          406, 428, 450, 473, 512, 536, 558, 574, 588, 606, 620, 654, 676, 691, 699, 722, 732,
          756, 774, 792, 822, 839, 873, 907, 930, 1016, 1075, 1160, 1249]
OFFSET = 27
SKIP = ('TABLE', 'FIGURE', 'CHAPTER', 'SECTION')


def main(ocr):
    for i in range(46):
        a, b = STARTS[i], STARTS[i + 1]
        items = []
        for pg in range(a, b):
            try:
                t = open('%s/p%04d.txt' % (ocr, pg + OFFSET), errors='ignore').read()
            except OSError:
                continue
            cut = re.search(r'^\s*REFERENCES\s*$', t, re.M)
            if cut and pg > a + 3:
                t = t[:cut.start()]
            for l in (x.strip() for x in t.split('\n')):
                m = re.match(r"^[©@■®•¢e]\s+([A-Z][A-Za-z0-9'’,\-–/() ]{3,60})$", l)
                if m and len(m.group(1).split()) <= 9:
                    items.append('  %s' % m.group(1).strip())
                elif (6 <= len(l) <= 70 and re.fullmatch(r"[A-Z0-9][A-Z0-9 ,'’&/\-–()\.:]+", l)
                      and sum(c.isalpha() for c in l) >= 6 and not re.search(r'\.{3,}|\d{3}$', l)
                      and not l.startswith(SKIP)):
                    items.append('# %s  (p%d)' % (l, pg))
            if cut and pg > a + 3:
                break
        print('== G%d' % (i + 1))
        print('\n'.join(items))


if __name__ == '__main__':
    main(sys.argv[1])

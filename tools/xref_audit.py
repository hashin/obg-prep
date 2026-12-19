#!/usr/bin/env python3
"""List chapter cross-references (O12, G21 ...) in content/ that may point to the wrong chapter.

Run after tools/build.py (it reads data/books.json and data/notes/*.json). Stdlib only.
Prints candidates for a person to check; it never edits anything and many hits are false positives.

Two checks:
1. desc  - "O58 (abdominal pain and surgery)": no word of the description matches the cited
           chapter's title or headings, while another chapter of the same book does.
2. old   - the reference's context matches better the chapter that the same number had in the
           previous edition (Williams Obstetrics 25e, Williams Gynecology 3e). Earlier sessions
           cited old-edition numbers from memory (25e ch 12 was teratology; 26e O12 is ectopic).
           The old-to-new maps below are as recalled, not checked against the old books.

Candidates already judged correct are listed in tools/xref_reviewed.txt (a hash of file, reference
and surrounding text) and are not printed again; editing the text around a reference shows it again.
After checking every printed candidate and fixing the wrong ones, run with --accept to add the rest.
"""
import glob
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# previous-edition chapter number -> current chapter with that content (as recalled)
OLD = {
    'O': {8: 'O9', 9: 'O10', 10: 'O14', 11: 'O14', 12: 'O8', 13: 'O16', 14: 'O17', 15: 'O18', 16: 'O19',
          17: 'O20', 18: 'O11', 19: 'O12', 20: 'O13', 41: 'O42', 42: 'O45', 43: 'O46', 44: 'O47', 45: 'O48',
          46: 'O49', 47: 'O50', 48: 'O51', 49: 'O52', 50: 'O53', 51: 'O54', 52: 'O55', 53: 'O56', 54: 'O57',
          55: 'O58', 56: 'O59', 57: 'O60', 58: 'O61', 59: 'O62', 60: 'O63', 61: 'O64', 62: 'O65', 63: 'O66',
          64: 'O67', 65: 'O68'},
    'G': {10: 'G11', 11: 'G12', 12: 'G13', 13: 'G14', 14: 'G15', 15: 'G16', 16: 'G17', 17: 'G18', 18: 'G19',
          19: 'G20', 20: 'G21', 21: 'G22'},
}
STOP = set('''with from that this their into also about after before which other than more most only both each such
over under within without between among during including include includes see covers cover chapter chapters notes
note and the for are not its all any can may has have was were one two three per pregnancy women woman management
disorders disorder considerations general principles treatment evaluation recalled page'''.split())


def stems(t):
    t = t.lower().replace('ae', 'e').replace('oe', 'e')
    return {w[:5] for w in re.findall(r'[a-z]{4,}', t) if w not in STOP}


def key(rel, ref, snip):
    return hashlib.sha1(f'{rel}|{ref}|{" ".join(snip.split())}'.encode()).hexdigest()[:12]


def main():
    accept = '--accept' in sys.argv
    rpath = os.path.join(ROOT, 'tools', 'xref_reviewed.txt')
    reviewed = set()
    if os.path.exists(rpath):
        reviewed = {ln.split()[0] for ln in open(rpath, encoding='utf-8') if ln.strip() and not ln.startswith('#')}
    new = []
    books = json.load(open(os.path.join(ROOT, 'data', 'books.json'), encoding='utf-8'))
    voc = {}
    for m in books['modules']:
        t = m['title']
        p = os.path.join(ROOT, 'data', 'notes', m['id'] + '.json')
        if os.path.exists(p):
            n = json.load(open(p, encoding='utf-8'))
            t += ' ' + n['title'] + ' ' + ' '.join(s['h'] for s in n['sections'])
        voc[m['id']] = stems(t)
    files = []
    for sub in ('notes/*/*.md', 'updates/*.md', 'questions/*.md'):
        files += sorted(glob.glob(os.path.join(ROOT, 'content', sub)))
    for f in files:
        rel = os.path.relpath(f, ROOT)
        for ln, line in enumerate(open(f, encoding='utf-8'), 1):
            clean = line.replace('**', '')
            for mm in re.finditer(r'\b([OG])(\d{1,2})\b', clean):
                b, n = mm.group(1), int(mm.group(2))
                ref = b + str(n)
                if ref not in voc:
                    continue
                after = re.match(r'\s*\(([^()]{3,200})\)', clean[mm.end():])
                desc = after.group(1) if after else ''
                before = clean[max(0, mm.start() - 70):mm.start()]
                snip = clean[max(0, mm.start() - 70):mm.end() + 60].strip()
                if desc:
                    s = stems(desc)
                    if s:
                        sc = {k: len(s & v) for k, v in voc.items() if k[0] == b}
                        best = max(sc, key=sc.get)
                        if sc[ref] == 0 and sc[best] >= 1:
                            new.append((key(rel, ref, snip), f'desc  {rel}:{ln}  {ref} -> maybe {best}  | {snip}'))
                            continue
                alt = OLD[b].get(n)
                if alt and alt != ref:
                    s = stems(desc + ' ' + before)
                    if len(s & voc[alt]) > len(s & voc[ref]):
                        new.append((key(rel, ref, snip), f'old   {rel}:{ln}  {ref} -> maybe {alt} (old-edition number)  | {snip}'))
    new = [(k, t) for k, t in new if k not in reviewed]
    if accept:
        with open(rpath, 'a', encoding='utf-8') as f:
            if not reviewed:
                f.write('# Cross-references checked by eye and judged correct (tools/xref_audit.py --accept).\n')
            for k, t in new:
                f.write(f'{k}  {t.split("|")[0].split()[1]} {t.split("|")[0].split()[2]}\n')
        print(f'accepted {len(new)} candidates into tools/xref_reviewed.txt', file=sys.stderr)
        return
    for k, t in new:
        print(t)
    print(f'{len(new)} new candidates to check by eye ({len(reviewed)} already reviewed)', file=sys.stderr)


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Turn an official NBEMS question-paper PDF into draft question blocks.

Usage:
  python3 tools/import_nbems_paper.py PAPER.pdf --exam DNB --paper 2 --session "DNB Dec 2024 P2"

NBEMS papers are text PDFs with ten numbered questions and marks in brackets,
e.g. "1. a) ... b) ... [5+5]". This script extracts the text, splits it on the
question numbers and writes a draft file to content/questions/inbox/. Drafts have
no model answer: write one yourself, then move the block into content/questions/.

Needs either `pdftotext` (poppler-utils) or PyMuPDF (`pip install pymupdf`).
Standard library otherwise.
"""
import argparse, os, re, shutil, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def pdf_text(path):
    if shutil.which('pdftotext'):
        return subprocess.run(['pdftotext', '-layout', path, '-'], capture_output=True, text=True, check=True).stdout
    try:
        import fitz  # PyMuPDF
    except ImportError:
        sys.exit('Install poppler-utils (pdftotext) or PyMuPDF to read PDFs.')
    with fitz.open(path) as doc:
        return '\n'.join(p.get_text() for p in doc)


def split_questions(text):
    # Drop header lines (roll number boxes, instructions) before question 1.
    text = re.sub(r'[ \t]+', ' ', text)
    start = re.search(r'(?m)^\s*1\s*[.)]\s+\S', text)
    if start:
        text = text[start.start():]
    parts = re.split(r'(?m)^\s*(\d{1,2})\s*[.)]\s+', text)
    qs = []
    for i in range(1, len(parts) - 1, 2):
        n, body = int(parts[i]), parts[i + 1]
        if n != len(qs) + 1:          # stray numbers inside a question: glue back
            if qs:
                qs[-1] = (qs[-1][0], qs[-1][1] + f' {n}. ' + body)
            continue
        qs.append((n, body))
    out = []
    for n, body in qs:
        body = re.sub(r'\s*\n\s*', ' ', body).strip()
        body = re.sub(r'\s*P\.?T\.?O\.?\s*$', '', body)
        m = re.search(r'\[\s*([\d+\s]+)\s*\]\s*$', body)
        marks = sum(int(x) for x in re.findall(r'\d+', m.group(1))) if m else 10
        if m:
            body = body[:m.start()].strip()
        body = re.sub(r'\s+([b-h]\))', r' / \1', body)   # a) ... / b) ... shows as separate lines
        out.append((n, body, marks))
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('pdf')
    ap.add_argument('--exam', required=True, help='DNB or DGO')
    ap.add_argument('--paper', required=True, help='1, 2, 3 or 4')
    ap.add_argument('--session', required=True, help='e.g. "DNB Dec 2024 P2"')
    a = ap.parse_args()

    qs = split_questions(pdf_text(a.pdf))
    if not qs:
        sys.exit('No numbered questions found. Is this a scanned (image) PDF? Run OCR first (e.g. ocrmypdf).')
    tag = re.sub(r'[^a-z0-9]+', '-', a.session.lower()).strip('-')
    blocks = []
    for n, q, marks in qs:
        blocks.append('\n'.join([
            f'id: {tag}-q{n}',
            f'exam: {a.exam}',
            f'paper: {a.paper}',
            'source: nbems',
            f'sessions: {a.session}',
            'area: TODO',
            'topic: TODO',
            'chapters: ',
            f'marks: {marks}',
            f'q: {q}',
            '---',
            'TODO: write an original model answer (see content/questions/README.md).',
        ]))
    os.makedirs(os.path.join(ROOT, 'content', 'questions', 'inbox'), exist_ok=True)
    dest = os.path.join(ROOT, 'content', 'questions', 'inbox', f'{tag}.md')
    with open(dest, 'w', encoding='utf-8') as f:
        f.write('\n@@@\n'.join(blocks) + '\n')
    print(f'{len(qs)} questions -> {os.path.relpath(dest, ROOT)}')


if __name__ == '__main__':
    main()

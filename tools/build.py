#!/usr/bin/env python3
"""Build the static data files for the site.

Reads authored content in content/ and writes compact JSON into data/.
No third-party dependencies. Run from the repository root:

    python3 tools/build.py

Inputs
  content/chapters.json          68 Williams 26e chapters (number, title, section, pages)
  content/concepts.json          section headings per chapter (navigational index)
  content/glossary/*.txt         glossary entries:  ch | Term | definition
  content/questions/*.md         question bank (see content/questions/README.md)
  content/plan.json              study plan

Outputs
  data/questions.json, data/glossary.json, data/chapters.json, data/search.json
"""
import json, re, html, glob, os, sys, hashlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = lambda *p: os.path.join(ROOT, 'content', *p)
D = lambda *p: os.path.join(ROOT, 'data', *p)
PAGE_OFFSET = 15  # printed page = PDF page - 15 (Williams 26e e-book)


# ---------------------------------------------------------------- markdown
def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', s)
    s = re.sub(r'`(.+?)`', r'<code>\1</code>', s)
    s = re.sub(r'\[\[(.+?)\]\]', lambda m: '<a class="gl" href="glossary.html#' +
               slug(m.group(1)) + '">' + m.group(1) + '</a>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+|[\w./#?=-]+)\)',
               r'<a href="\2" rel="noopener">\1</a>', s)
    s = s.replace('-&gt;', '→').replace('&lt;-', '←').replace('&gt;=', '≥').replace('&lt;=', '≤')
    return s


def md(text):
    """Tiny markdown: #/##/### headings, -/1. lists (one nesting level),
    | tables |, > callouts, paragraphs, inline bold/italic/code/links."""
    out, lines, i = [], text.strip('\n').split('\n'), 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1; continue
        m = re.match(r'^(#{1,4})\s+(.*)', ln)
        if m:
            lvl = min(len(m.group(1)) + 2, 6)
            out.append(f'<h{lvl}>{inline(m.group(2))}</h{lvl}>'); i += 1; continue
        if ln.startswith('|'):
            rows = []
            while i < len(lines) and lines[i].startswith('|'):
                cells = [c.strip() for c in lines[i].strip().strip('|').split('|')]
                if not all(re.fullmatch(r':?-{2,}:?', c) for c in cells):
                    rows.append(cells)
                i += 1
            t = '<div class="tw"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in rows[0]) + '</tr></thead><tbody>'
            for r in rows[1:]:
                t += '<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>'
            out.append(t + '</tbody></table></div>'); continue
        if ln.startswith('>'):
            buf = []
            while i < len(lines) and lines[i].startswith('>'):
                buf.append(lines[i][1:].strip()); i += 1
            out.append('<aside class="note">' + md('\n'.join(buf)) + '</aside>'); continue
        if re.match(r'^\s*([-*]|\d+[.)])\s+', ln):
            out.append(_list(lines, i)); i = _list.end; continue
        buf = []
        while i < len(lines) and lines[i].strip() and not re.match(r'^(#|\||>|\s*([-*]|\d+[.)])\s)', lines[i]):
            buf.append(lines[i].strip()); i += 1
        out.append('<p>' + inline(' '.join(buf)) + '</p>')
    return '\n'.join(out)


def _list(lines, i):
    ordered = bool(re.match(r'^\s*\d+[.)]', lines[i]))
    base = len(lines[i]) - len(lines[i].lstrip())
    tag = 'ol' if ordered else 'ul'
    items = []
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            # allow blank line inside list only if next line continues it
            if i + 1 < len(lines) and re.match(r'^\s*([-*]|\d+[.)])\s+', lines[i + 1]) and \
                    len(lines[i + 1]) - len(lines[i + 1].lstrip()) >= base:
                i += 1; continue
            break
        ind = len(ln) - len(ln.lstrip())
        m = re.match(r'^\s*([-*]|\d+[.)])\s+(.*)', ln)
        if m and ind == base:
            items.append([inline(m.group(2)), []]); i += 1
        elif m and ind > base:
            sub = _list(lines, i); items[-1][1].append(sub); i = _list.end
        elif ind > base and items:
            items[-1][0] += ' ' + inline(ln.strip()); i += 1
        else:
            break
    _list.end = i
    return f'<{tag}>' + ''.join(f'<li>{a}{"".join(b)}</li>' for a, b in items) + f'</{tag}>'


def slug(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s or hashlib.md5(s.encode()).hexdigest()[:8]


def plain(htm):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', htm))).strip()


# ---------------------------------------------------------------- chapters
chapters = json.load(open(C('chapters.json')))
chap_by_n = {c['n']: c for c in chapters}
concepts = json.load(open(C('concepts.json')))
for c in chapters:
    c['concepts'] = [[x['t'], x['pg'] - PAGE_OFFSET, x['lvl']] for x in concepts if x['ch'] == c['n']]
    c['qids'] = []
    c['terms'] = []

# ---------------------------------------------------------------- glossary
glossary, seen = [], {}
for f in sorted(glob.glob(C('glossary', '*.txt'))):
    for ln_no, ln in enumerate(open(f, encoding='utf-8'), 1):
        ln = ln.strip()
        if not ln or ln.startswith('#'):
            continue
        parts = [p.strip() for p in ln.split('|', 2)]
        if len(parts) != 3:
            sys.exit(f'{f}:{ln_no}: expected "ch | Term | definition"')
        chs, term, defi = parts
        chn = [int(x) for x in re.findall(r'\d+', chs)]
        key = slug(term)
        if key in seen:  # merge duplicate term across chapters
            g = seen[key]
            for n in chn:
                if n not in g['ch']:
                    g['ch'].append(n)
            if defi not in g['d']:
                g['d'] += ' ' + inline(defi)
            continue
        g = {'id': key, 't': term, 'ch': chn, 'd': inline(defi)}
        seen[key] = g
        glossary.append(g)
glossary.sort(key=lambda g: re.sub(r'^[^a-z0-9]+', '', g['t'].lower()))
for g in glossary:
    for n in g['ch']:
        if n in chap_by_n:
            chap_by_n[n]['terms'].append(g['id'])

# ---------------------------------------------------------------- questions
questions = []
for f in sorted(glob.glob(C('questions', '*.md'))):
    if os.path.basename(f).upper() == 'README.MD':
        continue
    raw = open(f, encoding='utf-8').read()
    for block in re.split(r'^@@@\s*$', raw, flags=re.M):
        block = block.strip()
        if not block:
            continue
        head, _, body = block.partition('\n---\n')
        meta = {}
        for ln in head.splitlines():
            if ':' in ln:
                k, v = ln.split(':', 1)
                meta[k.strip().lower()] = v.strip()
        if 'id' not in meta or 'q' not in meta:
            sys.exit(f'{f}: block missing id/q:\n{head[:200]}')
        q = {
            'id': meta['id'],
            'exam': [e.strip() for e in meta.get('exam', 'DNB,DGO').split(',') if e.strip()],
            'paper': meta.get('paper', ''),
            'src': meta.get('source', 'theme'),
            'sess': [s.strip() for s in meta.get('sessions', '').split(';') if s.strip()],
            'topic': meta.get('topic', 'General'),
            'area': meta.get('area', 'Obstetrics'),
            'ch': [int(x) for x in re.findall(r'\d+', meta.get('chapters', ''))],
            'marks': meta.get('marks', '10'),
            'q': inline(meta['q']).replace(' / ', '<br>'),
            'a': md(body),
        }
        questions.append(q)
ids = [q['id'] for q in questions]
dups = {i for i in ids if ids.count(i) > 1}
if dups:
    sys.exit(f'duplicate question ids: {dups}')
for q in questions:
    for n in q['ch']:
        if n in chap_by_n:
            chap_by_n[n]['qids'].append(q['id'])

# ---------------------------------------------------------------- search index
docs = []
for q in questions:
    docs.append({'k': 'Q', 't': plain(q['q'])[:160], 'x': q['topic'] + ' ' + ' '.join(q['sess']),
                 'b': plain(q['a']), 'u': 'practice.html#q=' + q['id']})
for g in glossary:
    docs.append({'k': 'G', 't': g['t'], 'x': 'Ch ' + ', '.join(map(str, g['ch'])),
                 'b': plain(g['d'])[:300], 'u': 'glossary.html#' + g['id']})
for c in chapters:
    docs.append({'k': 'C', 't': f"Ch {c['n']}. {c['title']}", 'x': c['section'],
                 'b': ' · '.join(x[0] for x in c['concepts'])[:700], 'u': f"chapters.html#ch{c['n']}"})
    for t, pg, lvl in c['concepts']:
        docs.append({'k': 'S', 't': t, 'x': f"Ch {c['n']} {c['title']} · p. {pg}", 'b': '',
                     'u': f"chapters.html#ch{c['n']}"})

os.makedirs(D(), exist_ok=True)
dump = lambda obj, name: json.dump(obj, open(D(name), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
dump(questions, 'questions.json')
dump(glossary, 'glossary.json')
dump(chapters, 'chapters.json')
dump(docs, 'search.json')
dump(json.load(open(C('plan.json'), encoding='utf-8')), 'plan.json')
print(f'questions={len(questions)} glossary={len(glossary)} chapters={len(chapters)} '
      f'concepts={sum(len(c["concepts"]) for c in chapters)} search_docs={len(docs)}')

# ---------------------------------------------------------------- pages
# Wrap each content/pages/<name>.html fragment in the shared layout.
# First line of a fragment may be  <!-- title: ... | desc: ... | js: a.js,b.js -->
_files = sorted(glob.glob(os.path.join(ROOT, 'assets', '*', '*'))) + [D(n) for n in ('questions.json', 'glossary.json', 'chapters.json', 'plan.json')]
VERSION = hashlib.md5(b''.join(open(p, 'rb').read() for p in _files)).hexdigest()[:8]
layout = open(C('layout.html'), encoding='utf-8').read()
NAV = [('index.html', 'Home', 'H'), ('exam.html', 'Exam', 'E'), ('plan.html', 'Plan', 'P'),
       ('practice.html', 'Practice', 'Q'), ('glossary.html', 'Glossary', 'G'), ('chapters.html', 'Chapters', 'C')]
for f in sorted(glob.glob(C('pages', '*.html'))):
    name = os.path.basename(f)
    frag = open(f, encoding='utf-8').read()
    m = re.match(r'<!--(.*?)-->\s*', frag, flags=re.S)
    meta = {}
    if m:
        for part in m.group(1).split('|'):
            if ':' in part:
                k, v = part.split(':', 1); meta[k.strip()] = v.strip()
        frag = frag[m.end():]
    nav = ''.join(f'<a href="{h}" data-key="{k}"' + (' aria-current="page"' if h == name else '') +
                  f'><span class="k">[{k}]</span> {t}</a>' for h, t, k in NAV) + \
          '<button class="nav-search" type="button" id="openSearch"><span class="k">[S]</span> Search</button>'
    meta['js'] = 'icons.js,' + meta.get('js', '')
    js = ''.join(f'<script src="assets/js/{s.strip()}?v={VERSION}" defer></script>'
                 for s in meta.get('js', '').split(',') if s.strip())
    icons = json.loads(re.search(r'OBG_ICONS=(\{.*?\});', open(os.path.join(ROOT, 'assets/js/icons.js')).read()).group(1))
    frag = re.sub(r'\{\{pix:(\w+)\}\}', lambda m: '<svg class="ico" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="' + icons[m.group(1)] + '"/></svg>', frag)
    page = (layout.replace('{{title}}', meta.get('title', 'OBG Prep'))
                  .replace('{{desc}}', meta.get('desc', 'DGO and DNB OBG exam preparation built on Williams Obstetrics 26e'))
                  .replace('{{nav}}', nav).replace('{{content}}', frag)
                  .replace('{{scripts}}', js).replace('{{v}}', VERSION))
    open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(page)
# service worker cache version follows content
sw = open(C('sw.js'), encoding='utf-8').read().replace('{{v}}', VERSION)
open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('pages built, version', VERSION)

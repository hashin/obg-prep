#!/usr/bin/env python3
"""Build obg.prep: turn the plain-text sources in content/ into the static site.

Run from anywhere (no third-party packages):

    python3 tools/build.py            # build data/, the HTML pages, sw.js and docs/COVERAGE.md
    python3 tools/build.py --check    # validate only, write nothing (exit 1 on errors)

Sources (all hand-editable; formats are documented in docs/CONTENT-GUIDE.md)
  content/site.json                 exams, papers, feedback channels, prediction parameters
  content/topics.txt                topic taxonomy: the spine linking everything
  content/curriculum.txt            default learning order (O: obstetrics, G: gynaecology)
  content/books/obs/*.json          Williams Obstetrics 26e chapters and section headings
  content/books/gyn/outline.txt     Williams Gynecology 4e chapters and headings
  content/notes/{obs,gyn}/*.md      original chapter notes + flashcards (card ids are written back)
  content/questions/*.md            essay question bank with model answers
  content/pyq/corpus.txt            past-question corpus (feeds the high-yield prediction)
  content/updates/*.md              guideline / trial / law updates feed (+ cards)
  content/glossary/*.txt            glossary  "ch | Term | definition"
  content/pages/*.html, layout.html page fragments and the shared layout

Outputs
  data/*.json, data/notes/<MODULE>.json, *.html (repo root), sw.js, docs/COVERAGE.md
"""
import glob, hashlib, html, json, math, os, re, sys
from collections import Counter, defaultdict
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = lambda *p: os.path.join(ROOT, 'content', *p)
D = lambda *p: os.path.join(ROOT, 'data', *p)
CHECK_ONLY = '--check' in sys.argv
ERRORS, WARNINGS = [], []


def err(msg): ERRORS.append(msg)
def warn(msg): WARNINGS.append(msg)


# ================================================================ markdown
def slug(s):
    out = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return out or hashlib.md5(s.encode()).hexdigest()[:8]


def inline(s):
    s = html.escape(s, quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    s = re.sub(r'(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])', r'<em>\1</em>', s)
    s = re.sub(r'==(.+?)==', r'<mark>\1</mark>', s)
    s = re.sub(r'`(.+?)`', r'<code>\1</code>', s)
    s = re.sub(r'\[\[(.+?)\]\]', lambda m: '<a class="gl" href="glossary.html#' + slug(m.group(1)) + '">' + m.group(1) + '</a>', s)
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+|[\w./#?=&-]+)\)', r'<a href="\2" rel="noopener">\1</a>', s)
    s = s.replace('-&gt;', '→').replace('&lt;-', '←').replace('&gt;=', '≥').replace('&lt;=', '≤')
    return s


def md(text):
    """Small markdown: # headings, -/1. lists (nested), | tables |, > callouts
    (> **Exam tip** … and > ! … for warnings), paragraphs, inline bold/italic/==mark==/code/links."""
    out, lines, i = [], text.strip('\n').split('\n'), 0
    while i < len(lines):
        ln = lines[i]
        if not ln.strip():
            i += 1; continue
        m = re.match(r'^(#{1,6})\s+(.*)', ln)
        if m:
            lvl = min(len(m.group(1)) + 2, 6)
            out.append(f'<h{lvl} id="{slug(m.group(2))}">{inline(m.group(2))}</h{lvl}>'); i += 1; continue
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
            cls = 'note'
            if buf and buf[0].startswith('!'):
                cls = 'warn'; buf[0] = buf[0][1:].strip()
            out.append(f'<aside class="{cls}">' + md('\n'.join(buf)) + '</aside>'); continue
        if re.match(r'^\s*([-*]|\d+[.)])\s+', ln):
            out.append(_list(lines, i)); i = _list.end; continue
        buf = [ln.strip()]  # always consume this line, so odd lines (e.g. '#######x') cannot loop forever
        i += 1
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
            if i + 1 < len(lines) and re.match(r'^\s*([-*]|\d+[.)])\s+', lines[i + 1]) and \
                    len(lines[i + 1]) - len(lines[i + 1].lstrip()) >= base:
                i += 1; continue
            break
        ind = len(ln) - len(ln.lstrip())
        m = re.match(r'^\s*([-*]|\d+[.)])\s+(.*)', ln)
        if m and ind == base:
            items.append([inline(m.group(2)), []]); i += 1
        elif m and ind > base and items:
            sub = _list(lines, i); items[-1][1].append(sub); i = _list.end
        elif ind > base and items:
            items[-1][0] += ' ' + inline(ln.strip()); i += 1
        else:
            break
    _list.end = i
    return f'<{tag}>' + ''.join(f'<li>{a}{"".join(b)}</li>' for a, b in items) + f'</{tag}>'


def plain(htm):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', htm))).strip()


def front_matter(raw, fname):
    """--- key: value --- header at the top of a markdown file."""
    meta = {}
    m = re.match(r'^---\s*\n(.*?)\n---\s*\n', raw, re.S)
    if not m:
        return meta, raw
    for ln in m.group(1).splitlines():
        if ':' in ln and not ln.strip().startswith('#'):
            k, v = ln.split(':', 1)
            meta[k.strip().lower()] = v.strip()
    return meta, raw[m.end():]


def ids_list(s):
    return [x.strip() for x in re.split(r'[,;]', s or '') if x.strip()]


def outline_list(s):
    """Split outline subheadings on , and ; but not inside parentheses."""
    out, buf, depth = [], '', 0
    for ch in s or '':
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth = max(0, depth - 1)
        if ch in ',;' and depth == 0:
            out.append(buf); buf = ''
        else:
            buf += ch
    out.append(buf)
    return [x.strip() for x in out if x.strip()]


# ================================================================ site, topics
SITE = json.load(open(C('site.json'), encoding='utf-8'))
EXAMS = SITE['exams']
PRED = SITE['prediction']

TOPICS, TOPIC = [], {}
for no, ln in enumerate(open(C('topics.txt'), encoding='utf-8'), 1):
    ln = ln.rstrip('\n')
    if not ln.strip() or ln.lstrip().startswith('#'):
        continue
    p = [x.strip() for x in ln.split('|')]
    p += [''] * (7 - len(p))
    tid, area, title, dgo, dnb, obs, gyn = p[:7]
    if tid in TOPIC:
        err(f'topics.txt:{no}: duplicate topic id {tid}')
    t = {'id': tid, 'area': area, 'title': title,
         'papers': {'DGO': [int(x) for x in re.findall(r'\d', dgo)], 'DNB': [int(x) for x in re.findall(r'\d', dnb)]},
         'mods': ['O%d' % int(x) for x in re.findall(r'\d+', obs)] + ['G%d' % int(x) for x in re.findall(r'\d+', gyn)]}
    TOPICS.append(t); TOPIC[tid] = t
AREAS = {'BAS': 'Basic sciences', 'EARLY': 'Early pregnancy', 'ANC': 'Antenatal & fetal medicine',
         'LAB': 'Labour & delivery', 'HEM': 'Obstetric haemorrhage', 'HTN': 'Hypertensive disorders',
         'MED': 'Medical disorders in pregnancy', 'FET': 'Preterm, growth & multiple pregnancy',
         'PUER': 'Puerperium & newborn', 'SOC': 'Social obstetrics, programmes & law',
         'CONTRA': 'Contraception & abortion care', 'GEN': 'General gynaecology',
         'REPRO': 'Reproductive endocrinology & infertility', 'URO': 'Urogynaecology & pelvic floor',
         'ONC': 'Gynaecological oncology', 'SURG': 'Operative & perioperative care'}
for t in TOPICS:
    if t['area'] not in AREAS:
        err(f"topics.txt: topic {t['id']} has unknown area {t['area']}")


def check_topics(ids, where):
    for x in ids:
        if x not in TOPIC:
            err(f'{where}: unknown topic id "{x}" (see content/topics.txt)')
    return [x for x in ids if x in TOPIC]


# ================================================================ books → modules
MODULES, MOD = [], {}
obs_ch = json.load(open(C('books', 'obs', 'chapters.json'), encoding='utf-8'))
obs_concepts = json.load(open(C('books', 'obs', 'concepts.json'), encoding='utf-8'))
OBS_PAGE_OFFSET = 15  # printed = PDF page - 15 in the e-book the headings were taken from
for c in obs_ch:
    m = {'id': 'O%d' % c['n'], 'book': 'O', 'n': c['n'], 'title': c['title'],
         'section': re.sub(r'^Section \d+:\s*', '', c['section']), 'p1': c['p1'], 'p2': c['p2'],
         'concepts': [[x['t'], x['pg'] - OBS_PAGE_OFFSET, x['lvl']] for x in obs_concepts if x['ch'] == c['n']]}
    MODULES.append(m); MOD[m['id']] = m

cur = None
for no, ln in enumerate(open(C('books', 'gyn', 'outline.txt'), encoding='utf-8'), 1):
    ln = ln.rstrip('\n')
    if not ln.strip() or ln.startswith('#'):
        continue
    mm = re.match(r'^G(\d+)\s*\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*(\d+)-(\d+)\s*$', ln)
    if mm:
        n = int(mm.group(1))
        cur = {'id': 'G%d' % n, 'book': 'G', 'n': n, 'title': mm.group(2), 'section': mm.group(3),
               'p1': int(mm.group(4)), 'p2': int(mm.group(5)), 'concepts': []}
        MODULES.append(cur); MOD[cur['id']] = cur
        continue
    mm = re.match(r'^-\s+(.+?)(?::\s+(.*))?$', ln)
    if mm and cur:
        cur['concepts'].append([mm.group(1).strip(), None, 1])
        for sub in outline_list(mm.group(2)):
            cur['concepts'].append([sub, None, 2])
        continue
    err(f'books/gyn/outline.txt:{no}: cannot parse line: {ln[:60]}')

BOOKS = {'O': {'id': 'O', 'title': 'Williams Obstetrics', 'ed': '26th edition (2022)', 'short': 'Obs'},
         'G': {'id': 'G', 'title': 'Williams Gynecology', 'ed': '4th edition (2020)', 'short': 'Gyn'}}

# topic ↔ module links
for m in MODULES:
    m['topics'] = []
for t in TOPICS:
    for mid in t['mods']:
        if mid not in MOD:
            err(f"topics.txt: topic {t['id']} refers to unknown chapter {mid}")
        else:
            MOD[mid]['topics'].append(t['id'])
for m in MODULES:
    if not m['topics']:
        warn(f"chapter {m['id']} ({m['title']}) is not linked to any topic in topics.txt")

# curriculum
ORDER = {'O': [], 'G': []}
for ln in open(C('curriculum.txt'), encoding='utf-8'):
    mm = re.match(r'^([OG]):\s*(.+)$', ln.strip())
    if mm:
        ORDER[mm.group(1)] = [int(x) for x in re.findall(r'\d+', mm.group(2))]
for b in 'OG':
    have = sorted(m['n'] for m in MODULES if m['book'] == b)
    if sorted(ORDER[b]) != have:
        err(f'curriculum.txt: list {b} must contain every {BOOKS[b]["title"]} chapter exactly once')
    for rank, n in enumerate(ORDER[b]):
        if f'{b}{n}' in MOD:
            MOD[f'{b}{n}']['rank'] = rank


def parse_ch_refs(s, where):
    """'12, 10, G7' → ['O12','O10','G7'] (plain numbers = Williams Obstetrics)."""
    out = []
    for tok in ids_list(s):
        mm = re.fullmatch(r'([OG]?)\s*(\d+)', tok, re.I)
        if not mm:
            err(f'{where}: bad chapter reference "{tok}"'); continue
        mid = (mm.group(1).upper() or 'O') + mm.group(2)
        if mid not in MOD:
            err(f'{where}: unknown chapter {mid}')
        else:
            out.append(mid)
    return out


# ================================================================ cards (shared by notes and updates)
# Card lines live under a "## Cards" heading:
#   Q: front :: back            ^o12-ab3f  #hy
#   C: text with {{cloze}} part ^o12-77c1
# The id after ^ is what links a student's review history to the card, so it must never change.
# The build appends an id to any card line that lacks one and writes it back into the source file.
CARD_IDS = {}
CARD_RE = re.compile(r'^\s*([QC]):\s*(.+?)\s*$')


def card_html(s):
    return inline(s).replace(' / ', '<br>')


def strip_tags_id(body):
    cid = None
    mid = re.search(r'\s\^([a-z0-9-]+)\s*$', body)
    if mid:
        cid = mid.group(1); body = body[:mid.start()].rstrip()
    tags = []
    while True:
        mt = re.search(r'\s#([a-z][\w-]*)\s*$', body)
        if not mt:
            break
        tags.append(mt.group(1)); body = body[:mt.start()].rstrip()
    mid = re.search(r'\s\^([a-z0-9-]+)\s*$', body)   # id may also sit before the tags
    if mid and not cid:
        cid = mid.group(1); body = body[:mid.start()].rstrip()
    return body, cid, sorted(set(tags))


def ensure_ids(path, prefix):
    """Give every card line in the file's Cards section an id; write the file back if any was added."""
    raw = open(path, encoding='utf-8').read()
    lines, in_cards, changed = raw.split('\n'), False, False
    taken = set(CARD_IDS) | set(re.findall(r'\s\^([a-z0-9-]+)', raw))
    for i, ln in enumerate(lines):
        if ln.startswith('## '):
            in_cards = ln[3:].strip().lower() in ('cards', 'flashcards'); continue
        m = CARD_RE.match(ln)
        if not (in_cards and m):
            continue
        body, cid, _ = strip_tags_id(m.group(2))
        if cid:
            continue
        h = hashlib.md5((prefix + body).encode()).hexdigest()
        k = 4
        while f'{prefix}-{h[:k]}' in taken:
            k += 1
        cid = f'{prefix}-{h[:k]}'; taken.add(cid)
        lines[i] = ln.rstrip() + f' ^{cid}'; changed = True
    raw = '\n'.join(lines)
    if changed and not CHECK_ONLY:
        open(path, 'w', encoding='utf-8').write(raw)
    return raw


def parse_cards(text, where):
    cards = []
    for i, ln in enumerate(text.split('\n')):
        m = CARD_RE.match(ln)
        if not m:
            continue
        kind = m.group(1)
        body, cid, tags = strip_tags_id(m.group(2))
        if kind == 'Q':
            if '::' not in body:
                err(f'{where}: card "{body[:40]}" needs "front :: back"'); continue
            front, back = [x.strip() for x in body.split('::', 1)]
            card = {'k': 'q', 'f': card_html(front), 'b': card_html(back)}
        else:
            if '{{' not in body:
                err(f'{where}: cloze card "{body[:40]}" needs {{{{...}}}}'); continue
            card = {'k': 'c', 'f': card_html(re.sub(r'\{\{(.+?)\}\}', '[…]', body)),
                    'b': card_html(re.sub(r'\{\{(.+?)\}\}', r'**\1**', body))}
        if not cid:
            err(f'{where}: card without id: {body[:40]}'); continue
        if cid in CARD_IDS:
            err(f'{where}: duplicate card id {cid} (also in {CARD_IDS[cid]})'); continue
        CARD_IDS[cid] = where
        card['id'] = cid
        if tags:
            card['t'] = tags
        cards.append(card)
    return cards


def split_sections(body):
    parts = re.split(r'^##\s+(.+?)\s*$', body, flags=re.M)
    return parts[0], [(parts[k].strip(), parts[k + 1]) for k in range(1, len(parts), 2)]


# ================================================================ notes
NOTES = {}           # module id → note dict
ALL_CARDS = []
STOP = set('''the and for with from into that this than then their there these those of in on at to by an a or as is are
be its it was were which when where who whom whose what how why use uses used using other others general approach
management treatment diagnosis evaluation overview definitions definition role specific clinical'''.split())


def spelling(s):
    """Fold British/American spelling and hyphens so 'non-immune haemorrhage' matches 'Nonimmune Hemorrhage'."""
    s = s.lower().replace('-', '')
    for a, b in (('ae', 'e'), ('oe', 'e'), ('isation', 'ization'), ('ise', 'ize'), ('our', 'or'), ('tre', 'ter')):
        s = s.replace(a, b)
    return s


def stems_of(text):
    return set(w[:6] for w in re.findall(r'[a-z][a-z0-9]{2,}', spelling(text)))


def keywords(title):
    w = re.findall(r'[a-z][a-z0-9-]{2,}', title.lower())
    return [spelling(x)[:6] for x in w if x not in STOP]


for path in sorted(glob.glob(C('notes', '*', '*.md'))):
    rel = os.path.relpath(path, ROOT)
    if os.path.basename(path).lower() == 'readme.md':
        continue
    mm = re.fullmatch(r'([og])(\d+)\.md', os.path.basename(path))
    if not mm:
        err(f'{rel}: note file names are o<chapter>.md or g<chapter>.md'); continue
    mid = mm.group(1).upper() + str(int(mm.group(2)))
    if mid not in MOD:
        err(f'{rel}: no chapter {mid}'); continue
    raw = ensure_ids(path, mm.group(1) + str(int(mm.group(2))))
    meta, body = front_matter(raw, rel)
    intro, secs = split_sections(body)
    sections, cards = [], []
    for h, txt in secs:
        if h.lower() in ('cards', 'flashcards'):
            cards += parse_cards(txt, rel)
        else:
            sections.append({'h': h, 'id': slug(h), 'html': md(txt)})
    text_all = plain(' '.join(s['html'] for s in sections))
    words = len(text_all.split())
    for c in cards:
        c['m'] = mid
    topics = check_topics(ids_list(meta.get('topics', '')), rel) or MOD[mid]['topics']
    NOTES[mid] = {'id': mid, 'title': meta.get('title') or MOD[mid]['title'], 'status': meta.get('status', 'draft'),
                  'updated': meta.get('updated', ''), 'topics': topics, 'words': words,
                  'minutes': int(meta['minutes']) if meta.get('minutes', '').isdigit() else max(5, round(words / 160)),
                  'intro': md(intro) if intro.strip() else '', 'sections': sections,
                  'cards': [c['id'] for c in cards], '_text': text_all.lower()}
    ALL_CARDS.extend(cards)

# ================================================================ glossary
glossary, gseen = [], {}
for f in sorted(glob.glob(C('glossary', '*.txt'))):
    for no, ln in enumerate(open(f, encoding='utf-8'), 1):
        ln = ln.strip()
        if not ln or ln.startswith('#'):
            continue
        parts = [p.strip() for p in ln.split('|', 2)]
        if len(parts) != 3:
            err(f'{os.path.relpath(f, ROOT)}:{no}: expected "ch | Term | definition"'); continue
        chs, term, defi = parts
        mods = parse_ch_refs(chs, f'{os.path.relpath(f, ROOT)}:{no}') if chs else []
        key = slug(term)
        if key in gseen:
            g = gseen[key]
            for mid in mods:
                if mid not in g['m']:
                    g['m'].append(mid)
            if inline(defi) not in g['d']:
                g['d'] += ' ' + inline(defi)
            continue
        g = {'id': key, 't': term, 'm': mods, 'd': inline(defi)}
        gseen[key] = g; glossary.append(g)
glossary.sort(key=lambda g: re.sub(r'^[^a-z0-9]+', '', g['t'].lower()))

# ================================================================ questions (bank)
MONTHS = {m: i + 1 for i, m in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}


def parse_session(s):
    """'DNB Oct 2024 P2 Q1 (note)' → dict(exam, session 'YYYY-MM', paper, q, reported)."""
    mm = re.match(r'^\s*(DNB|Diploma|DGO)\s+([A-Za-z]{3})[a-z]*\s+(\d{4})\s+P(\d)(?:\s+Q(\d+))?(.*)$', s, re.I)
    if not mm:
        return None
    exam = 'DNB' if mm.group(1).upper() == 'DNB' else 'DGO'
    mon = MONTHS.get(mm.group(2).lower()[:3])
    return {'exam': exam, 'session': f'{mm.group(3)}-{mon:02d}', 'paper': int(mm.group(4)),
            'q': int(mm.group(5)) if mm.group(5) else None, 'reported': 'reported' in mm.group(6).lower()}


questions = []
for f in sorted(glob.glob(C('questions', '*.md'))):
    if os.path.basename(f).upper() == 'README.MD':
        continue
    rel = os.path.relpath(f, ROOT)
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
            err(f'{rel}: question block missing id or q: {head[:80]}'); continue
        where = f"{rel} [{meta['id']}]"
        topics = check_topics(ids_list(meta.get('topics', '')), where)
        if not topics:
            err(f'{where}: add a "topics:" line (topic ids from content/topics.txt)')
        mods = parse_ch_refs(meta.get('chapters', ''), where)
        sess = [s.strip() for s in meta.get('sessions', '').split(';') if s.strip()]
        q = {'id': meta['id'], 'exam': [e.strip() for e in meta.get('exam', 'DNB,DGO').split(',') if e.strip()],
             'paper': meta.get('paper', ''), 'src': meta.get('source', 'theme'), 'sess': sess,
             'topic': meta.get('topic', ''), 'topics': topics, 'area': meta.get('area', ''),
             'm': mods, 'marks': meta.get('marks', '10'),
             'q': inline(meta['q']).replace(' / ', '<br>'), 'a': md(body)}
        questions.append(q)
ids = Counter(q['id'] for q in questions)
for k, v in ids.items():
    if v > 1:
        err(f'duplicate question id {k}')

# ================================================================ past-question corpus
PYQ = []
for no, ln in enumerate(open(C('pyq', 'corpus.txt'), encoding='utf-8'), 1):
    if not ln.strip() or ln.lstrip().startswith('#'):
        continue
    p = [x.strip() for x in ln.rstrip('\n').split('|')]
    if len(p) < 8:
        err(f'pyq/corpus.txt:{no}: expected 9 fields, got {len(p)}'); continue
    p += [''] * (9 - len(p))
    exam, sess, paper, qn, marks, tps, src, summ, url = p[:9]
    if exam not in EXAMS or not re.fullmatch(r'\d{4}-\d{2}', sess) or not paper.isdigit():
        err(f'pyq/corpus.txt:{no}: bad exam/session/paper'); continue
    tps = check_topics(ids_list(tps), f'pyq/corpus.txt:{no}')
    if not tps:
        continue
    PYQ.append({'exam': exam, 'session': sess, 'paper': int(paper), 'q': int(qn) if qn.isdigit() else None,
                'marks': marks, 'topics': tps, 'src': src or 'nbems', 's': summ, 'url': url, 'qid': None})


def same_item(a, b):
    if (a['exam'], a['session'], a['paper']) != (b['exam'], b['session'], b['paper']):
        return False
    if a['q'] and b['q']:
        return a['q'] == b['q']
    return a['topics'][0] == b['topics'][0] or a['topics'][0] in b['topics'] or b['topics'][0] in a['topics']


for q in questions:
    for s in q['sess']:
        ps = parse_session(s)
        if not ps:
            warn(f"question {q['id']}: cannot read session '{s}'"); continue
        item = dict(ps, marks=q['marks'], topics=q['topics'], src='reported' if (ps['reported'] or q['src'] == 'reported') else 'nbems',
                    s=plain(q['q'])[:140], url='', qid=q['id'])
        item.pop('reported', None)
        dup = next((x for x in PYQ if same_item(x, item)), None)
        if dup:
            dup['qid'] = dup['qid'] or q['id']
        else:
            PYQ.append(item)
PYQ.sort(key=lambda x: (x['exam'], x['session'], x['paper'], x['q'] or 99))

# ================================================================ prediction
TODAY = date.today()


def years_ago(sess):
    y, m = map(int, sess.split('-'))
    return max(0.0, (TODAY.year + (TODAY.month - 1) / 12) - (y + (m - 1) / 12))


def topic_weights(item):
    """Split one question's weight over its topics: main topic 1, each other 0.5, normalised."""
    raw = [1.0] + [0.5] * (len(item['topics']) - 1)
    s = sum(raw)
    return {t: r / s for t, r in zip(item['topics'], raw)}


# Paper-stratified estimate (docs/PREDICTION.md). For exam E and paper p:
#   s_p(t) = (w_p(t) + a * prior_p(t)) / (W_p + a)       share of paper p's questions that are on topic t
#   w_p(t) = sum over past items of paper p of 0.5^(age/half_life) * reliability * topic fraction
#   P_E(t) = 1 - prod_p (1 - s_p(t))^Q                    chance topic t appears at least once in a session
#   EQ_E(t) = Q * sum_p s_p(t)                             expected number of questions on t per session
# Stratifying by paper matters because the corpus samples papers unevenly (some sessions are known only
# for one or two papers); pooling would over-weight the topics of the best-documented papers.
DGO_FROM_DNB = {1: (1, 4), 2: (2,), 3: (3,)}   # which DNB papers inform each DGO paper's prior


def paper_topics(exam, p, items):
    ts = {t['id'] for t in TOPICS if p in t['papers'][exam]}
    for it in items:
        ts.update(it['topics'])
    return sorted(ts)


hl = PRED['half_life_years']
PREDICTION = {'generated': TODAY.isoformat(), 'params': PRED, 'exams': {}}
SHARES = {}            # (exam, paper) -> {topic: share}
for exam in ('DNB', 'DGO'):
    Q = EXAMS[exam]['questions_per_paper']
    papers = sorted(int(x) for x in EXAMS[exam]['papers'])
    alpha = PRED['prior_strength_dnb'] if exam == 'DNB' else PRED['prior_strength_dgo']
    allitems = [x for x in PYQ if x['exam'] == exam]
    cnt, last, pcount = Counter(), {}, defaultdict(Counter)
    total_w = 0.0
    for p in papers:
        items = [x for x in allitems if x['paper'] == p]
        ts = paper_topics(exam, p, items)
        w, W = defaultdict(float), 0.0
        for it in items:
            wt = 0.5 ** (years_ago(it['session']) / hl) * (0.8 if it['src'] == 'reported' else 1.0)
            for tid, frac in topic_weights(it).items():
                w[tid] += wt * frac
            W += wt
        total_w += W
        uni = {t: 1 / len(ts) for t in ts}
        if exam == 'DNB':
            prior = uni
        else:
            borrowed = defaultdict(float)
            for q in DGO_FROM_DNB.get(p, ()):
                for t, v in SHARES.get(('DNB', q), {}).items():
                    if t in uni:
                        borrowed[t] += v
            z = sum(borrowed.values()) or 1
            prior = {t: 0.5 * uni[t] + 0.5 * borrowed.get(t, 0) / z for t in ts}
        SHARES[(exam, p)] = {t: (w[t] + alpha * prior[t]) / (W + alpha) for t in ts}
    for it in allitems:
        for tid in it['topics']:
            cnt[tid] += 1; pcount[tid][it['paper']] += 1
            last[tid] = max(last.get(tid, ''), it['session'])
    sessions = sorted({x['session'] for x in allitems})
    PREDICTION['exams'][exam] = {'n_items': len(allitems), 'n_sessions': len(sessions), 'sessions': sessions,
                                 'questions_per_session': Q * len(papers), 'effective_weight': round(total_w, 2),
                                 'items_per_paper': {p: sum(1 for x in allitems if x['paper'] == p) for p in papers}}
    for t in TOPICS:
        sp = {p: SHARES[(exam, p)][t['id']] for p in papers if t['id'] in SHARES[(exam, p)]}
        if not sp:
            continue
        t.setdefault('pred', {})[exam] = {'sp': sp, 'n': cnt[t['id']], 'np': dict(pcount[t['id']]),
                                         'last': last.get(t['id'], '')}

# ================================================================ updates feed
UPDATES = []
for path in sorted(glob.glob(C('updates', '*.md'))):
    if os.path.basename(path).lower() == 'readme.md':
        continue
    rel = os.path.relpath(path, ROOT)
    meta, _ = front_matter(open(path, encoding='utf-8').read(), rel)
    for k in ('date', 'title', 'org', 'type', 'topics', 'source'):
        if not meta.get(k):
            err(f'{rel}: front matter needs "{k}:"')
    uid = re.sub(r'\.md$', '', os.path.basename(path))
    raw = ensure_ids(path, 'u' + re.sub(r'[^a-z0-9]', '', uid.lower())[:12])
    meta, body = front_matter(raw, rel)
    intro, parts = split_sections(body)
    secs, cards = [], []
    for h, txt in parts:
        if h.lower() in ('cards', 'flashcards'):
            cs = parse_cards(txt, rel)
            for c in cs:
                c['m'] = 'U:' + uid
            cards += cs
        else:
            secs.append({'h': h, 'id': slug(h), 'html': md(txt)})
    ALL_CARDS.extend(cards)
    topics = check_topics(ids_list(meta.get('topics', '')), rel)
    UPDATES.append({'id': uid, 'date': meta.get('date', ''), 'title': meta.get('title', ''), 'org': meta.get('org', ''),
                    'type': meta.get('type', ''), 'topics': topics, 'src': meta.get('source', ''),
                    'supersedes': meta.get('supersedes', ''), 'india': meta.get('india', '').lower() in ('yes', 'true', '1'),
                    'intro': md(intro) if intro.strip() else '', 'sections': secs, 'cards': [c['id'] for c in cards]})
UPDATES.sort(key=lambda u: u['date'], reverse=True)

# momentum: a topic with a guideline/law/trial update in the last N years gets a share bump
mom_cut = TODAY.year - PRED['momentum_years']
MOMENTUM = set()
for u in UPDATES:
    if u['date'][:4].isdigit() and int(u['date'][:4]) >= mom_cut:
        MOMENTUM.update(u['topics'])
for exam in ('DNB', 'DGO'):
    Q = EXAMS[exam]['questions_per_paper']
    for t in TOPICS:
        pr = t.get('pred', {}).get(exam)
        if not pr:
            continue
        bump = 1.25 if t['id'] in MOMENTUM else 1.0
        sp = {p: min(0.5, v * bump) for p, v in pr.pop('sp').items()}
        miss = 1.0
        for v in sp.values():
            miss *= (1 - v) ** Q
        pr['p'] = round(1 - miss, 3)
        pr['eq'] = round(Q * sum(sp.values()), 3)
        pr['sp'] = {p: round(v, 4) for p, v in sp.items()}
        pr['tier'] = 'A' if pr['p'] >= PRED['tier_a'] else 'B' if pr['p'] >= PRED['tier_b'] else 'C'
        pr['mom'] = t['id'] in MOMENTUM

# ================================================================ modules: notes, yield, time
qs_by_mod, qs_by_topic = defaultdict(list), defaultdict(list)
for q in questions:
    for mid in q['m']:
        qs_by_mod[mid].append(q['id'])
    for tid in q['topics']:
        qs_by_topic[tid].append(q['id'])
pyq_by_topic = defaultdict(list)
for i, x in enumerate(PYQ):
    for tid in x['topics']:
        pyq_by_topic[tid].append(i)
cards_by_mod = defaultdict(list)
for c in ALL_CARDS:
    cards_by_mod[c['m']].append(c['id'])

for m in MODULES:
    note = NOTES.get(m['id'])
    pages = m['p2'] - m['p1'] + 1
    m['pages'] = pages
    m['note'] = bool(note)
    m['status'] = note['status'] if note else 'none'
    m['words'] = note['words'] if note else 0
    m['cards'] = len(cards_by_mod[m['id']])
    # time to complete the module once, in minutes
    m['min'] = (note['minutes'] + round(m['cards'] * 0.4) + 3) if note else round(pages * 3.5)
    m['qids'] = sorted(set(qs_by_mod[m['id']]))
    for exam in ('DNB', 'DGO'):
        y = 0.0
        for tid in m['topics']:
            pr = TOPIC[tid].get('pred', {}).get(exam)
            if pr:
                y += pr['eq'] / max(1, len(TOPIC[tid]['mods']))
        m.setdefault('y', {})[exam] = round(y, 3)   # expected questions per exam session attributable to this chapter
    # concept coverage by the note (keyword heuristic, see docs/COVERAGE.md)
    cov = []
    if note:
        txt = note['_text']
        stems = stems_of(txt)
        for t, pg, lvl in m['concepts']:
            if lvl > 2:
                continue
            kw = keywords(t)
            ok = (not kw) or (sum(k in stems for k in kw) / len(kw) >= 0.6)
            cov.append(ok)
    m['cov'] = round(sum(cov) / len(cov), 2) if cov else 0.0

for b in 'OG':
    for exam in ('DNB', 'DGO'):
        ranked = sorted([m for m in MODULES if m['book'] == b], key=lambda m: -m['y'][exam])
        for i, m in enumerate(ranked):
            m.setdefault('yr', {})[exam] = i + 1

# A note's intro may state its yield rank ("57th (DNB) and 51st (DGO) of the 68 obstetrics chapters").
# Ranks are within each book and shift when updates add topic momentum, so flag stale text.
BOOK_SIZE = {b: sum(1 for m in MODULES if m['book'] == b) for b in 'OG'}
for mid, n in NOTES.items():
    m = MOD[mid]
    want = f"of the {BOOK_SIZE[m['book']]} {'obstetrics' if m['book'] == 'O' else 'gynaecology'} chapters"
    for a in re.finditer(r'(\d+)(?:st|nd|rd|th) \(DNB\) and (\d+)(?:st|nd|rd|th) \(DGO\)( of [^.;(]*)?', plain(n['intro'])):
        if (int(a.group(1)), int(a.group(2))) != (m['yr']['DNB'], m['yr']['DGO']) or (a.group(3) or '').strip() != want:
            warn(f"{mid}: intro says rank {a.group(0)!r}; the model now gives {m['yr']['DNB']}/{m['yr']['DGO']} {want}")

# ================================================================ write data
os.makedirs(D('notes'), exist_ok=True)


def dump(obj, name):
    if CHECK_ONLY:
        return
    with open(D(name), 'w', encoding='utf-8') as fh:
        json.dump(obj, fh, ensure_ascii=False, separators=(',', ':'))


if ERRORS:
    print('\n'.join('ERROR  ' + e for e in ERRORS), file=sys.stderr)
    sys.exit(1)

books_out = {'books': BOOKS, 'areas': AREAS,
             'modules': [{k: m[k] for k in ('id', 'book', 'n', 'title', 'section', 'p1', 'p2', 'pages', 'topics', 'rank',
                                             'note', 'status', 'words', 'cards', 'min', 'qids', 'y', 'yr', 'cov')}
                         for m in MODULES],
             'order': {b: [f'{b}{n}' for n in ORDER[b]] for b in 'OG'},
             'exams': EXAMS}
dump(books_out, 'books.json')
dump({m['id']: m['concepts'] for m in MODULES}, 'concepts.json')
for mid, n in NOTES.items():
    dump({k: v for k, v in n.items() if not k.startswith('_')}, f'notes/{mid}.json')
dump(ALL_CARDS, 'cards.json')
topics_out = [{'id': t['id'], 'area': t['area'], 'title': t['title'], 'papers': t['papers'], 'mods': t['mods'],
               'pred': t.get('pred', {}), 'qids': sorted(set(qs_by_topic[t['id']])), 'pyq': pyq_by_topic[t['id']],
               'upd': [u['id'] for u in UPDATES if t['id'] in u['topics']]} for t in TOPICS]
dump(topics_out, 'topics.json')
dump({'items': PYQ, 'prediction': PREDICTION}, 'pyq.json')
dump(UPDATES, 'updates.json')
dump(questions, 'questions.json')
dump(glossary, 'glossary.json')
dump({k: SITE[k] for k in ('name', 'url', 'repo', 'feedback')}, 'site.json')

# ---------------------------------------------------------------- search index
docs = []
for q in questions:
    docs.append({'k': 'Q', 't': plain(q['q'])[:160], 'x': q['topic'] + ' ' + ' '.join(q['sess']),
                 'b': plain(q['a'])[:1500], 'u': 'practice.html#q=' + q['id']})
for g in glossary:
    docs.append({'k': 'G', 't': g['t'], 'x': ', '.join(g['m']), 'b': plain(g['d'])[:300], 'u': 'glossary.html#' + g['id']})
for m in MODULES:
    bk = BOOKS[m['book']]['short']
    docs.append({'k': 'C', 't': f"{bk} {m['n']}. {m['title']}", 'x': m['section'],
                 'b': ' · '.join(x[0] for x in m['concepts'])[:700], 'u': f"learn.html#{m['id']}"})
    for t, pg, lvl in m['concepts']:
        if lvl <= 2:
            docs.append({'k': 'S', 't': t, 'x': f"{bk} {m['n']} {m['title']}" + (f' · p. {pg}' if pg else ''), 'b': '',
                         'u': f"learn.html#{m['id']}"})
for mid, n in NOTES.items():
    for s in n['sections']:
        docs.append({'k': 'N', 't': f"{n['title']}: {s['h']}", 'x': mid, 'b': plain(s['html'])[:1200],
                     'u': f"learn.html#{mid}/{s['id']}"})
for u in UPDATES:
    docs.append({'k': 'U', 't': u['title'], 'x': f"{u['org']} {u['date']}", 'b': plain(' '.join(s['html'] for s in u['sections']))[:800],
                 'u': f"updates.html#{u['id']}"})
for t in TOPICS:
    docs.append({'k': 'T', 't': t['title'], 'x': AREAS[t['area']], 'b': '', 'u': f"predict.html#{t['id']}"})
dump(docs, 'search.json')

# ---------------------------------------------------------------- coverage report
def coverage_md():
    L = ['# Content coverage', '',
         f'Generated by `tools/build.py` on {TODAY.isoformat()}. Do not edit by hand.', '',
         'For every chapter of both books: whether original notes exist, their size, the number of flashcards, ',
         'and how many of the book\'s level-1/2 headings the notes appear to cover (a keyword heuristic: a heading counts ',
         'as covered when at least 60% of its significant words occur in the notes; check the list by eye before relying on it).',
         'Yield rank is the chapter\'s place within its own book (' + ', '.join(
             f"{sum(1 for m in MODULES if m['book'] == b)} {w} chapters" for b, w in (('O', 'obstetrics'), ('G', 'gynaecology'))) +
         ') by the prediction model\'s score for each exam; a note that states its rank must match it (the build warns).', '']
    tot_notes = sum(1 for m in MODULES if m['note'])
    L += [f'**Chapters with notes:** {tot_notes} of {len(MODULES)} · **flashcards:** {len(ALL_CARDS)} · '
          f'**questions:** {len(questions)} · **past-question items:** {len(PYQ)} · **updates:** {len(UPDATES)}', '']
    for b in 'OG':
        L += [f"## {BOOKS[b]['title']} {BOOKS[b]['ed']}", '',
              '| Ch | Title | Notes | Words | Cards | Concepts covered | Yield rank DNB/DGO |', '|---|---|---|---|---|---|---|']
        for m in sorted([m for m in MODULES if m['book'] == b], key=lambda m: m['n']):
            L.append(f"| {m['n']} | {m['title']} | {m['status'] if m['note'] else '—'} | {m['words'] or ''} | "
                     f"{m['cards'] or ''} | {int(m['cov'] * 100)}% | {m['yr']['DNB']}/{m['yr']['DGO']} |")
        L.append('')
    L += ['## Concepts not yet found in the notes', '',
          'Chapters with notes only. Each item is a book heading whose keywords were not found in the notes.', '']
    for m in MODULES:
        n = NOTES.get(m['id'])
        if not n:
            continue
        stems = stems_of(n['_text'])
        miss = [t for t, pg, lvl in m['concepts'] if lvl <= 2 and keywords(t) and
                sum(k in stems for k in keywords(t)) / len(keywords(t)) < 0.6]
        if miss:
            L.append(f"- **{m['id']} {m['title']}**: " + '; '.join(miss))
    L.append('')
    return '\n'.join(L)


if not CHECK_ONLY:
    open(os.path.join(ROOT, 'docs', 'COVERAGE.md'), 'w', encoding='utf-8').write(coverage_md())

# ---------------------------------------------------------------- pages
layout = open(C('layout.html'), encoding='utf-8').read()
icons = json.loads(re.search(r'OBG_ICONS=(\{.*?\});', open(os.path.join(ROOT, 'assets/js/icons.js'), encoding='utf-8').read()).group(1))
NAV = [('index.html', 'Today', 'H'), ('learn.html', 'Learn', 'L'), ('cards.html', 'Cards', 'R'),
       ('practice.html', 'Questions', 'Q'), ('predict.html', 'High-yield', 'Y'), ('updates.html', 'Updates', 'U'),
       ('plan.html', 'Plan', 'P')]
_files = sorted(glob.glob(os.path.join(ROOT, 'assets', '*', '*'))) + sorted(glob.glob(D('*.json'))) + sorted(glob.glob(D('notes', '*.json'))) + sorted(glob.glob(C('pages', '*.html'))) + [C('layout.html')]
VERSION = hashlib.md5(b''.join(open(p, 'rb').read() for p in _files if os.path.isfile(p))).hexdigest()[:8]
pages = []
for f in sorted(glob.glob(C('pages', '*.html'))):
    name = os.path.basename(f)
    frag = open(f, encoding='utf-8').read()
    mm = re.match(r'<!--(.*?)-->\s*', frag, flags=re.S)
    meta = {}
    if mm:
        for part in mm.group(1).split('|'):
            if ':' in part:
                k, v = part.split(':', 1); meta[k.strip()] = v.strip()
        frag = frag[mm.end():]
    nav = ''.join(f'<a href="{h}" data-key="{k}"' + (' aria-current="page"' if h == name else '') +
                  f'><span class="k">[{k}]</span> {t}</a>' for h, t, k in NAV) + \
        '<button class="nav-search" type="button" id="openSearch"><span class="k">[S]</span> Search</button>'
    js = ''.join(f'<script src="assets/js/{s.strip()}?v={VERSION}" defer></script>'
                 for s in ('icons.js,' + meta.get('js', '')).split(',') if s.strip())
    frag = re.sub(r'\{\{pix:(\w+)\}\}', lambda m: '<svg class="ico" viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="currentColor" d="' + icons[m.group(1)] + '"/></svg>', frag)
    frag = frag.replace('{{n_questions}}', str(len(questions))).replace('{{n_cards}}', str(len(ALL_CARDS))) \
        .replace('{{n_pyq}}', str(len(PYQ))).replace('{{n_notes}}', str(len(NOTES))).replace('{{n_modules}}', str(len(MODULES))) \
        .replace('{{n_updates}}', str(len(UPDATES))).replace('{{n_glossary}}', str(len(glossary)))
    page = (layout.replace('{{title}}', meta.get('title', 'OBG Prep'))
            .replace('{{desc}}', meta.get('desc', 'DGO and DNB OBG preparation built on Williams Obstetrics 26e and Williams Gynecology 4e'))
            .replace('{{nav}}', nav).replace('{{content}}', frag).replace('{{scripts}}', js).replace('{{v}}', VERSION))
    pages.append(name)
    if not CHECK_ONLY:
        open(os.path.join(ROOT, name), 'w', encoding='utf-8').write(page)

if not CHECK_ONLY:
    core = ['./'] + [p for p in pages if p != '404.html'] + \
        sorted(os.path.relpath(p, ROOT) for p in glob.glob(os.path.join(ROOT, 'assets', '*', '*'))) + \
        ['manifest.webmanifest'] + sorted('data/' + os.path.basename(p) for p in glob.glob(D('*.json')))
    sw = open(C('sw.js'), encoding='utf-8').read().replace('{{v}}', VERSION).replace('{{core}}', json.dumps(core))
    open(os.path.join(ROOT, 'sw.js'), 'w', encoding='utf-8').write(sw)

for w in WARNINGS:
    print('warn   ' + w)
print(f'modules={len(MODULES)} notes={len(NOTES)} cards={len(ALL_CARDS)} questions={len(questions)} '
      f'pyq={len(PYQ)} updates={len(UPDATES)} topics={len(TOPICS)} glossary={len(glossary)} '
      f'search_docs={len(docs)} pages={len(pages)} version={VERSION}' + (' (check only)' if CHECK_ONLY else ''))

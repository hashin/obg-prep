#!/usr/bin/env python3
"""Rolling-origin backtest of the high-yield model (docs/PREDICTION.md).

For every DNB session from 2022 on, fit the paper-stratified model on the sessions strictly before it
and score it on the questions of that session:
  log score   mean log P(main topic of each held-out question | its paper)   (higher is better)
  top-k hit   share of held-out questions whose main topic is among the model's top k topics
              of that paper (k = 10, 20)
Compared: a uniform baseline (every topic of the paper equally likely), the raw empirical share
(no shrinkage), and the model for several prior strengths (alpha) and half-lives.

Reads data/pyq.json and data/topics.json (run tools/build.py first). Standard library only.
Usage: python3 tools/backtest_prediction.py [--exam DNB]
"""
import json, math, os, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = json.load(open(os.path.join(ROOT, 'data', 'pyq.json'), encoding='utf-8'))
T = json.load(open(os.path.join(ROOT, 'data', 'topics.json'), encoding='utf-8'))
EXAM = sys.argv[sys.argv.index('--exam') + 1] if '--exam' in sys.argv else 'DNB'
ITEMS = [x for x in P['items'] if x['exam'] == EXAM]
PAPERS = sorted({x['paper'] for x in ITEMS})
SESS = sorted({x['session'] for x in ITEMS})


def age(s_from, s_to):
    y1, m1 = map(int, s_from.split('-')); y2, m2 = map(int, s_to.split('-'))
    return max(0.0, (y2 + (m2 - 1) / 12) - (y1 + (m1 - 1) / 12))


def tw(item):
    raw = [1.0] + [0.5] * (len(item['topics']) - 1)
    s = sum(raw)
    return {t: r / s for t, r in zip(item['topics'], raw)}


def fit(train, target_sess, p, alpha, hl):
    ts = {t['id'] for t in T if p in t['papers'].get(EXAM, [])}
    items = [x for x in train if x['paper'] == p]
    for it in items:
        ts.update(it['topics'])
    w, W = defaultdict(float), 0.0
    for it in items:
        wt = (0.5 ** (age(it['session'], target_sess) / hl) if hl else 1.0) * (0.8 if it['src'] == 'reported' else 1.0)
        for t, f in tw(it).items():
            w[t] += wt * f
        W += wt
    n = len(ts)
    if alpha is None:            # raw empirical share with a tiny floor so log score stays finite
        return {t: (w[t] + 1e-3) / (W + 1e-3 * n) for t in ts}
    return {t: (w[t] + alpha / n) / (W + alpha) for t in ts}


def run(alpha, hl, uniform=False):
    logs, hit10, hit20, any20, n = 0.0, 0, 0, 0, 0
    for s in SESS:
        if s < '2022-01':
            continue
        train = [x for x in ITEMS if x['session'] < s]
        test = [x for x in ITEMS if x['session'] == s]
        for p in PAPERS:
            tp = [x for x in test if x['paper'] == p]
            if not tp:
                continue
            sh = fit([] if uniform else train, s, p, 1.0 if uniform else alpha, hl)
            rank = sorted(sh, key=lambda t: (-sh[t], t))
            for it in tp:
                t = it['topics'][0]
                pr = sh.get(t, min(sh.values()) * 0.5)
                logs += math.log(pr); n += 1
                hit10 += t in rank[:10]; hit20 += t in rank[:20]
                any20 += any(x in rank[:20] for x in it['topics'])
    return logs / n, hit10 / n, hit20 / n, any20 / n, n


rows = [('uniform baseline', *run(1, 4, uniform=True))]
rows.append(('empirical share, no prior', *run(None, 4)))
for a in (3, 6, 12, 24, 48):
    for hl in (2, 4, 8, None):
        rows.append((f'alpha={a:<3} half-life={hl or "none"}', *run(a, hl)))
print(f'{EXAM}: rolling-origin backtest over sessions from 2022 ({rows[0][5]} held-out questions)\n')
print(f'{"model":34} {"log score":>9} {"top-10":>7} {"top-20":>7} {"any-20":>7}')
for name, ls, h10, h20, a20, n in rows:
    print(f'{name:34} {ls:9.3f} {h10:7.1%} {h20:7.1%} {a20:7.1%}')
print('(uniform baseline ranks tied topics alphabetically, i.e. arbitrarily; any-20 = any of the question\'s topics in the top 20)')

# ---- How often does a held-out question's main topic repeat an earlier one, versus chance?
area = {t['id']: t['area'] for t in T}
rep, chance, n = 0, 0.0, 0
rep_a, chance_a = 0, 0.0
for s in SESS:
    if s < '2022-01':
        continue
    train = [x for x in ITEMS if x['session'] < s]
    seen = {t for x in train for t in x['topics']}
    for p in PAPERS:
        ts = {t['id'] for t in T if p in t['papers'].get(EXAM, [])}
        seen_p = {t for x in train if x['paper'] == p for t in x['topics']}
        for it in (x for x in ITEMS if x['session'] == s and x['paper'] == p):
            t = it['topics'][0]
            rep += t in seen; n += 1
            chance += len(ts & seen) / len(ts)
            # same paper, same topic
            rep_a += t in seen_p; chance_a += len(ts & seen_p) / len(ts)
print(f'\nRepeat rate: {rep / n:.1%} of held-out questions were on a topic asked before in any {EXAM} paper '
      f'(a random topic of that paper would be: {chance / n:.1%}).')
print(f'Same paper: {rep_a / n:.1%} repeat a topic asked before in that paper (random: {chance_a / n:.1%}).')

# ---- Area level: are areas more predictable than topics?
def area_score(alpha, uniform=False):
    logs, n = 0.0, 0
    for s in SESS:
        if s < '2022-01':
            continue
        train = [x for x in ITEMS if x['session'] < s]
        for p in PAPERS:
            ts = {t['id'] for t in T if p in t['papers'].get(EXAM, [])}
            areas = sorted({area[t] for t in ts})
            prior = {a: sum(area[t] == a for t in ts) / len(ts) for a in areas}
            w, W = defaultdict(float), 0.0
            if not uniform:
                for it in (x for x in train if x['paper'] == p):
                    wt = 0.5 ** (age(it['session'], s) / 4)
                    a = area.get(it['topics'][0])
                    if a in prior:
                        w[a] += wt; W += wt
            for it in (x for x in ITEMS if x['session'] == s and x['paper'] == p):
                a = area.get(it['topics'][0])
                if a not in prior:
                    continue
                logs += math.log((w[a] + alpha * prior[a]) / (W + alpha)); n += 1
    return logs / n
print(f'\nArea level (16 areas), log score: baseline (areas in proportion to their topic count) '
      f'{area_score(1, True):.3f} · model alpha=12 {area_score(12):.3f} · alpha=3 {area_score(3):.3f}')

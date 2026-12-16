# High-yield prediction: method, backtest and limits

Code: `tools/build.py` (section "prediction"). Parameters: `content/site.json` → `prediction`.
Backtest: `python3 tools/backtest_prediction.py` (run the build first). Data: `content/pyq/corpus.txt`
plus the `sessions:` lines of `content/questions/*.md`.

## 1. What the model estimates

For each exam E (DNB, DGO), each theory paper p and each topic t:

- **s_p(t)**, the share of paper p's questions that will be on topic t;
- **P_E(t) = 1 − Π_p (1 − s_p(t))^Q**, the chance that t appears at least once in a session
  (Q = 10 questions per paper);
- **EQ_E(t) = Q · Σ_p s_p(t)**, the expected number of questions on t per session.

Topic shares are estimated per paper (stratified), not pooled, because the corpus samples papers
unevenly: some sessions are known for one paper only. Pooling would over-weight the topics of the
best-documented papers.

### Estimator

```
s_p(t) = ( w_p(t) + α · prior_p(t) ) / ( W_p + α )

w_p(t) = Σ over past items i of paper p:  0.5^(age_i / h) · r_i · f_i(t)
W_p    = Σ over past items i of paper p:  0.5^(age_i / h) · r_i
```

- `age_i` in years; half-life **h = 4 years** (recency weighting).
- `r_i` = 1 for items seen in the official paper (`nbems`), 0.8 for `reported` items.
- `f_i(t)`: a question tagged with several topics splits its weight: main topic 1, each other 0.5,
  normalised to sum to 1.
- `prior_p(t)`: **DNB**: uniform over the topics that the syllabus places in paper p
  (`content/topics.txt`). **DGO**: 0.5 × uniform + 0.5 × the DNB shares of the matching papers
  (DGO P1 ← DNB P1 + P4; P2 ← P2; P3 ← P3), because DGO has few documented papers.
- **α = 48** (prior strength, in questions). See §3 for why.
- **Momentum:** a topic with an entry in the updates feed dated in the last 3 years gets
  s_p(t) × 1.25 (capped at 0.5). Examiners like recent guideline changes; this is a judgement, not
  a fitted parameter.
- **Tiers:** A if P ≥ 0.40, B if P ≥ 0.20, else C.
- **Chapter yield** (used by the planner in triage mode): Σ over the chapter's topics of
  EQ(t) / (number of chapters linked to t), divided by the chapter's study minutes.

## 2. Data (December 2026)

| | DNB | DGO |
|---|---|---|
| Items | 129 | 22 |
| Sessions | 10 (Apr 2016 – Dec 2025) | 5 (Dec 2023 – Jun 2026) |
| Items per paper | P1 23 · P2 39 · P3 28 · P4 39 | P1 9 · P2 0 · P3 13 |

The record is incomplete: a full session is 40 DNB or 30 DGO questions. Papers were traced from
the NBEMS archive's indexed copies (the archive itself sits behind a Cloudflare challenge that we do
not bypass). Each item carries its source URL.

## 3. Backtest: does the past predict the next paper?

Rolling origin: for every DNB session from 2022 on, fit on the sessions strictly before it, then score
on that session's questions (90 questions in total). Log score = mean log P(the question's main topic
| its paper); higher is better. Top-k = share of questions whose main topic was in the model's top k
topics of that paper.

| Model | Log score | Top-10 | Top-20 |
|---|---|---|---|
| Uniform over the paper's syllabus topics | **−3.957** | 21.1% | 37.8% |
| Empirical share, no prior | −6.840 | 23.3% | 37.8% |
| α = 3, h = 4 | −4.646 | 23.3% | 37.8% |
| α = 12, h = 4 (the first version of this site) | −4.203 | 23.3% | 37.8% |
| α = 24, h = 4 | −4.092 | 23.3% | 37.8% |
| **α = 48, h = 4 (current)** | −4.037 | 23.3% | 37.8% |
| Pooled across papers, α = 48 | −3.973 | | |

Paired against the uniform model, α = 12 was worse by 0.246 nats per question (bootstrap 95% CI
−0.375 to −0.120); α = 48 by 0.080 (−0.135 to −0.023). The half-life barely matters (h = 2, 4, 8, ∞
change the log score by < 0.05).

Two more checks:

- **Repetition.** 31.1% of held-out questions repeated a topic already asked in the same paper; a
  topic drawn at random from that paper's syllabus would have been "already asked" 32.2% of the time.
  Across any paper: 57.8% vs 52.3%. Repetition is at or near chance.
- **Areas.** At the level of 16 areas the model also did not beat a baseline that gives each area its
  share of syllabus topics (−2.383 vs −2.305).

**Conclusion.** With this corpus, the topics of past DNB papers carry no detectable information about
the topics of the next one beyond the syllabus itself. NBEMS examiners spread questions across the
syllabus. This is the opposite of the common belief that "NBEMS repeats questions", at least at the
level of topics; it cannot exclude a small effect (90 test questions give a standard error of about
0.03–0.07 nats) or repetition of specific classic questions within a topic.

What does carry signal is **breadth**: over the decade, topics that the syllabus places in two or
more DNB papers drew 1.31 questions each, single-paper topics 0.57 (DGO: 0.37 vs 0.10). This is
partly circular, because the paper assignments in `topics.txt` were made with the syllabus *and* the
past papers in view, but most assignments follow the syllabus wording.

## 4. Decisions that follow (see DECISIONS.md D-043, D-044)

1. **α raised from 12 to 48**, the best finite value tested. Shares now sit close to the syllabus
   prior, so P(t) mostly reflects how many papers t can appear in, nudged by past frequency and
   momentum.
2. **The site says so.** The High-yield page shows a "How reliable is this?" box with these results
   and the in-sample share of past questions per tier (A ≈ 22%, B ≈ 67%, C ≈ 10% for DNB).
3. **Coverage first.** The planner covers every chapter when time allows (mode "complete") and uses
   yield only to order chapters when it does not (mode "triage"). The owner's "nothing missed"
   requirement (D-002) is also the evidence-based strategy.
4. **Tier A is still useful** for choosing which full answers to write and which cards to cram in the
   sprint: if every topic is roughly equally likely within a paper, topics that span papers really
   are worth more.

## 5. Limitations and how to improve

- **Missing papers.** Missing-at-random is assumed. If the papers we found were found *because*
  they were discussed online (e.g. unusual questions), shares are biased. Add every paper you can,
  whole papers first.
- **Topic granularity.** 145 topics. Coarser topics would repeat more by construction; finer topics
  would repeat less. The choice follows the books' chapter structure.
- **Labelling.** Topic tags were assigned by one person (Claude) from paraphrases. A second labeller
  would let us measure agreement.
- **DGO** has 22 items and none for Paper 2; its estimates are mostly the prior.
- **Re-run the backtest after adding papers:** `python3 tools/build.py && python3
  tools/backtest_prediction.py` (add `--exam DGO` once DGO has ≥ 3 full sessions). If a model with
  smaller α starts beating the uniform baseline on held-out sessions, lower α and record it in
  DECISIONS.md.
- **Alternative models worth testing** once the corpus is larger: a hierarchical model with
  area → topic structure; a model of examiner "cycles" (topics returning after a gap); question-level
  similarity (embedding) rather than topic labels.

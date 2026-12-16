# Spaced repetition on obg.prep

Code: `assets/js/fsrs.js` (scheduler, pure functions), `assets/js/cards.js` (review screen),
`assets/js/practice.js` (essay questions), `tests/fsrs.test.js`.

## Why spaced retrieval

- **Retrieval practice** (testing yourself) produces more long-term retention than re-reading the
  same material for the same time: Roediger & Karpicke, *Psychol Sci* 2006;17:249–55; in medical
  residents, Larsen, Butler & Roediger, *Med Educ* 2009;43:1174–81.
- **Spacing**: the optimal gap grows with the retention interval (Cepeda et al., *Psychol Bull*
  2006;132:354–80; *Psychol Sci* 2008;19:1095–102). For an exam 1–3 years away, gaps of weeks to
  months are needed, which no fixed timetable can manage for thousands of facts.
- Both rated "high utility" in Dunlosky et al., *Psychol Sci Public Interest* 2013;14:4–58; the
  techniques most students use (highlighting, re-reading, summarising) rated low.
- **Pretesting** before reading improves learning of the read material even when the pretest is
  failed: Richland, Kornell & Kao, *J Exp Psychol Appl* 2009;15:243–57.

## Why FSRS-6 (and not SM-2)

FSRS (Ye, Su & Cao, KDD 2022; Su et al., IEEE TKDE 2023) models each card with difficulty D,
stability S and retrievability R and fits 21 weights to millions of reviews. In the open
[srs-benchmark](https://github.com/open-spaced-repetition/srs-benchmark) it predicts recall better
than SM-2 and its variants, which in practice means the same retention for fewer reviews. Its key
lever is a **target retention**: cards come back when predicted recall falls to, say, 90%.

## Model (as implemented)

```
R(t, S) = (1 + F·t/S)^(−w20)          F = 0.9^(−1/w20) − 1      (R = 0.9 when t = S)
interval(S) = S/F · (r^(−1/w20) − 1)  for target retention r, rounded, 1 ≤ ivl ≤ days to exam + 14
```

- New card: S₀ = w[g−1], D₀ = w4 − e^(w5·(g−1)) + 1.
- Difficulty update with linear damping and mean reversion towards D₀(Easy).
- Successful recall: S' = S·(1 + e^w8 · (11 − D) · S^(−w9) · (e^(w10·(1−R)) − 1) · hard/easy factor).
- Lapse: S' = min(w11 · D^(−w12) · ((S+1)^w13 − 1) · e^(w14·(1−R)), S / e^(w17·w18)).
- Same-day reviews: S' = S · e^(w17·(g − 3 + w18)) · S^(−w19).
- Default FSRS-6 weights (py-fsrs 6 / ts-fsrs). They are population defaults; once students share
  review logs (`obg:log` in a backup file) they can be refitted with the FSRS optimizer.

## Choices made for this site

| Choice | Value | Reason |
|---|---|---|
| Target retention | 0.90 default; 0.85 / 0.93 selectable (Plan) | review load roughly doubles from 0.90 to 0.95; 0.93 only for the last months |
| Learning steps | 1 min, 6 min; relearn 10 min | a new card is seen two or three times in the first session, then joins the daily queue |
| Day boundary | 04:00 local | night-duty sessions after midnight count as the same day |
| Maximum interval | days to exam + 14 | no card is scheduled after the exam |
| Fuzz | FSRS ranges: ±15% of the part of the interval between 2.5 and 7 d, ±10% of 7–20 d, ±5% beyond; deterministic per card | spreads cards learned together so they do not all fall due on one day; previews match the real schedule |
| Grades | Again · Hard · Good · Easy (keys 1–4) | FSRS standard; "Good" is the normal answer |
| Queue order | learning → due reviews (higher-yield chapters first, then lower retrievability) → new | when time runs out the most valuable reviews are done |
| Essays | each model-answer question has its own FSRS state (`obg:qsrs`) | the same rule for facts and for answer structure |

## Card writing (see CONTENT-GUIDE.md)

One fact per card; short backs; "why" and "what next" over bare recall; numbers as cloze cards;
2–3 cards per chapter marked `#pre` for the pretest.

## Tests

`node tests/fsrs.test.js` checks monotonic intervals, retention trade-off and the exam cap. With
default weights and Good every time, intervals are 2, 11, 46, 163, 497, 1342 days.

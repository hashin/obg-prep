# Content guide

How to add or change anything students see. Everything lives in `content/` as plain text. After any
change run `python3 tools/build.py` (or `--check` to validate only) and commit the sources **and** the
generated files (`data/`, root `*.html`, `sw.js`, `docs/COVERAGE.md`).

You can edit on GitHub's web editor: open the file, click the pencil, commit. Then run the build
locally or ask a Claude session to run it.

Rules that apply to every file:

- **Original writing only.** Never paste text from Williams or any other book. Facts, numbers and
  classifications are fine in your own words. Cite the chapter and page: `(Obs 41, p.761)`.
- **Ids are permanent.** Topic ids and card ids (` ^o41-7c2a`) key the students' saved progress.
  Never change or reuse one. To retire a card, delete the line; its history becomes inert.
- **Medical facts:** prefer the book; where a newer guideline changes the book, say so in the note
  and add an entry to the updates feed with source and year.

---

## 1. Chapter notes and flashcards — `content/notes/obs/oNN.md`, `content/notes/gyn/gNN.md`

One file per chapter. `o41.md` = Williams Obstetrics 26e chapter 41; `g35.md` = Williams Gynecology
4e chapter 35. The Learn page shows the file's sections in order; the build checks the notes against
the book's headings and lists what is missing in `docs/COVERAGE.md`.

```markdown
---
title: Obstetrical Hemorrhage            (optional; defaults to the book's chapter title)
topics: pph, aph-abruption, previa-accreta   (optional; defaults to the topics linked to the chapter)
status: draft | reviewed                 (reviewed = checked by a clinician)
updated: 2026-12-16
minutes: 35                              (optional; otherwise words ÷ 160)
---
One-line orientation paragraph (optional).

## In 60 seconds
The whole chapter in 6–10 bullets. A student on a 5-minute break reads only this.

## <Concept section>
Explain from first principles for a weak MBBS graduate: what it is, why it happens, how to
recognise it, what to do, with numbers. Use as many sections as the chapter needs; follow the
book's own heading order so the coverage check can match them.

## Numbers to know
| Item | Value |
|---|---|

## Exam angle
Past questions on this chapter (session, paper) and a 6–8 heading answer skeleton for each.

## India & updates
National programmes, Acts, FOGSI/ICMR/MoHFW guidance, and links to entries in the updates feed.

## Cards
Q: What is the definition of primary PPH? :: Blood loss ≥1000 mL, or any loss with signs of hypovolaemia, within 24 h of birth #pre
C: The first-line uterotonic for PPH prevention is {{oxytocin 10 IU IM/IV}}.
```

Markdown supported: `#`–`####` headings inside sections, `-` and `1.` lists (indent two spaces to
nest), `| tables |`, `**bold**`, `*italic*`, `==highlight==`, `` `code` ``, `[link](url)`,
`[[Glossary term]]` (links to the glossary entry), `->` (becomes →), `>=`/`<=` (≥/≤).
Callouts: a block of lines starting `> ` becomes a note box; `> ! ` makes it a warning box.

### Cards

- `Q: front :: back` — a question card. `C: sentence with {{hidden part}}` — a cloze card.
- Add `#pre` to mark the 2–3 cards shown as the chapter's pretest (shown *before* reading).
- Other `#tags` are free (e.g. `#numbers`, `#drug`) and appear on the card.
- **Do not type ids.** The build adds ` ^o41-7c2a` to each new card line and writes it back into the
  file. Commit the file after building so the ids stay.
- One fact per card. Keep the back under ~25 words. Prefer "why" and "what next" cards to bare
  recall. Make cards for every number in *Numbers to know*.
- Aim for 25–60 cards per chapter, more for tier A topics.

### Writing standard

- Every book heading at level 1 and 2 should be explained or deliberately marked "not examined"
  with a reason. COVERAGE.md shows what the check could not find.
- Write for the weakest reader first, then compress: define every term the first time, give the
  mechanism before the management, give doses with route and interval.
- Mark Indian practice where it differs from the US text (e.g. MgSO₄ Pritchard regimen widely used
  in India; DIPSI 75 g non-fasting test for GDM).
- If the intro states the chapter's yield rank, copy it from `docs/COVERAGE.md` in exactly this form:
  `The model ranks the chapter **57th (DNB)** and **51st (DGO)** of the 68 obstetrics chapters.`
  (gynaecology: `of the 46 gynaecology chapters`). Ranks are within each book, not out of 114, and
  shift when a new update adds momentum to a chapter's topics; the build warns when the text is stale.

## 2. Topics — `content/topics.txt`

```
id | area | title | DGO papers | DNB papers | Obstetrics chapters | Gynecology chapters
pph | HEM | Postpartum haemorrhage | 2 | 2,4 | 42 |
```

Area codes are listed in the file header. Every chapter of both books must be linked to at least one
topic (the build warns otherwise). Adding a topic is safe; renaming an id breaks saved progress.

## 3. Learning order — `content/curriculum.txt`

`O:` and `G:` lists of chapter numbers. Every chapter appears exactly once. This is the order for a
student starting at the beginning; late joiners are re-ordered by predicted yield automatically.

## 4. Adding a past paper — `content/pyq/corpus.txt`

One line per question (or clearly separate part):

```
exam | session | paper | q | marks | topics | source | summary | url
DNB | 2025-06 | 3 | 7 | 10 | hormonal-contraception, mec | nbems | Injectable contraceptives, eligibility criteria, implants | https://natboard.edu.in/...
```

- `session` is `YYYY-MM`. `topics`: first = main topic. `source`: `nbems` (seen in the official
  paper) or `reported` (third-party report; wording may differ).
- `summary` is our paraphrase, not the official wording.
- Add a whole paper at once if you can: the prediction weights papers, and a partial paper biases it
  less than you might think but still biases it (see PREDICTION.md).
- From a PDF you downloaded by hand: `python3 tools/import_nbems_paper.py paper.pdf --exam DNB
  --paper 2 --session "DNB Dec 2025 P2"` drafts question blocks into `content/questions/inbox/`.
  Copy one line per question into corpus.txt, tag topics, rebuild. Do not commit the PDF.
- The prediction, the High-yield page and every chapter's "Asked in the exam" list update on build.

## 5. Model answers (question bank) — `content/questions/*.md`

Format: `content/questions/README.md`. Add `topics:` (topic ids) and `chapters:` (e.g. `41, 42, G7`:
bare numbers are Obstetrics chapters, `G` prefix = Gynecology). A question with a `sessions:` line
also counts in the past-question corpus; do not add it twice.

## 6. Guideline updates — `content/updates/*.md`

One file per update; the file name is its id (e.g. `2023-who-pph-bundle.md`). Keep the name.

```markdown
---
date: 2023-10-03                 (publication date)
title: WHO recommends a PPH treatment bundle (E-MOTIVE)
org: WHO
type: guideline | trial | law | programme | drug | staging | data
topics: pph
source: https://... (primary source; journal DOI or the official page)
supersedes: (optional) what it replaces, e.g. "FIGO 2009 staging"
india: yes (optional; marks Indian laws, programmes and guidance)
---
One-paragraph summary.

## What changed
## What the book says (and what to write now)
## Exam angle
## Cards
Q: ... :: ...
```

A topic with an update in the last 3 years gets a small boost in the prediction ("momentum").
Verify every update against its primary source and give the year.

## 7. Glossary — `content/glossary/*.txt`

`chapters | Term | definition` with chapters as in §5 (`41` or `G7`, comma-separated). A term that
appears twice is merged. Use `[[Term]]` in notes to link to it.

## 8. Pages — `content/pages/*.html`

Fragments wrapped by `content/layout.html`. The first line is
`<!-- title: … | desc: … | js: a.js,b.js -->`. `{{pix:name}}` inserts a pixel icon
(`assets/js/icons.js`). Navigation is defined in `tools/build.py` (`NAV`).

## 9. After editing

```
python3 tools/build.py
node tests/fsrs.test.js && node tests/planner.test.js && node tests/smoke.js
```

Read the build's warnings. Then commit everything, including the generated files.

# obg.prep

A free, fast, offline-capable study site for the NBEMS **DNB Obstetrics & Gynaecology** (3 years,
4 theory papers) and **DGO / NBEMS Diploma in OBG** (2 years, 3 theory papers) theory examinations,
built on *Williams Obstetrics* 26e and *Williams Gynecology* 4e. Live at
[obgprep.hashin.me](https://obgprep.hashin.me).

- **Today:** one-minute setup (exam, date, minutes a day, areas already done), then a session sized to
  the time you have right now: due flashcards first, then the next chapter, then an answer drill.
- **Learn:** all 114 chapters of both books as modules: pretest → notes → flashcards, with the book's
  headings as a checklist, past questions, guideline updates and glossary terms for each chapter.
- **Cards:** spaced repetition with FSRS-6 (target retention 85/90/93%).
- **Questions:** NBEMS-style 10-mark questions with original model answers, scheduled by FSRS;
  5-minute outline drills; timed mock paper.
- **High-yield:** topic probabilities for each exam from past papers, with an honest backtest.
- **Updates:** guideline, trial and law changes since the books, each with cards.
- **Plan:** a plan recomputed every day from days left, minutes a day and progress; triage mode when
  time is short. Backup and restore of progress.

No framework, no tracking, no accounts. Progress is stored only in the student's browser.

## For maintainers

Start with [CLAUDE.md](CLAUDE.md). Then:

| Doc | What it holds |
|---|---|
| [docs/DEVLOG.md](docs/DEVLOG.md) | next steps and the history of each work session |
| [docs/DECISIONS.md](docs/DECISIONS.md) | every design decision and its reason (owner's and Claude's) |
| [docs/CONTENT-GUIDE.md](docs/CONTENT-GUIDE.md) | how to add notes, cards, past papers, updates, glossary |
| [docs/COVERAGE.md](docs/COVERAGE.md) | generated: notes, cards and questions per chapter; missing book headings |
| [docs/PREDICTION.md](docs/PREDICTION.md) | the high-yield model, its backtest and limits |
| [docs/SRS.md](docs/SRS.md) | spaced repetition: evidence, FSRS-6, settings |
| [docs/FEEDBACK.md](docs/FEEDBACK.md) | collecting feedback (webhook to a Google Sheet) and turning it into fixes |
| [docs/ROADMAP.md](docs/ROADMAP.md) | what to build next |

```
content/                sources you edit (see docs/CONTENT-GUIDE.md)
  notes/obs/oNN.md      chapter notes + cards, Williams Obstetrics 26e
  notes/gyn/gNN.md      chapter notes + cards, Williams Gynecology 4e
  books/                chapter lists and headings of both books (page-referenced)
  topics.txt            topic taxonomy linking books, papers, questions and predictions
  curriculum.txt        default learning order
  pyq/corpus.txt        past-question corpus
  questions/*.md        model answers
  updates/*.md          guideline / trial / law updates
  glossary/*.txt        glossary
  pages/*.html          page bodies (wrapped by layout.html)
  site.json             exams, papers, feedback channels, model parameters
assets/                 CSS, JS (fsrs.js, planner.js, one script per page)
tools/                  build.py, backtest_prediction.py, import_nbems_paper.py, OCR helpers
tests/                  fsrs, planner and Playwright smoke tests
data/, *.html, sw.js    build output (committed: GitHub Pages serves the repository as is)
```

## Build and test

```bash
python3 tools/build.py
```

```bash
node tests/fsrs.test.js && node tests/planner.test.js && node tests/smoke.js
```

Preview with `python3 -m http.server 8000` and open http://localhost:8000.

## Copyright

Notes, cards, model answers and glossary definitions are original text written for this site. The
books' chapter titles, headings and page numbers are used only as a reading index; no textbook text
is reproduced. Textbook and question-paper PDFs are never committed (`.gitignore`).

Deployment and custom domain: see [DEPLOY.md](DEPLOY.md).

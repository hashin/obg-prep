# CLAUDE.md — start here

obg.prep is a free static study site for the NBEMS **DGO** and **DNB Obstetrics & Gynaecology** theory
exams, built on *Williams Obstetrics* 26e and *Williams Gynecology* 4e. Owner: Hashin. Live at
obgprep.hashin.me (GitHub Pages). Plain HTML/CSS/JS + a stdlib-only Python build. No accounts, no server:
all student progress lives in the browser (localStorage, exportable).

## Read first
1. `docs/DEVLOG.md` — **Next steps** and the history of each session.
2. `docs/DECISIONS.md` — every design decision with its reason (owner's decisions included). Add to it;
   never silently reverse a decision — record the new one and why.
3. `docs/CONTENT-GUIDE.md` — file formats for notes, cards, questions, past papers, updates, topics.
4. `docs/COVERAGE.md` — generated: which chapters have notes/cards and which book concepts are missing.

## Build and test
```
python3 tools/build.py          # writes data/, root *.html, sw.js, docs/COVERAGE.md
python3 tools/build.py --check  # validate only
node tests/fsrs.test.js
node tests/planner.test.js
node tests/smoke.js             # Playwright smoke test of the built site (needs Chromium)
python3 -I tools/xref_audit.py  # after editing notes: chapter cross-references that may be wrong (D-065)
```
Commit the generated files (`data/`, root `*.html`, `sw.js`, `docs/COVERAGE.md`) with the sources:
GitHub Pages serves the repository as is.

## Hard rules
- Never commit textbook PDFs, OCR text or question-paper PDFs (`.gitignore` blocks `*.pdf`).
- Never reproduce textbook text. Notes, cards and answers are original writing; cite chapters and pages.
- Card ids (` ^o12-ab3f`) and topic ids are permanent: student progress is keyed to them.
- Do not try to bypass the Cloudflare challenge on natboard.edu.in.
- Medical facts: prefer the book, then current guidelines (cite source and year in the updates feed).
- Keep the student's time sacred: every feature must save time or improve retention for a resident
  working 12-18 hours a day.

## Map
- `content/` sources · `tools/` build and import scripts · `assets/` CSS/JS · `data/` generated JSON
- `assets/js/fsrs.js` scheduler (FSRS-6) · `planner.js` study planner · `app.js` shared helpers
- Pages are fragments in `content/pages/*.html`, wrapped by `content/layout.html`.

# Development log

Newest entry first. Each entry: what was done, what was learned, what is next.
A later session (human or Claude) should read **Next steps** first, then `docs/DECISIONS.md`.

## Next steps (keep this list current)

1. Front end for the new data (in progress): `app.js` (profile, backup, feedback dialog),
   `planner.js`, `today.js` (onboarding + Today), `learn.js`, `cards.js` (FSRS review),
   `predict.js`, `updates.js`, adapt `practice.js` (FSRS for essays, outline drill, topic filters),
   `plan.js`, `glossary.js`; pages `index, learn, cards, practice, predict, updates, plan, exam,
   glossary, chapters (redirect to learn), about, 404`; CSS for the new components.
2. Updates feed: `content/updates/*.md` (see list in DECISIONS D-05x and the candidate list below).
3. Chapter notes + flashcards in `content/notes/{obs,gyn}/`, highest predicted yield first
   (order: `docs/COVERAGE.md` "Yield rank"). Every chapter needs one; until then the Learn page shows
   the concept checklist and the book pages.
4. Docs: `docs/DESIGN.md`, `docs/CONTENT-GUIDE.md`, `docs/FEEDBACK.md`, `docs/ROADMAP.md`,
   `docs/PREDICTION.md`, `docs/SRS.md`; update README.md.
5. Verify: `python3 tools/build.py`, `node tests/fsrs.test.js`, `node tests/planner.test.js`,
   Playwright smoke test (`node tests/smoke.js`), then commit and push.

Candidate updates (verify each against its primary source before writing):
WHO 2023 PPH bundle / E-MOTIVE (NEJM 2023); FIGO 2022 PPH; heat-stable carbetocin; WOMAN-2 (2024);
ACOG 2024 Rh immune globulin before 12 weeks; CHAP trial 2022; ISSHP 2021; low-dose aspirin;
hydroxyprogesterone caproate (Makena) withdrawn 2023; WHO Labour Care Guide 2020; WHO ACTION-I and
2022 antenatal corticosteroid recommendation; FIGO 2023 endometrial cancer staging; FIGO 2018 cervical
staging; FIGO 2021 vulvar staging; WHO 2021 cervical screening (HPV DNA primary); WHO 2022 single-dose
HPV vaccine; India HPV vaccine (Cervavac) and national rollout; MTP Amendment Act 2021 and rules;
ART (Regulation) Act 2021 and Surrogacy (Regulation) Act 2021 + 2024 donor-gamete amendment;
International PCOS guideline 2023; ESHRE endometriosis 2022; fezolinetant (2023) / elinzanetant;
maternal RSV vaccine (2023); India GDM guideline (DIPSI, 2018); SRS maternal mortality ratio bulletins;
KEYNOTE-A18 and INTERLACE (cervical cancer, 2024); RUBY / NRG-GY018 (endometrial, 2023); SHAPE (2024);
LACC (2018); PARP inhibitors; mirvetuximab; US MEC 2024; FDA HPV self-collection (2024);
LaQshya, SUMAN, PMSMA, JSY/JSSK, Anemia Mukt Bharat; POCSO; Biomedical Waste Rules 2016/2018.

## 2026-12-16 — Session 1 (rebuild for two books and two tracks)

Owner's brief (verbatim summary in DECISIONS A): cover Williams Obstetrics 26e and Williams Gynecology 4e
completely, DGO (2 y) and DNB (3 y) in parallel, entry at any point, flashcards + spaced repetition,
time-poor residents, PYQ-based prediction, guideline updates, easy feedback, everything documented.

Done
- Williams Gynecology 4e PDF is a scan with no text layer; pages after 1325 are an unrelated book
  appended to the file. OCR'd pages 1-1325 with Tesseract (tools/ocr_book.py); OCR text is NOT committed.
- Chapter starts for all 46 Gyn chapters located from chapter-opener pages (PDF page = printed + 27);
  hand-cleaned outline in content/books/gyn/outline.txt (level-1 and level-2 headings).
- Obstetrics data moved to content/books/obs/.
- Topic taxonomy (145 topics), curriculum order, PYQ corpus (151 items after merging the bank),
  site.json, FSRS-6 scheduler + tests.
- New tools/build.py: modules for both books, notes with card-id write-back, questions linked to
  topics, corpus merge and de-duplication, paper-stratified prediction, updates feed, search index,
  docs/COVERAGE.md, pages, service worker.
- Existing 64 questions tagged with topic ids and Gyn chapter references.

Learned
- natboard.edu.in sits behind a Cloudflare challenge; automated download is not possible from the
  build environment (and must not be attempted). Past papers were traced through indexed copies; the
  owner can download PDFs by hand and run tools/import_nbems_paper.py.
- The corpus samples papers unevenly, so the prediction is stratified by paper (docs/PREDICTION.md).
- DGO data are thin (22 items, none yet for DGO Paper 2); DGO estimates lean on the DNB prior.

Automation
- A scheduled check-in (every 2 h) resumes this work if a usage limit interrupts it; delete it once
  the rebuild is finished (list_triggers / delete_trigger; name "Resume obg-prep rebuild after limit pause").

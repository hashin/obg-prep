# Development log

Newest entry first. Each entry: what was done, what was learned, what is next.
A later session (human or Claude) should read **Next steps** first, then `docs/DECISIONS.md`.

## Next steps (keep this list current)

1. **Chapter notes + flashcards** in `content/notes/{obs,gyn}/`, highest yield first (order:
   `docs/COVERAGE.md` "Yield rank"; format: `docs/CONTENT-GUIDE.md` §1). Every chapter needs one;
   until then the Learn page shows the book-heading checklist and the book pages.
2. **Updates feed**: 22 entries written and verified (Dec 2026). Still to add from the candidate list:
   heat-stable carbetocin, ISSHP 2021, aspirin dose, FIGO 2018 cervical and 2021 vulvar staging,
   FDA HPV self-collection, India GDM (DIPSI), LaQshya/SUMAN/PMSMA/JSSK/Anemia Mukt Bharat,
   POCSO and biomedical waste, PARP inhibitors and mirvetuximab, elinzanetant, ART Act details.
3. Gynaecology model answers for the DNB/DGO Paper 3 items in `content/pyq/corpus.txt`; gynaecology
   glossary terms (`content/glossary/06-gynaecology.txt`, chapters as `G35`).
4. Set up the feedback webhook (docs/FEEDBACK.md) and fill `content/site.json` → `feedback.webhook`.
5. After adding past papers: `python3 tools/build.py && python3 tools/backtest_prediction.py`;
   revisit α in site.json (DECISIONS D-044).
6. Roadmap items: docs/ROADMAP.md.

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

## 2026-12-16 — Session 1, part 2 (front end, docs, prediction backtest)

Done
- Front end rebuilt for both books and both tracks: Today (onboarding + time-boxed session),
  Learn (114 modules), Cards (FSRS-6), Practice (FSRS for essays, outline drill, topic filter),
  High-yield, Updates, Plan (settings, split, timeline, weekly list, backup/restore), glossary for
  module ids, chapters.html redirect, feedback dialog, footer backup, search over notes/topics/updates.
- Tests: `tests/fsrs.test.js`, `tests/planner.test.js`, `tests/smoke.js` (Playwright, desktop and phone,
  all pages, console errors, onboarding → plan flow, sideways scroll on phone). All pass.
- Docs: CONTENT-GUIDE, PREDICTION, SRS, FEEDBACK, ROADMAP; README; DECISIONS D-043 to D-064;
  GitHub issue form `.github/ISSUE_TEMPLATE/content-feedback.yml`.
- `tools/backtest_prediction.py`: rolling-origin backtest of the prediction.

Learned
- **Past DNB topics do not predict the next session's topics better than the syllabus does**
  (90 held-out questions, 2022–2025; uniform log score −3.957 vs −4.203 for α = 12). Topic repetition
  within a paper is at chance (31.1% vs 32.2%). α raised to 48; the High-yield page now says how
  reliable it is (D-044, docs/PREDICTION.md). Full coverage is the right strategy.
- Williams Gynecology 4e is © 2020 (copyright page), even though the PDF's file name says 2022.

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

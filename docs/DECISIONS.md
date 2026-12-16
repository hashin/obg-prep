# Decision log

Every decision that shapes the product, with its reason. Newest at the bottom of each section.
Format: **D-number · date · who decided** — decision. *Why.* *Alternatives considered.* *Status.*

"Owner" = the site owner (Hashin). "Claude" = a Claude Code session acting on the owner's brief.
When the owner overrules or adds a requirement, record it here first, then change the code.

---

## A. Owner requirements (the brief)

These come from the owner's instructions and are the fixed points every later decision serves.

**D-001 · 2026-12-16 · Owner** — The site serves **two tracks in parallel**: the NBEMS **DGO** (2-year post-MBBS Diploma in OBG, 3 theory papers) and the **DNB OBG** (3-year broad specialty, 4 theory papers). Both need obstetrics *and* gynaecology.

**D-002 · 2026-12-16 · Owner** — The content base is **two books**: *Williams Obstetrics* 26e and *Williams Gynecology* 4e. Every concept discussed in either book must be present on the site. Nothing should be missed.

**D-003 · 2026-12-16 · Owner** — Students **join at any point** (day 1 of residency, or a year in) and must be able to pick up from where they are, guided through an effective channel to finish in time.

**D-004 · 2026-12-16 · Owner** — Students work **12–18 hours a day**. Time is the binding constraint. The site must let them make progress in very short sessions.

**D-005 · 2026-12-16 · Owner** — Implement **flashcards and spaced repetition** plus other evidence-based study methods. Pick suitable algorithms.

**D-006 · 2026-12-16 · Owner** — Assume an MBBS graduate, but **do not assume much**: weak students must find every concept explained from the ground up.

**D-007 · 2026-12-16 · Owner** — Analyse the **whole corpus of past questions**, predict which areas are most likely to be asked, and prepare students for them.

**D-008 · 2026-12-16 · Owner** — Add a section for **latest guidelines and developments** so students learn current practice as they go.

**D-009 · 2026-12-16 · Owner** — The owner will collect **feedback from doctors and students**. Improving the site later must be easy.

**D-010 · 2026-12-16 · Owner** — Document design decisions and reasoning in **markdown in the repo** (not on the website). Preserve all decisions and development work in the repo so later Claude sessions can continue from it.

---

## B. Architecture

**D-020 · 2026-12-16 · Claude** — Keep the site **static** (plain HTML/CSS/JS, Python standard-library build, GitHub Pages at obgprep.hashin.me). No framework, no server, no accounts.
*Why:* residents study on phones in wards with patchy signal; a static PWA loads instantly, works offline, costs nothing to host and cannot go down. The previous version already worked this way, and the owner's deployment depends on it.
*Alternatives:* Next.js/React SPA (heavier, needs a build toolchain the owner would have to maintain); a backend with accounts (sync across devices, but hosting cost, privacy and maintenance burden). *Status:* active. A sync backend is on the roadmap as an optional add-on (docs/ROADMAP.md).

**D-021 · 2026-12-16 · Claude** — **Content is plain text in `content/`**, compiled by `tools/build.py` into `data/*.json` and the root `*.html` pages. Authors (the owner, or Claude in a later session) edit markdown/pipe-delimited text, never generated files.
*Why:* D-009 and D-010. Text files diff cleanly in git, can be edited on GitHub's web editor or in a spreadsheet, and Claude can edit them reliably.

**D-022 · 2026-12-16 · Claude** — One **topic taxonomy** (`content/topics.txt`, ~140 topics) is the spine. Every chapter note, flashcard, past question, essay question, guideline update and prediction refers to topic ids. Topics map to chapters of both books and to the papers of both exams.
*Why:* the books are organised by chapter, the exam by paper, the questions by topic. A single shared key lets the build compute coverage ("is every topic covered by notes, cards and questions?"), predictions ("how often is this topic asked?") and plans ("which chapters serve DGO Paper 3?") without hand-maintained cross-lists.

**D-023 · 2026-12-16 · Claude** — **The unit of study is a book chapter** ("module"): one notes file per chapter of each book (68 + 46), each with its own flashcards. Topics group and weight modules for planning and prediction.
*Why:* D-002 demands provable book coverage; chapter files make coverage auditable (`docs/COVERAGE.md` is generated). Students can also cross-reference the printed book by chapter and page.

**D-024 · 2026-12-16 · Claude** — **Progress stays on the device** (`localStorage`), with one-tap **export/import of a backup file**.
*Why:* no accounts (D-020), privacy, offline use. *Risk:* clearing browser data loses progress; mitigated by backup prompts. *Status:* active.

**D-025 · 2026-12-16 · Claude** — **No textbook text is reproduced.** All notes, cards and answers are original writing; facts, numbers, classifications and guideline thresholds are stated in our own words with chapter references. Book PDFs are never committed (`.gitignore`).
*Why:* copyright. Facts and ideas are not protected; expression is. This also forces notes to be exam-shaped rather than textbook-shaped.

**D-026 · 2026-12-16 · Claude** — Williams Gynecology 4e arrived as a **scanned PDF** (no text layer; the last ~500 pages of the file are an unrelated book that was merged in by mistake). Its structure was recovered by OCR (Tesseract 5, 220 dpi) with `tools/ocr_book.py` and `tools/extract_gyn_structure.py`; outputs are `content/books/gyn/*.json`. OCR text itself is not committed.

## C. Learning design

**D-030 · 2026-12-16 · Claude** — Use **FSRS-6** (Free Spaced Repetition Scheduler, 21 parameters, default weights) for flashcards and for essay-question reviews.
*Why:* FSRS predicts recall probability from a three-component memory model (difficulty, stability, retrievability) and, in the open srs-benchmark (~10k Anki users, >1 billion reviews), has lower prediction error than SM-2 (Anki's legacy algorithm) and its variants, which means fewer reviews for the same retention. It schedules by a *target retention*, which lets us trade review load against forgetting explicitly — exactly the lever a resident with 20 free minutes needs. Details: docs/SRS.md.
*Alternatives:* SM-2 (simple, but fixed multipliers over-review easy cards and under-review hard ones; no notion of target retention); Leitner boxes (too coarse); the old 3-button custom scheduler in v1 (no memory model). *Status:* active.

**D-031 · 2026-12-16 · Claude** — **Target retention is a user setting** with three presets: *Light* 0.85 (heavy rotation weeks), *Standard* 0.90 (default), *Exam sprint* 0.93 (last ~10 weeks). The planner suggests switching automatically by phase.
*Why:* review workload rises steeply above 0.90 (roughly doubling between 0.90 and 0.95), so a single fixed value is wrong either for busy months or for the final sprint.

**D-032 · 2026-12-16 · Claude** — A **daily session builder ("Today")** asks *how many minutes do you have now?* (5 / 15 / 30 / 60) and fills that time in priority order: overdue reviews of high-yield cards → remaining due reviews → the next planned module (pretest → read → new cards) → one answer-writing drill.
*Why:* D-004. A resident should be able to open the site between cases and make progress in 5 minutes without deciding what to do.

**D-033 · 2026-12-16 · Claude** — **Entry-point placement**: on first visit the student picks track, exam session and daily minutes, and marks which areas are already done. The planner then computes a *budgeted* plan: if remaining time is enough, every module in curriculum order; if not, modules ordered by predicted yield per minute, with low-yield modules marked "skim". The plan is recomputed every day from actual progress, so falling behind or joining late never "breaks" it.
*Why:* D-003. Fixed week-by-week plans fail for anyone who starts late or misses a week.

**D-034 · 2026-12-16 · Claude** — **Obstetrics and gynaecology run in parallel**: each plan week interleaves an obstetrics module and a gynaecology module (ratio set by the papers' weights for the chosen track), and daily reviews mix all topics.
*Why:* D-001; interleaving helps discrimination between similar topics and keeps both papers moving, so a late joiner is never left with an untouched paper.

**D-035 · 2026-12-16 · Claude** — Each chapter note is **layered**: *In 60 seconds* (must-know summary) → *Concepts explained* (from first principles) → *Numbers to know* → *Exam angle* (past questions, answer skeletons) → *India & updates* → *Flashcards*. Students on a busy day read only the first layer.
*Why:* D-004 and D-006 pull in opposite directions; layering serves both.

**D-036 · 2026-12-16 · Claude** — **Retrieval before reading (pretest)** and **outline drills** for essay questions (recall the headings of a model answer in 2–3 minutes instead of writing a 15-minute answer).
*Why:* pretesting improves later learning of the read material even when the pretest is failed; outline recall trains the structure examiners mark, in a fraction of the time.

## D. Questions and prediction

**D-040 · 2026-12-16 · Claude** — Past-question corpus lives in `content/pyq/corpus.txt` plus the `sessions:` lines of the essay bank; the build merges and de-duplicates them. Each line records its source level (`nbems` / `reported`).

**D-041 · 2026-12-16 · Claude** — **Prediction = recency-weighted topic share, converted to a per-paper probability.** For each topic and exam, share = Σ(weight × appearances) / Σ(weight × known questions in the relevant papers), weight halving every 4 years; P(asked in next paper) = 1 − (1 − share)^10, shrunk towards the paper's mean with a Beta prior (strength 3 questions) so that rarely-sampled topics are not over- or under-stated. Tiers: A ≥ 35%, B 15–35%, C < 15%. A manual "guideline momentum" boost (+1 tier, capped at A) applies to topics with a major guideline change in the last 3 years, listed with its reason in `content/topics.txt` comments or the updates feed.
*Why:* partial coverage of sessions makes raw counts misleading; using the share of *known* questions treats missing questions as missing at random. Full method and caveats: docs/PREDICTION.md.

**D-042 · 2026-12-16 · Claude** — The NBEMS archive (natboard.edu.in) sits behind a Cloudflare browser challenge, so this session gathered papers from the search engine's indexed copies of the official PDFs rather than downloading them. `tools/import_nbems_paper.py` remains the path for adding full papers the owner downloads by hand.

## E. Feedback and maintenance

**D-050 · 2026-12-16 · Claude** — Every note section, card and question has a **stable id** and a **"Report / suggest" button**. Reports go to a channel set in `content/site.json` (GitHub issue form by default; e-mail, Google Form or a webhook such as a Google Apps Script → Sheet are supported). Each report carries the item id and site version, so a fix can be traced to the exact text.
*Why:* D-009. Feedback is only useful if it points at the exact line to change.

**D-051 · 2026-12-16 · Claude** — **Generated coverage report** `docs/COVERAGE.md` (written by the build) lists every chapter of both books with note status, card count, question count and topic links. Later sessions start from it to see what is thin.

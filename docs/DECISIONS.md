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

**D-052 · 2026-12-18 · Claude** — **OCR typos in the heading maps are fixed in the map, not copied into notes.** `content/books/obs/concepts.json` came from OCR of the obstetrics table of contents and has typos such as "Ruhture", "Rihening" and "Ehidural" (p read as h). When a note misses a heading only because of such a typo, correct the heading in the map (spelling only, never the wording) and record it in DEVLOG.
*Why:* the coverage check (D-051) matches heading words against the note; misspelling a note on purpose to pass it would teach students the typo. Corrected so far (O31): Prior Uterine Rupture, Cervical Ripening and Labor Stimulation, Epidural Analgesia; (O65): Pemphigoid Gestationis, Erythema Nodosum.

**D-043 · 2026-12-16 · Claude** — **Supersedes D-041.** The prediction is **paper-stratified**: topic shares are estimated separately for each paper, s_p(t) = (w_p(t) + α·prior_p(t)) / (W_p + α), with the syllabus topics of that paper as a uniform prior (DGO: half uniform, half the DNB shares of the matching papers). P(t) = 1 − Π_p(1 − s_p(t))^10. Tiers: A ≥ 0.40, B ≥ 0.20. Momentum multiplies s_p by 1.25 for topics with an update in the last 3 years.
*Why:* the corpus documents papers unevenly (some sessions are known for one paper only), so pooling over papers over-weighted the topics of the best-documented papers. The D-041 formula was never shipped in this form. *Details:* docs/PREDICTION.md.

**D-044 · 2026-12-16 · Claude** — **Prior strength α = 48 (was 12), chosen by backtest, and the site states the model's weakness.** A rolling-origin backtest over the DNB sessions from 2022 (90 held-out questions) found that past topic frequency did **not** beat a uniform-over-syllabus baseline (log score −3.957 uniform vs −4.203 at α = 12 and −4.037 at α = 48); repetition of a topic within a paper was at chance (31% vs 32%). α = 48 was the best finite value tested. The High-yield page now has a "How reliable is this?" box with these numbers, and the in-sample share of past questions by tier.
*Why:* D-007 asks for a clear prediction; honesty about its accuracy matters more than its clarity, because a student who skips tier C topics on a false promise loses marks. The data support the owner's other requirement (D-002, cover everything): full coverage is the right strategy, and the prediction is for ordering under time pressure.
*Alternatives:* keep α = 12 (sharper tiers, worse out-of-sample); drop the prediction (loses the breadth signal and the per-topic history of past questions, which students value). *Status:* active; re-run `tools/backtest_prediction.py` after adding papers.

**D-045 · 2026-12-16 · Claude** — **Essays are scheduled with FSRS too.** Each model-answer question gets an FSRS card state (`obg:qsrs`) rated with the same four grades after a full answer or a 5-minute outline drill (write the headings only). Older 3-level self-ratings are converted on first load.
*Why:* one scheduler, one mental model for the student; essays need spaced retrieval as much as facts. Outline drills let a resident practise an answer's structure in 5 minutes instead of 16 (D-004, D-036).

## F. Planner (assets/js/planner.js)

**D-060 · 2026-12-16 · Claude** — **Two modes, recomputed daily.** *Complete*: all remaining chapters in curriculum order, obstetrics and gynaecology interleaved 55 : 45, at a pace = max(needed minutes ÷ (learning days × 0.8), 25 min/day), capped by the student's minutes after reviews and practice. *Triage* (needed > 85% of capacity): chapters sorted by predicted marks per minute; take whole chapters up to 85% of capacity, then "skims" (summary + high-yield cards, ~25% of the time), the rest "after the exam".
*Why:* D-003 and D-004. The 0.8 factor leaves slack for missed days; the 85% cap leaves room for reviews that grow as cards accumulate.

**D-061 · 2026-12-16 · Claude** — **Daily time split.** Review time is forecast as 0.012 min × active cards (about 0.07 reviews per active card per day at 90% retention × ~10 s per review), capped at 50% of the day; answer practice gets 15%; the rest goes to new chapters. The revision sprint is the last clamp(12% of days left, 7, 28) days.
*Why:* reviews are the cheapest marks but grow without bound if new cards are added unchecked; the cap forces the plan to slow new learning before reviews crowd out everything. Numbers are first estimates: replace them with medians from real review logs (`obg:log`) once students share backups.

**D-062 · 2026-12-16 · Claude** — **Exam sessions** are assumed in June and December (NBEMS has held DNB/DGO finals in both halves of the year); onboarding offers the next seven, and any date can be typed.

**D-063 · 2026-12-16 · Claude** — **Card ids are written back into the notes file by the build** (` ^o41-7c2a`), from a hash of the chapter prefix and the card text (lengthened on collision). Once written, the id stays when the wording is edited, so authors never type ids.
*Why:* progress is keyed to card ids; generated-but-not-stored ids would change whenever text changed and wipe students' history.

**D-064 · 2026-12-16 · Claude** — **Scheduled check-in.** A scheduled task fires into the working session every 2 hours while the rebuild is in progress, so a usage-limit pause does not end the work (owner's instruction, 2026-12-16). It is deleted when the rebuild is reported finished.

**D-065 · 2026-12-19 · Claude** — **Facts about the site that notes repeat are checked by tools, not by memory.** (1) A note that states its yield rank must use the build's per-book rank and the phrase "of the 68 obstetrics chapters" / "of the 46 gynaecology chapters"; the build warns when it is stale. (2) Chapter cross-references are audited with `tools/xref_audit.py`, which flags references whose wording fits another chapter or the chapter that number had in the previous edition (Williams Obstetrics 25e, Williams Gynecology 3e); candidates judged correct go in `tools/xref_reviewed.txt` via `--accept`, so later runs show only new ones. Both are warnings, not build errors: the rank moves whenever an update is added, and the audit is a heuristic with false positives.
*Why:* the final audit found 35 notes giving ranks "of 114" (ranks are within each book), 15 of them with stale numbers, and 38 wrong chapter references, mostly previous-edition numbers recalled from memory. A wrong cross-reference sends a student to the wrong chapter; tools catch this class of error cheaply and repeatably.

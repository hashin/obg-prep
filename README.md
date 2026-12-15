# obg.prep

A free, fast, offline-capable study site for the NBEMS **DNB Obstetrics & Gynaecology** and **Diploma (DGO)** theory examinations.

- **Practice:** NBEMS-style 10-mark questions. Write your answer, reveal an original model answer, rate yourself; spaced repetition schedules reviews. Includes a timed mock paper.
- **Exam guide:** paper pattern for both exams, recurring themes from past papers, how answers are marked.
- **Study plan:** an 18-week plan that starts from the questions, then walks through Williams Obstetrics chapter by chapter, with a parallel gynaecology track.
- **Glossary:** about 900 concepts with original definitions, linked to chapters and questions.
- **Chapter map:** all 68 chapters of Williams Obstetrics 26e with every section heading and printed page number, as a reading index.
- **Search everything** with `S` or `/`. Works offline after the first visit (service worker).

No framework, no tracking, no runtime dependencies. Progress is stored only in the student's browser (`localStorage`).

## Layout

```
content/            source you edit
  questions/*.md    question bank (format: content/questions/README.md)
  glossary/*.txt    "chapter | Term | definition" lines
  pages/*.html      page bodies; content/layout.html wraps them
  plan.json         study plan
  chapters.json     Williams 26e chapter list; concepts.json = section headings
assets/             CSS, JS, icons
tools/build.py      builds data/*.json and the root *.html pages (Python 3, standard library)
tools/import_nbems_paper.py   turns an official NBEMS paper PDF into draft questions
data/, *.html, sw.js          build output (committed, because GitHub Pages serves it directly)
```

## Build and preview

```bash
python3 tools/build.py
```

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. Run the build again after every content change and commit the output.

## Adding questions from a new NBEMS paper

1. Download the paper PDF from the NBEMS website (natboard.edu.in → Previous question papers).
2. Run:

```bash
python3 tools/import_nbems_paper.py paper.pdf --exam DNB --paper 2 --session "DNB Dec 2025 P2"
```

3. Edit the draft in `content/questions/inbox/`, write original answers, move the blocks into `content/questions/`, rebuild.

PDFs are git-ignored. Do not commit textbook or paper PDFs.

## Copyright

Model answers and glossary definitions are original text written for this site. Williams Obstetrics chapter titles, section headings and page numbers are used only as a reading index; no textbook text is reproduced. Students should read the book itself.

Deployment and custom domain: see [DEPLOY.md](DEPLOY.md).

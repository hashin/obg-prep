# Question bank format

Each `.md` file holds question blocks separated by a line containing only `@@@`.
A block is a header (key: value lines), a line `---`, then the model answer in simple markdown.

```
id: dnb-dec21-p2-q7            unique, lowercase
exam: DNB, DGO                 which exams the question is relevant to
paper: 2                       paper number in the source session (1–4)
source: nbems | reported | theme
sessions: DNB Dec 2021 P2 Q7   ; separated list of sessions where asked
area: Obstetrics               Obstetrics | Haemorrhage | Labour | Medical disorders | Basic sciences |
                               Fetal medicine | Neonatology | Social obstetrics | Contraception | Gynaecology
topic: Placenta previa         short topic label (used for grouping)
topics: previa-accreta, aph    topic ids from content/topics.txt (first = main)
chapters: 43, 41, G7           chapters: bare numbers = Williams Obstetrics 26e, G prefix = Williams Gynecology 4e
marks: 4+6
q: a) Question text. / b) Second part.     " / " becomes a line break
---
## Heading
- bullet
| table | row |
> callout (note)
```

Source levels
- `nbems`: question text seen in an official NBEMS paper (session given).
- `reported`: topic reported for that session in indexed or third-party copies; wording may differ.
- `theme`: high-yield practice question on a recurring NBEMS theme (no session claimed).

Model answers must be original writing (no text copied from the textbooks) and cite chapters in `chapters:`.
A question with a `sessions:` line is also counted in the past-question corpus (docs/PREDICTION.md); do not add it to `content/pyq/corpus.txt` again.
Run `python3 tools/build.py` after editing.

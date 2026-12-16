# Feedback: collecting it and turning it into fixes

Every page has **Report / suggest** (footer, chapter pages, each flashcard, each question). The
dialog asks for a type (error, missing, unclear, remembered exam question, feature, bug), details and
an optional role, and attaches the page, the item (e.g. `Card o41-7c2a`, `Obs 41 Obstetrical
Hemorrhage`) and the hash. Where it goes is set in `content/site.json` → `feedback`; every non-empty
channel is offered, best first.

| Channel | Setting | Student needs | You get |
|---|---|---|---|
| Webhook | `"webhook": "https://script.google.com/macros/s/…/exec"` | nothing | a row in a Google Sheet, instantly |
| Form | `"form": "https://forms.gle/…"` | a browser | Google Form responses (student pastes the text) |
| GitHub | `"github": "hashin/obg-prep"` (default) | a GitHub account | an issue labelled `feedback` |
| E-mail | `"email": "…"` | a mail app | an e-mail (the address becomes public in `data/site.json`) |
| Copy | always | nothing | the student pastes it anywhere (WhatsApp group, etc.) |

Most residents do not have GitHub accounts. **Recommended: set up the webhook** (10 minutes, free):

1. Create a Google Sheet. Extensions → Apps Script. Replace the code with:

   ```javascript
   function doPost(e) {
     const d = JSON.parse(e.postData.contents);
     SpreadsheetApp.getActiveSpreadsheet().getSheets()[0]
       .appendRow([new Date(), d.type, d.who, d.where, d.message, 'new']);
     return ContentService.createTextOutput('ok');
   }
   ```
2. Deploy → New deployment → Web app → Execute as *Me*, access *Anyone*. Copy the URL.
3. Put it in `content/site.json` → `"webhook": "<url>"`, rebuild, commit.

The site posts with `mode: 'no-cors'`, so it cannot read the reply; a row appearing in the sheet is
the test.

## From report to fix

1. **Triage weekly.** Sort by `where`. Group duplicates. Mark each row: `fix`, `add`, `discuss`, `no`.
2. **Errors in content** (highest priority): find the file from `where`:
   `learn.html#O41` → `content/notes/obs/o41.md`; `Card o41-7c2a` → search `^o41-7c2a` in
   `content/notes/`; `practice.html#q=<id>` → `content/questions/*.md`; `updates.html#<id>` →
   `content/updates/<id>.md`. Fix the text; **keep the card id** (edit the words, not the ` ^id`).
3. **Remembered exam questions**: add to `content/pyq/corpus.txt` with `source: reported` and the
   session; rebuild; re-run `tools/backtest_prediction.py` occasionally.
4. **Feature ideas and design changes**: add them to `docs/ROADMAP.md`; when you decide, record the
   decision and its reason in `docs/DECISIONS.md` (owner decisions marked "Owner").
5. In a Claude session, paste the rows (or the sheet as CSV) and ask: "apply these fixes following
   CLAUDE.md". The session will edit sources, rebuild, test and log the change in `docs/DEVLOG.md`.

## Interviews with doctors and students

Questions worth asking (and recording, with role and year of training, in `docs/feedback/`):

- What did you open the site for in your last three sessions? How long did you have?
- Which page did you skip, and why? Which did you come back to?
- Was any explanation too thin for you, or too long? Show me where.
- Did the plan feel achievable? What happened on a 24-hour duty day?
- Do you trust the high-yield page? What would make you trust it more?
- Would you share a backup file (anonymous review history) to help tune the scheduler?

Review logs (`obg:log` inside a backup file) let us fit FSRS parameters to real students and replace
the planner's first-guess constants (DECISIONS D-061).

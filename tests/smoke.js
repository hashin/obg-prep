/* Smoke test of the built site in Chromium (Playwright).
   Serves the repository on a local port, opens every page on a phone and a desktop viewport,
   fails on any console error or uncaught exception, and walks the main student flow:
   onboarding → Today → Learn → flashcards → practice → high-yield → plan.
   Run: node tests/smoke.js   (needs `require('playwright')` and Chromium) */
const { chromium, devices } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PORT = 8765 + Math.floor(Math.random() * 200);
const BASE = `http://127.0.0.1:${PORT}/`;
const PAGES = ['index.html', 'learn.html', 'cards.html', 'practice.html', 'predict.html', 'updates.html', 'plan.html',
  'glossary.html', 'exam.html', 'about.html', '404.html'];

let failures = 0;
const fail = (msg) => { failures++; console.error('FAIL', msg); };
const ok = (msg) => console.log('ok  ', msg);

async function waitServer() {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(BASE + 'index.html'); if (r.ok) return; } catch (e) { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}

function watch(page, label) {
  const errs = [];
  page.on('console', m => { if (m.type() === 'error' && !/favicon|service worker|sw\.js/i.test(m.text())) errs.push(m.text()); });
  page.on('pageerror', e => errs.push(String(e)));
  page.on('requestfailed', r => { if (!/sw\.js/.test(r.url())) errs.push('request failed ' + r.url()); });
  page.on('response', r => { if (r.status() >= 400 && !/404\.html$|favicon/.test(r.url())) errs.push(r.status() + ' ' + r.url()); });
  return () => { if (errs.length) fail(`${label}: ${errs.slice(0, 4).join(' | ')}`); else ok(label); errs.length = 0; };
}

async function profile(page, track = 'DNB') {
  const exam = new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10);
  await page.evaluate(([t, e]) => localStorage.setItem('obg:profile', JSON.stringify({ track: t, exam: e, minutes: 60, retention: 0.9, known: [], start: Date.now() })), [track, exam]);
}

(async () => {
  const srv = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore' });
  try {
    await waitServer();
    const browser = await chromium.launch();
    for (const [name, opts] of [['desktop', { viewport: { width: 1360, height: 900 } }], ['phone', devices['Pixel 7']]]) {
      const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
      const page = await ctx.newPage();

      // every page, fresh profile
      for (const p of PAGES) {
        const c = watch(page, `${name} ${p}`);
        await page.goto(BASE + p, { waitUntil: 'networkidle' });
        await page.waitForTimeout(150);
        c();
      }

      // onboarding on Today
      await page.goto(BASE + 'index.html', { waitUntil: 'networkidle' });
      const done = watch(page, `${name} onboarding → today`);
      if (await page.$('#ob')) {
        await page.check('input[name=track][value=DGO]');
        await page.click('#obMin [data-min="45"]');
        await page.click('#ob button[type=submit]');
        await page.waitForSelector('#steps');
        const prof = await page.evaluate(() => JSON.parse(localStorage.getItem('obg:profile')));
        if (!prof || prof.track !== 'DGO' || prof.minutes !== 45) fail(`${name}: profile not saved (${JSON.stringify(prof)})`);
        await page.click('#tmin [data-min="15"]');
        const n = await page.$$eval('#steps li', l => l.length);
        if (!n) fail(`${name}: Today built no steps for 15 min`);
      } else fail(`${name}: onboarding form missing`);
      done();

      // learn index + a module page from each book
      await profile(page);
      for (const id of ['', '#O18', '#G35']) {
        const c = watch(page, `${name} learn${id || ' index'}`);
        await page.goto(BASE + 'learn.html' + id, { waitUntil: 'networkidle' });
        await page.waitForTimeout(200);
        if (id) {
          const h = await page.textContent('.mod-head h1').catch(() => '');
          if (!/Obs 18|Gyn 35/.test(h || '')) fail(`${name}: learn ${id} heading "${h}"`);
          if (!(await page.$('#checklist'))) fail(`${name}: learn ${id} has no book checklist`);
        } else if ((await page.$$('#list li, .rows li')).length < 100) fail(`${name}: learn index lists < 100 chapters`);
        c();
      }

      // flashcards: with no cards the page must still render; with cards, do one review
      {
        const c = watch(page, `${name} cards`);
        await page.goto(BASE + 'cards.html', { waitUntil: 'networkidle' });
        await page.waitForTimeout(200);
        const hasCard = await page.$('#show');
        if (hasCard) {
          await page.keyboard.press('Space');
          await page.waitForSelector('.rate4');
          await page.keyboard.press('3');
          const srs = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('obg:srs') || '{}')).length);
          if (srs < 1) fail(`${name}: grading did not store a card state`);
        }
        c();
      }

      // practice: open a question, reveal, rate with FSRS; outline drill
      {
        const c = watch(page, `${name} practice`);
        await page.goto(BASE + 'practice.html', { waitUntil: 'networkidle' });
        const first = await page.$eval('.q-row a, .rows a', a => a.getAttribute('href')).catch(() => null);
        if (first) {
          await page.goto(BASE + 'practice.html' + first.replace(/^practice\.html/, ''), { waitUntil: 'networkidle' });
          await page.waitForTimeout(150);
          const reveal = await page.$('#reveal, [data-act=reveal]');
          if (reveal) { await reveal.click(); await page.waitForTimeout(100); }
          const rb = await page.$('.rate4q button[data-r="3"]');
          if (rb) { await rb.click(); await page.waitForTimeout(100); }
          const qs = await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('obg:qsrs') || '{}')).length);
          if (rb && qs < 1) fail(`${name}: question rating not stored`);
          const qid = first.split('=')[1];
          await page.goto(BASE + 'practice.html#drill=' + qid, { waitUntil: 'networkidle' });
          await page.waitForTimeout(150);
        } else fail(`${name}: no question links on practice`);
        c();
      }

      // high-yield: both tabs, open a topic
      {
        const c = watch(page, `${name} predict`);
        await page.goto(BASE + 'predict.html#ovarian-cancer', { waitUntil: 'networkidle' });
        await page.waitForTimeout(200);
        const rows = await page.$$('.yrow');
        if (rows.length < 100) fail(`${name}: predict shows ${rows.length} rows`);
        c();
      }

      // plan: settings save
      {
        const c = watch(page, `${name} plan`);
        await page.goto(BASE + 'plan.html', { waitUntil: 'networkidle' });
        await page.waitForSelector('#set');
        await page.fill('#set input[name=minutes]', '90');
        await page.click('#set button[type=submit]');
        await page.waitForTimeout(150);
        const m = await page.evaluate(() => JSON.parse(localStorage.getItem('obg:profile')).minutes);
        if (+m !== 90) fail(`${name}: plan settings not saved (${m})`);
        c();
      }

      // search dialog and feedback dialog
      {
        const c = watch(page, `${name} search + feedback`);
        await page.goto(BASE + 'glossary.html', { waitUntil: 'networkidle' });
        await page.keyboard.press('s');
        await page.waitForSelector('#searchDlg:not([hidden])');
        await page.fill('#searchInput', 'endometriosis');
        await page.waitForTimeout(400);
        const n = await page.$$eval('#searchResults li a', l => l.length);
        if (!n) fail(`${name}: search for endometriosis found nothing`);
        await page.keyboard.press('Escape');
        await page.click('[data-feedback]');
        await page.waitForSelector('#fbDlg:not([hidden])');
        c();
      }

      // old chapter links redirect
      {
        await page.goto(BASE + 'chapters.html#ch12', { waitUntil: 'networkidle' });
        await page.waitForTimeout(200);
        if (!/learn\.html#O12$/.test(page.url())) fail(`${name}: chapters.html#ch12 → ${page.url()}`); else ok(`${name} chapters redirect`);
      }

      // horizontal overflow on phone
      if (name === 'phone') {
        for (const p of ['index.html', 'learn.html#G35', 'predict.html', 'plan.html', 'cards.html']) {
          await page.goto(BASE + p, { waitUntil: 'networkidle' });
          await page.waitForTimeout(150);
          const w = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
          if (w > 2) fail(`phone ${p}: page scrolls sideways by ${w}px`);
        }
        ok('phone: no sideways scroll checked');
      }
      await ctx.close();
    }
    await browser.close();
  } finally { srv.kill(); }
  if (failures) { console.error(`\nsmoke: ${failures} failure(s)`); process.exit(1); }
  console.log('\nsmoke: all checks passed');
})().catch(e => { console.error(e); process.exit(1); });

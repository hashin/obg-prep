/* Shared: storage, student profile and progress, backup, feedback, theme, global search, offline. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const PFX = 'obg:';
  const store = {
    get(k, d) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch (e) { toast('Could not save: browser storage is full or blocked.'); } },
    del(k) { try { localStorage.removeItem(PFX + k); } catch (e) {} }
  };
  const cache = {};
  const getJSON = u => cache[u] || (cache[u] = fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }));
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/β/g, 'beta').replace(/α/g, 'alpha').replace(/[–—]/g, '-');

  function toast(msg, ms = 3200) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.tm); toast.tm = setTimeout(() => t.classList.remove('on'), ms);
  }

  /* ------------------------------------------------ profile and progress
     obg:profile  {track:'DGO'|'DNB', exam:'YYYY-MM-DD', start:'YYYY-MM-DD', minutes:Number, retention:0.9, known:[area codes], created}
     obg:mods     {moduleId: {pre:ts, read:ts, cards:ts, done:ts, quick:true}}
     obg:srs      {cardId: FSRS card state}          (see assets/js/fsrs.js)
     obg:qsrs     {questionId: FSRS card state}      (essay questions)
     obg:log      [[unixSeconds, cardId, grade, intervalDays], ...]  last 20 000 reviews
     obg:upd      {updateId: ts read}
     obg:day      {date: {rev:n, new:n, min:n}}      daily activity (streak, minutes)            */
  const profile = () => store.get('profile', null);
  const setProfile = p => store.set('profile', Object.assign({ created: Date.now() }, profile() || {}, p));
  const mods = () => store.get('mods', {});
  function markModule(id, key, val = Date.now()) {
    const m = mods(); m[id] = Object.assign(m[id] || {}, { [key]: val });
    if (val === null) delete m[id][key];
    store.set('mods', m);
  }
  const today = () => { const d = new Date(Date.now() - 4 * 3600e3); return d.toISOString().slice(0, 10); };
  function logDay(field, n = 1) {
    const d = store.get('day', {}), k = today();
    d[k] = d[k] || {}; d[k][field] = (d[k][field] || 0) + n;
    const keys = Object.keys(d).sort(); while (keys.length > 400) delete d[keys.shift()];
    store.set('day', d);
  }
  function streak() {
    const d = store.get('day', {}); let n = 0;
    const t = new Date(Date.now() - 4 * 3600e3);
    for (;;) {
      const k = t.toISOString().slice(0, 10);
      if (d[k] && (d[k].rev || d[k].new || d[k].read)) { n++; t.setUTCDate(t.getUTCDate() - 1); }
      else if (n === 0 && k === today()) { t.setUTCDate(t.getUTCDate() - 1); if (!(d[t.toISOString().slice(0, 10)])) break; }
      else break;
    }
    return n;
  }
  function scheduler() {
    const p = profile();
    const ret = p?.retention || 0.9;
    let maxIvl = 36500;
    if (p?.exam) {  // do not schedule first reviews after the exam: cap intervals at days-to-exam + 14
      const days = Math.round((new Date(p.exam) - Date.now()) / 864e5);
      if (days > 0) maxIvl = Math.max(7, days + 14);
    }
    return window.FSRS ? window.FSRS.make({ retention: ret, maxIvl }) : null;
  }

  /* ------------------------------------------------ backup */
  function exportAll() {
    const out = { app: 'obg.prep', version: 2, exported: new Date().toISOString(), data: {} };
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k.startsWith(PFX) || k === 'theme') out.data[k] = localStorage.getItem(k);
    }
    const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `obgprep-backup-${today()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    store.set('lastBackup', Date.now());
    toast('Backup downloaded. Keep it in Drive or send it to yourself.');
  }
  function importAll(file, mode = 'merge') {
    const r = new FileReader();
    r.onload = () => {
      try {
        const j = JSON.parse(r.result);
        if (j.app !== 'obg.prep' || !j.data) throw new Error('not a backup');
        if (mode === 'replace') Object.keys(localStorage).filter(k => k.startsWith(PFX)).forEach(k => localStorage.removeItem(k));
        for (const [k, v] of Object.entries(j.data)) {
          if (mode === 'merge' && (k === PFX + 'srs' || k === PFX + 'qsrs')) {
            // keep, for each card, whichever copy was reviewed more recently
            const mine = JSON.parse(localStorage.getItem(k) || '{}'), theirs = JSON.parse(v);
            for (const [id, s] of Object.entries(theirs)) if (!mine[id] || (s.last ?? -1) > (mine[id].last ?? -1) || (s.reps || 0) > (mine[id].reps || 0)) mine[id] = s;
            localStorage.setItem(k, JSON.stringify(mine));
          } else localStorage.setItem(k, v);
        }
        toast('Backup restored. Reloading…'); setTimeout(() => location.reload(), 900);
      } catch (e) { toast('That file is not an obg.prep backup.'); }
    };
    r.readAsText(file);
  }

  /* ------------------------------------------------ feedback (docs/FEEDBACK.md) */
  let site = null;
  const getSite = () => site ? Promise.resolve(site) : getJSON('data/site.json').then(s => (site = s));
  function feedback(context = '') {
    getSite().then(s => {
      let d = $('#fbDlg');
      if (!d) {
        d = document.createElement('div'); d.id = 'fbDlg'; d.className = 'search-dlg'; d.setAttribute('role', 'dialog');
        d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Report or suggest');
        d.innerHTML = `<div class="search-panel fb-panel"><div class="search-head"><span class="label">Report / suggest</span><span style="flex:1"></span>
          <button class="x" type="button" data-close>ESC</button></div><form class="fb-body" id="fbForm">
          <label class="label" for="fbType">What is it?</label>
          <select id="fbType"><option>Error in content</option><option>Something is missing</option><option>Unclear explanation</option>
            <option>Exam question I remember</option><option>Feature idea</option><option>Bug on the site</option><option>Other</option></select>
          <label class="label" for="fbMsg">Details</label>
          <textarea id="fbMsg" required placeholder="What is wrong or missing, and what should it say? A source (guideline, page of Williams) helps us fix it fast."></textarea>
          <label class="label" for="fbWho">You are (optional)</label>
          <select id="fbWho"><option value="">Prefer not to say</option><option>DGO resident</option><option>DNB resident</option><option>MS/MD resident</option><option>Consultant / faculty</option><option>Other</option></select>
          <p class="tiny muted" id="fbCtx"></p>
          <div class="btns" id="fbSend"></div></form></div>`;
        document.body.appendChild(d);
        d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.hidden = true; });
        d.addEventListener('keydown', e => { if (e.key === 'Escape') d.hidden = true; });
      }
      const ctx = `${context || document.title} · ${location.pathname.split('/').pop() || 'index.html'}${location.hash}`;
      $('#fbCtx').textContent = 'Attached automatically: ' + ctx;
      const f = s.feedback || {};
      const body = () => `**Type:** ${$('#fbType').value}\n**From:** ${$('#fbWho').value || '—'}\n**Where:** ${ctx}\n\n${$('#fbMsg').value}`;
      const title = () => `[${$('#fbType').value}] ${context || document.title}`.slice(0, 120);
      const btns = [];
      if (f.webhook) btns.push(`<button class="btn" type="button" data-ch="webhook">Send</button>`);
      if (f.form) btns.push(`<button class="btn${f.webhook ? ' ghost' : ''}" type="button" data-ch="form">Open feedback form</button>`);
      if (f.github) btns.push(`<button class="btn${f.webhook || f.form ? ' ghost' : ''}" type="button" data-ch="github">Send via GitHub</button>`);
      if (f.email) btns.push(`<button class="btn ghost" type="button" data-ch="email">Send by email</button>`);
      btns.push(`<button class="btn ghost" type="button" data-ch="copy">Copy text</button>`);
      $('#fbSend').innerHTML = btns.join('');
      $('#fbSend').onclick = async e => {
        const b = e.target.closest('[data-ch]'); if (!b) return;
        if (!$('#fbMsg').value.trim()) { $('#fbMsg').focus(); return; }
        const ch = b.dataset.ch;
        if (ch === 'webhook') {
          try {
            await fetch(f.webhook, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' },
              body: JSON.stringify({ type: $('#fbType').value, who: $('#fbWho').value, where: ctx, message: $('#fbMsg').value, at: new Date().toISOString() }) });
            toast('Thank you. Sent.'); $('#fbMsg').value = ''; d.hidden = true;
          } catch (x) { toast('Could not send. Try another option.'); }
        } else if (ch === 'github') {
          open(`https://github.com/${f.github}/issues/new?labels=feedback&title=${encodeURIComponent(title())}&body=${encodeURIComponent(body())}`, '_blank', 'noopener');
        } else if (ch === 'email') {
          location.href = `mailto:${f.email}?subject=${encodeURIComponent(title())}&body=${encodeURIComponent(body())}`;
        } else if (ch === 'form') {
          navigator.clipboard?.writeText(body()).catch(() => {});
          open(f.form, '_blank', 'noopener'); toast('Your text is copied: paste it into the form.');
        } else {
          navigator.clipboard?.writeText(body()).then(() => toast('Copied.'), () => toast('Select the text and copy it.'));
        }
      };
      d.hidden = false; $('#fbMsg').focus();
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-feedback]');
    if (b) { e.preventDefault(); feedback(b.dataset.feedback); }
  });

  window.OBG = { $, $$, store, getJSON, esc, norm, toast, profile, setProfile, mods, markModule, today, logDay, streak,
    scheduler, exportAll, importAll, feedback, getSite };

  /* theme */
  $('#themeBtn')?.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  $('#backupBtn')?.addEventListener('click', exportAll);
  /* mobile menu */
  const menuBtn = $('#menuBtn');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); menuBtn?.setAttribute('aria-expanded', open); };
  menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $('#nav')?.addEventListener('click', e => { if (e.target.closest('a,button')) setMenu(false); });
  const top = $('.top');
  const onScroll = () => top?.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  /* keyboard shortcuts: letters shown in [brackets] in the nav. Pages can claim keys with data-own-keys on <main>. */
  const KEYS = {};
  $$('[data-key]').forEach(a => KEYS[a.dataset.key.toLowerCase()] = a.getAttribute('href'));
  $('#kbdBtn')?.addEventListener('click', () => alert('Keyboard shortcuts\n\nS or /  search everything\nH today · L learn · R cards · Q questions\nY high-yield · U updates · P plan\n\nFlashcards: Space reveal · 1 Again · 2 Hard · 3 Good · 4 Easy · Z undo\nSearch: ↑ ↓ move · Enter open · Esc close'));

  /* ------------------------------------------------ global search */
  const dlg = $('#searchDlg'), input = $('#searchInput'), list = $('#searchResults');
  let docs = null, kind = '', sel = 0, lastFocus = null;
  const KIND = { Q: 'Question', G: 'Glossary', C: 'Chapter', S: 'Book heading', N: 'Notes', U: 'Update', T: 'Topic' };
  const W = { Q: 1.15, G: 1.25, C: 1.1, S: 0.75, N: 1.2, U: 1.1, T: 1.0 };
  async function load() {
    if (docs) return docs;
    const raw = await getJSON('data/search.json');
    docs = raw.map(d => Object.assign(d, { _t: norm(d.t), _x: norm(d.x), _b: norm(d.b) }));
    return docs;
  }
  function score(d, terms, phrase) {
    let s = 0;
    for (const t of terms) {
      let hit = 0;
      if (d._t.startsWith(t)) hit = 12;
      else if (d._t.includes(' ' + t)) hit = 9;
      else if (d._t.includes(t)) hit = 6;
      else if (d._x.includes(t)) hit = 3;
      else if (d._b.includes(t)) hit = 2;
      if (!hit) return 0;
      s += hit;
    }
    if (phrase.length > 3 && d._t.includes(phrase)) s += 10;
    if (d._t === phrase) s += 20;
    return s * (W[d.k] || 1) - d.t.length / 400;
  }
  function hl(text, terms) {
    let out = esc(text);
    for (const t of terms.filter(t => t.length > 1).sort((a, b) => b.length - a.length)) {
      out = out.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
    }
    return out;
  }
  function snippet(d, terms) {
    const src = d.b || d.x || '';
    if (!src) return '';
    const n = norm(src); let i = -1;
    for (const t of terms) { i = n.indexOf(t); if (i >= 0) break; }
    if (i < 0) return src.slice(0, 140);
    const a = Math.max(0, i - 50);
    return (a ? '…' : '') + src.slice(a, a + 160) + '…';
  }
  async function run() {
    const q = norm(input.value.trim());
    if (!q) { list.innerHTML = '<li class="empty">Search notes, questions and model answers, updates, the glossary and every chapter heading of both Williams books. Tip: press <kbd>S</kbd> on any page.</li>'; return; }
    await load();
    const terms = q.split(/\s+/).filter(Boolean), res = [];
    for (const d of docs) {
      if (kind && d.k !== kind) continue;
      const s = score(d, terms, q);
      if (s > 0) res.push([s, d]);
    }
    res.sort((a, b) => b[0] - a[0]);
    sel = 0;
    list.innerHTML = res.length ? res.slice(0, 60).map(([, d], i) =>
      `<li><a href="${d.u}"${i === 0 ? ' class="sel"' : ''}><span class="k">${KIND[d.k] || d.k}</span><span class="t">${hl(d.t, terms)}</span>` +
      `<span class="s">${hl(d.k === 'S' ? d.x : snippet(d, terms), terms)}</span></a></li>`).join('')
      : '<li class="empty">No matches. Try a shorter or different word (e.g. “abruption”, “MgSO4”, “PALM-COEIN”).</li>';
  }
  function open() {
    lastFocus = document.activeElement;
    dlg.hidden = false; document.body.style.overflow = 'hidden';
    input.focus(); input.select(); run();
  }
  function close() {
    dlg.hidden = true; document.body.style.overflow = '';
    lastFocus?.focus?.();
  }
  window.OBG.openSearch = (q) => { if (q != null) input.value = q; open(); };
  $('#openSearch')?.addEventListener('click', open);
  $('#closeSearch')?.addEventListener('click', close);
  dlg?.addEventListener('click', e => { if (e.target === dlg) close(); });
  let tmr; input?.addEventListener('input', () => { clearTimeout(tmr); tmr = setTimeout(run, 90); });
  $('#searchFilters')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    kind = b.dataset.k; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); run(); input.focus();
  });
  list?.addEventListener('click', e => { if (e.target.closest('a')) setTimeout(close, 0); });
  document.addEventListener('keydown', e => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    const overlay = !$('#fbDlg')?.hidden && $('#fbDlg');
    if (!typing && !overlay && dlg.hidden && !e.metaKey && !e.ctrlKey && !e.altKey && !document.body.dataset.ownKeys) {
      const k = e.key.toLowerCase();
      if (k === '/' || k === 's') { e.preventDefault(); open(); return; }
      if (KEYS[k]) { e.preventDefault(); location.href = KEYS[k]; return; }
    }
    if (dlg.hidden) return;
    if (e.key === 'Escape') close();
    const items = [...list.querySelectorAll('a')];
    if (!items.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      items[sel]?.classList.remove('sel');
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[sel].classList.add('sel'); items[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && document.activeElement === input) {
      e.preventDefault(); items[sel]?.click(); location.href = items[sel].href;
    }
  });
  (window.requestIdleCallback ? requestIdleCallback(() => load().catch(() => {}), { timeout: 3000 }) : setTimeout(() => load().catch(() => {}), 1500));

  /* ------------------------------------------------ offline */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();

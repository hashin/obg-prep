/* Practice: browse/filter the bank, write an answer, reveal the model answer, self-rate (FSRS spaced repetition),
   5-minute outline drills, timed mock papers. Hash: #q=<id> · #drill=<id> · #topic=<topic id> · #mock */
(() => {
  'use strict';
  const { $, store, getJSON, esc, norm, logDay } = window.OBG;
  const S = window.OBG.scheduler(), LBL = window.FSRS.label;
  const root = $('#practice');
  const DAY = 864e5;
  let Q = [], byId = {}, list = [], timer = null;
  const F = Object.assign({ exam: '', paper: '', area: '', src: '', status: '', text: '', topic: '' }, store.get('pf', {}));
  let TOPICS = {};

  // Essay questions are scheduled like flashcards (obg:qsrs). Older 3-button ratings (obg:rate:<id>) are read once and converted.
  function qstate(id) {
    const all = store.get('qsrs', {});
    if (all[id]) return all[id];
    const r = store.get('rate:' + id, null);
    if (!r) return null;
    return { st: 2, s: Math.max(1, r.iv || 1), d: r.r === 1 ? 7 : r.r === 2 ? 5.5 : 4, due: S.day(r.due), last: S.day(r.t), reps: r.n || 1, lapses: 0 };
  }
  const ans = id => store.get('ans:' + id, '');
  const status = id => {
    const r = qstate(id);
    if (!r) return ans(id).trim() ? 'draft' : 'new';
    if (S.isDue(r, Date.now())) return 'due';
    return r.s >= 21 ? 'mastered' : 'revise';
  };
  const ST = { new: 'Not attempted', draft: 'Draft saved', due: 'Due today', revise: 'Revising', mastered: 'Confident' };
  const SRC = { nbems: ['ok', 'NBEMS paper'], reported: ['warn', 'Reported topic'], theme: ['', 'High-yield'] };
  const AREA_ICON = { 'Obstetrics': 'uterus', 'Medical disorders': 'stetho', 'Basic sciences': 'flask', 'Neonatology': 'baby',
    'Gynaecology': 'heart', 'Contraception': 'pill', 'Social obstetrics': 'chart', 'Haemorrhage': 'drop', 'Fetal medicine': 'baby', 'Labour': 'clock' };
  const icon = q => window.pix(AREA_ICON[q.area] || 'book');
  const minutes = m => { const n = String(m).split('+').reduce((a, b) => a + (parseFloat(b) || 0), 0) || 10; return Math.round(n * 1.6); };
  const opt = (v, l, cur) => `<option value="${v}"${cur === v ? ' selected' : ''}>${l}</option>`;

  function tags(q) {
    const s = SRC[q.src] || SRC.theme;
    return `<span class="tag ${s[0]}">${s[1]}</span>` + q.exam.map(e => `<span class="tag">${e}</span>`).join('') +
      (q.paper ? `<span class="tag">Paper ${esc(q.paper)}</span>` : '') + `<span class="tag">${esc(q.area)}</span>` +
      q.sess.map(x => `<span class="tag solid">${esc(x)}</span>`).join('');
  }
  const modName = id => (id[0] === 'O' ? 'Obs ' : 'Gyn ') + id.slice(1);
  const chRefs = q => q.m.length ? 'Williams ' + q.m.map(id => `<a href="learn.html#${id}">${modName(id)}</a>`).join(', ') : '';

  /* ---------------------------------------------------------- browse */
  function filtered() {
    const t = norm(F.text.trim());
    return Q.filter(q =>
      (!F.exam || q.exam.includes(F.exam)) && (!F.paper || q.paper === F.paper) &&
      (!F.area || q.area === F.area) && (!F.src || q.src === F.src) && (!F.topic || q.topics.includes(F.topic)) &&
      (!F.status || status(q.id) === F.status || (F.status === 'todo' && ['new', 'draft', 'due'].includes(status(q.id)))) &&
      (!t || t.split(/\s+/).every(w => q._s.includes(w))));
  }
  function counts() { const c = { new: 0, draft: 0, due: 0, revise: 0, mastered: 0 }; Q.forEach(q => c[status(q.id)]++); return c; }

  function browse() {
    stopTimer();
    list = filtered();
    const c = counts(), done = Q.length - c.new;
    const tab = (k, l) => `<button data-exam="${k}" class="${F.exam === k ? 'on' : ''}">${l}</button>`;
    root.innerHTML = `
      <div class="stats">
        <div><div class="stat">${done}<span class="muted">/${Q.length}</span></div><div class="label">attempted</div></div>
        <div><div class="stat" style="color:var(--ok)">${c.mastered}</div><div class="label">confident</div></div>
        <div><div class="stat" style="color:var(--warn)">${c.due}</div><div class="label">due today</div></div>
        <div><div class="stat">${c.draft + c.revise}</div><div class="label">in progress</div></div>
      </div>
      <div class="progress" style="margin:0 0 18px"><i style="width:${(done / Q.length * 100).toFixed(1)}%"></i></div>
      <div class="btns">
        <button class="btn" data-act="start">Practise this list →</button>
        <button class="btn ghost" data-act="due" ${c.due ? '' : 'disabled'}>Revise ${c.due} due</button>
        <button class="btn ghost" data-act="random">Random question</button>
        <a class="btn ghost" href="#mock">Mock paper · 3 h</a>
        <button class="btn ghost" data-act="export">Export my answers</button>
      </div>
      ${F.topic ? `<p class="small">Topic: <strong>${esc(TOPICS[F.topic] || F.topic)}</strong> <button class="linkish muted" data-act="untopic">× show all topics</button></p>` : ''}
      <div class="tabs" id="examTabs" style="margin-top:22px">${tab('', 'All')}${tab('DGO', 'DGO')}${tab('DNB', 'DNB')}
        <button class="end" data-act="clear">Clear filters</button></div>
      <div class="toolbar" role="search">
        <input type="search" id="ft" placeholder="Filter: eclampsia, Dec 2021, ectopic…" value="${esc(F.text)}" aria-label="Filter questions">
        <select id="fp" aria-label="Paper">${opt('', 'All papers', F.paper)}${['1', '2', '3', '4'].map(p => opt(p, 'Paper ' + p, F.paper)).join('')}</select>
        <select id="fa" aria-label="Area">${opt('', 'All areas', F.area)}${[...new Set(Q.map(q => q.area))].sort().map(a => opt(a, a, F.area)).join('')}</select>
        <select id="fs" aria-label="Source">${opt('', 'All sources', F.src)}${opt('nbems', 'NBEMS papers', F.src)}${opt('reported', 'Reported topics', F.src)}${opt('theme', 'High-yield', F.src)}</select>
        <select id="fx" aria-label="Status">${opt('', 'Any status', F.status)}${opt('todo', 'To do', F.status)}${Object.entries(ST).map(([k, v]) => opt(k, v, F.status)).join('')}</select>
      </div>
      <p class="label">${list.length} of ${Q.length} questions</p>
      <ol class="rows">${list.map(q => `
        <li class="row q-row link">${icon(q)}
          <span class="meta"><span class="status-dot ${status(q.id)}" title="${ST[status(q.id)]}"></span>${q.sess[0] ? esc(q.sess[0]) : (q.src === 'theme' ? 'High-yield' : 'Reported')}</span>
          <span class="title"><a href="#q=${q.id}">${q.q}</a><small>${esc(q.topic)} · ${chRefs(q)}</small></span>
          <span class="end">${esc(q.marks)} m</span></li>`).join('')}</ol>`;
    const on = (id, k) => $(id).addEventListener(id === '#ft' ? 'input' : 'change', e => { F[k] = e.target.value; save(); });
    on('#ft', 'text'); on('#fp', 'paper'); on('#fa', 'area'); on('#fs', 'src'); on('#fx', 'status');
    $('#examTabs').addEventListener('click', e => { const b = e.target.closest('[data-exam]'); if (b) { F.exam = b.dataset.exam; save(); } });
  }
  let rr;
  function save() {
    store.set('pf', F); clearTimeout(rr);
    rr = setTimeout(() => {
      const focused = document.activeElement?.id, pos = $('#ft')?.selectionStart;
      browse();
      if (focused) { const el = $('#' + focused); el?.focus(); if (focused === 'ft') el.setSelectionRange(pos, pos); }
    }, 110);
  }
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'start' && list.length) { session(list.map(q => q.id), 'Filtered list'); go(0); }
    if (a === 'due') { session(Q.filter(q => status(q.id) === 'due').map(q => q.id), 'Revision queue'); go(0); }
    if (a === 'random') { const pool = list.length ? list : Q; location.hash = 'q=' + pool[Math.floor(Math.random() * pool.length)].id; }
    if (a === 'export') exportAnswers();
    if (a === 'clear') { Object.assign(F, { exam: '', paper: '', area: '', src: '', status: '', text: '', topic: '' }); save(); }
    if (a === 'untopic') { F.topic = ''; save(); }
  });

  /* ---------------------------------------------------------- one question */
  function session(ids, label) { store.set('sess', { ids, label }); }
  function go(i) { const s = store.get('sess'); if (s && s.ids[i]) location.hash = 'q=' + s.ids[i]; }
  function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }
  function fmt(s) {
    const neg = s < 0; s = Math.abs(s);
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
    return (neg ? '+' : '') + (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(x).padStart(2, '0');
  }
  function countdown(el, end) {
    stopTimer();
    const tick = () => { const left = Math.round((end - Date.now()) / 1000); el.textContent = fmt(left); el.classList.toggle('over', left < 0); };
    tick(); timer = setInterval(tick, 1000);
  }

  function showQ(id) {
    const q = byId[id]; if (!q) { location.hash = ''; return; }
    stopTimer();
    let S = store.get('sess');
    if (!S || !S.ids.includes(id)) { session(list.some(x => x.id === id) ? list.map(x => x.id) : [id], list.some(x => x.id === id) ? 'Filtered list' : 'Single question'); S = store.get('sess'); }
    const idx = S.ids.indexOf(id), total = S.ids.length;
    const revealed = !!store.get('rev:' + id, false);
    root.innerHTML = `
      <div class="tabs"><a href="#">← All questions</a><span class="label">${esc(S.label)} · ${idx + 1} / ${total}</span>
        <span class="end label">Suggested <span class="timer" id="tm">--:--</span></span><button id="tmStart">[T] Start timer</button></div>
      <header class="q-head" style="margin-top:20px"><div class="tags">${tags(q)}</div>
        <h1>${q.q}</h1>
        <p class="label">${esc(q.topic)} · ${esc(q.marks)} marks · ${chRefs(q)}</p></header>
      <div class="panel ${revealed ? 'split' : ''}">
        <section>
          <div class="label" style="margin-bottom:8px">Your answer · saved on this device</div>
          <textarea id="ta" placeholder="Write as in the exam hall: definition → classification/causes → diagnosis → stepwise management → complications/prevention. Add a flowchart or table where it helps.">${esc(ans(id))}</textarea>
          <div class="label" id="wc" style="margin-top:6px"></div>
          <div class="btns"><button class="btn" id="reveal">${revealed ? 'Hide' : 'Show'} model answer</button>
            <button class="btn ghost" id="clr">Clear my answer</button></div>
        </section>
        <section class="answer" id="ansBox" ${revealed ? '' : 'hidden'}>
          <div class="label" style="margin-bottom:8px">Model answer · synthesis keyed to Williams 26e</div>
          ${q.a}
          <p class="label" style="margin-top:20px">${chRefs(q)}: read these chapters for the full detail, tables and figures</p>
          <h3>How did you do?</h3>
          <p class="tiny muted">Compare headings first (did you have the right structure?), then key facts and numbers. The question returns on the day you are likely to start forgetting it.</p>
          ${rateButtons(id)}
          ${qstate(id) ? `<p class="label" style="margin-top:10px">Next review ${new Date(S.dayStart(qstate(id).due)).toLocaleDateString()}</p>` : ''}
        </section>
      </div>
      <nav class="pager"><button class="btn ghost" id="prev" ${idx > 0 ? '' : 'disabled'}>← Previous</button>
        <button class="btn ghost" id="next" ${idx < total - 1 ? '' : 'disabled'}>Next →</button></nav>`;
    const ta = $('#ta'), wc = $('#wc');
    const count = () => { const n = (ta.value.match(/\S+/g) || []).length; wc.textContent = `${n} words · aim for 350–600 words + one diagram or table for 10 marks`; };
    let sv; ta.addEventListener('input', () => { count(); clearTimeout(sv); sv = setTimeout(() => store.set('ans:' + id, ta.value), 300); });
    count();
    const tKey = 'tm:' + id, saved = store.get(tKey, null);
    if (saved) countdown($('#tm'), saved.end); else $('#tm').textContent = fmt(minutes(q.marks) * 60);
    const startT = () => { const end = Date.now() + minutes(q.marks) * 60e3; store.set(tKey, { end }); countdown($('#tm'), end); ta.focus(); };
    $('#tmStart').onclick = startT;
    ta.addEventListener('keydown', e => e.stopPropagation());
    $('#clr').onclick = () => { if (confirm('Delete your saved answer for this question?')) { ta.value = ''; store.set('ans:' + id, ''); count(); } };
    $('#reveal').onclick = () => {
      const box = $('#ansBox'), show = box.hidden;
      box.hidden = !show; $('.panel').classList.toggle('split', show);
      $('#reveal').textContent = (show ? 'Hide' : 'Show') + ' model answer';
      store.set('rev:' + id, show);
      if (show) { store.set('ans:' + id, ta.value); if (innerWidth < 1180) box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    };
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
      rateQ(id, +b.dataset.r);
      store.set(tKey, null); stopTimer();
      if (idx < total - 1) go(idx + 1); else location.hash = '';
    });
    $('#prev').onclick = () => go(idx - 1);
    $('#next').onclick = () => go(idx + 1);
    document.onkeydown = e => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
      if (e.key === 'ArrowRight' && idx < total - 1) go(idx + 1);
      if (e.key === 'ArrowLeft' && idx > 0) go(idx - 1);
      if (e.key.toLowerCase() === 't') startT();
      if (e.key.toLowerCase() === 'a') $('#reveal').click();
    };
    scrollTo(0, 0);
  }

  function rateButtons(id) {
    const pv = S.preview(qstate(id), Date.now(), 'q:' + id), now = Date.now();
    const L = { 1: ['Missed key points', 'r1'], 2: ['Partly right', 'r2'], 3: ['Good answer', 'r3'], 4: ['Could teach it', 'r3'] };
    return `<div class="rate rate4q">${[1, 2, 3, 4].map(g => `<button class="${L[g][1]}" data-r="${g}">${L[g][0]}<small>again in ${LBL(pv[g], now)}</small></button>`).join('')}</div>`;
  }
  function rateQ(id, g) {
    const all = store.get('qsrs', {});
    all[id] = S.review(qstate(id), g, Date.now(), 'q:' + id).card;
    store.set('qsrs', all); store.set('rate:' + id, null); logDay('q');
  }

  /* ---------------------------------------------------------- outline drill (5 minutes) */
  function outline(html) {
    // the model answer's own headings and bold lead-ins are the skeleton an examiner looks for
    const d = document.createElement('div'); d.innerHTML = html;
    const hs = [...d.querySelectorAll('h3,h4,h5')].map(h => h.textContent.trim());
    const bold = [...d.querySelectorAll('p > strong:first-child, li > strong:first-child')].map(b => b.textContent.replace(/[:.]\s*$/, '').trim()).filter(t => t.length > 2 && t.length < 60);
    return { hs, bold: [...new Set(bold)].slice(0, 18) };
  }
  function drill(id) {
    const q = byId[id]; if (!q) { location.hash = ''; return; }
    stopTimer();
    const o = outline(q.a);
    root.innerHTML = `
      <div class="tabs"><a href="#">← All questions</a><span class="label">Outline drill · 5 minutes</span>
        <span class="end label">Time <span class="timer" id="dt">5:00</span></span></div>
      <header class="q-head" style="margin-top:20px"><div class="tags">${tags(q)}</div><h1>${q.q}</h1>
        <p class="label">${esc(q.topic)} · ${esc(q.marks)} marks · ${chRefs(q)}</p></header>
      <p class="small">Write only the skeleton you would use in the hall: headings, the key points under each, one table or flowchart you would draw. No full sentences. This trains recall and structure, which is most of the marks, in a fraction of the time.</p>
      <textarea id="dta" style="min-height:220px" placeholder="Definition · Causes/classification · Diagnosis · Management (stepwise) · Complications · Prevention…">${esc(store.get('drill:' + id, ''))}</textarea>
      <div class="btns"><button class="btn" id="dshow">Compare with the model skeleton</button><a class="btn ghost" href="#q=${id}">Write the full answer instead</a></div>
      <section id="dres" hidden>
        <h3>The model answer's structure</h3>
        <ol>${o.hs.map(h => `<li>${esc(h)}</li>`).join('') || '<li>See the full answer</li>'}</ol>
        ${o.bold.length ? `<p class="small"><strong>Key points it makes:</strong> ${o.bold.map(esc).join(' · ')}</p>` : ''}
        <details><summary><span class="n"></span><span class="t">Full model answer</span><span class="end"></span></summary><div class="body answer">${q.a}</div></details>
        <h3>How close was your skeleton?</h3>${rateButtons(id)}
      </section>`;
    const end = Date.now() + 5 * 60e3; countdown($('#dt'), end);
    const ta = $('#dta'); ta.focus();
    ta.addEventListener('input', () => store.set('drill:' + id, ta.value));
    ta.addEventListener('keydown', e => e.stopPropagation());
    $('#dshow').onclick = () => { $('#dres').hidden = false; stopTimer(); $('#dres').scrollIntoView({ behavior: 'smooth' }); };
    root.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { rateQ(id, +b.dataset.r); window.OBG.toast('Saved. It will come back when due.'); location.hash = ''; });
    scrollTo(0, 0);
  }

  /* ---------------------------------------------------------- mock paper */
  function mockSetup() {
    stopTimer();
    root.innerHTML = `<div class="tabs"><a href="#">← All questions</a></div>
      <h2>Mock paper</h2>
      <p>Ten questions in three hours for 100 marks, as in the NBEMS hall. Allow about 15–17 minutes per 10-mark question and keep 10 minutes to review. Write on paper or in the boxes here, then reveal each model answer and rate yourself honestly.</p>
      <div class="toolbar"><select id="me">${opt('DNB', 'DNB pattern')}${opt('DGO', 'DGO pattern')}</select>
        <select id="mp">${opt('', 'Mixed papers')}${['1', '2', '3', '4'].map(p => opt(p, 'Paper ' + p)).join('')}</select>
        <button class="btn" id="mgo">Generate paper →</button></div>
      <p class="label">Questions you have not attempted, or that are due for revision, are picked first.</p>`;
    $('#mgo').onclick = () => {
      const e = $('#me').value, p = $('#mp').value;
      const pri = q => ({ new: 0, due: 1, draft: 2, revise: 3, mastered: 4 }[status(q.id)] + Math.random());
      const ids = Q.filter(q => q.exam.includes(e) && (!p || q.paper === p)).sort((a, b) => pri(a) - pri(b)).slice(0, 10).map(q => q.id);
      if (!ids.length) return;
      store.set('mock', { ids, e, p, end: Date.now() + 3 * 3600e3 });
      mockView();
    };
  }
  function mockView() {
    const m = store.get('mock'); if (!m) return mockSetup();
    root.innerHTML = `<div class="tabs"><a href="#">← All questions</a><span class="label">Mock ${esc(m.e)}${m.p ? ' · Paper ' + m.p : ''}</span>
      <span class="end label">Time left <span class="timer" id="mt"></span></span><button id="mend">End mock</button></div>
      <ol class="rows">${m.ids.filter(id => byId[id]).map((id, i) => `<li class="row link">${icon(byId[id])}<span class="meta">Q${i + 1} · ${esc(byId[id].marks)} m</span>
        <span class="title"><a href="#q=${id}">${byId[id].q}</a></span><span class="end">${ST[status(id)]}</span></li>`).join('')}</ol>
      <p class="label" style="margin-top:14px">Write all ten against the clock first, then open each one to compare with the model answer.</p>`;
    session(m.ids, 'Mock paper');
    countdown($('#mt'), m.end);
    $('#mend').onclick = () => { store.set('mock', null); location.hash = ''; };
  }

  function exportAnswers() {
    const out = Q.filter(q => ans(q.id).trim()).map(q => {
      return `### ${q.id} | ${q.topic}\nQ: ${q.q.replace(/<[^>]+>/g, ' ')}\nStatus: ${ST[status(q.id)]}\n\n${ans(q.id)}\n`;
    }).join('\n---\n\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([out || 'No answers written yet.'], { type: 'text/plain' }));
    a.download = 'obg-prep-answers-' + new Date().toISOString().slice(0, 10) + '.txt'; a.click();
  }

  /* ---------------------------------------------------------- routing */
  function route() {
    document.onkeydown = null;
    const h = decodeURIComponent(location.hash.slice(1));
    if (h.startsWith('q=')) showQ(h.slice(2));
    else if (h.startsWith('drill=')) drill(h.slice(6));
    else if (h.startsWith('topic=')) { F.topic = h.slice(6); store.set('pf', F); history.replaceState(null, '', location.pathname); browse(); }
    else if (h === 'mock') store.get('mock') ? mockView() : mockSetup();
    else browse();
  }
  Promise.all([getJSON('data/questions.json'), getJSON('data/topics.json')]).then(([data, tps]) => {
    Q = data; TOPICS = Object.fromEntries(tps.map(t => [t.id, t.title]));
    Q.forEach(q => { byId[q.id] = q; q._s = norm(q.q.replace(/<[^>]+>/g, ' ') + ' ' + q.topic + ' ' + q.sess.join(' ') + ' ' + q.area + ' ' + q.id + ' ' + q.exam.join(' ') + ' ' + q.topics.join(' ')); });
    const pre = new URLSearchParams(location.search);
    if (pre.has('exam')) F.exam = pre.get('exam');
    if (pre.has('paper')) F.paper = pre.get('paper');
    if (pre.has('topic')) F.text = pre.get('topic');
    if (pre.has('src')) F.src = pre.get('src');
    if (pre.has('status')) F.status = pre.get('status');
    if ([...pre.keys()].length) { store.set('pf', F); history.replaceState(null, '', location.pathname + location.hash); }
    list = filtered();
    addEventListener('hashchange', route); route();
  }).catch(() => { root.innerHTML = '<p class="note warn">Could not load the question bank. Check your connection and reload.</p>'; });
})();

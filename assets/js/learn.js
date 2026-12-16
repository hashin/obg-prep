/* Learn: index of all chapters (both books) and the module reader. Hash: #O18 or #O18/section-id. */
(() => {
  'use strict';
  const { $, store, getJSON, esc, norm, profile, mods, markModule, logDay, toast } = window.OBG;
  const root = $('#learn'), side = $('#lside');
  let B, T, CON, PYQ, Q, U, G, CARDS;
  const F = Object.assign({ book: '', sort: 'plan', show: '', text: '' }, store.get('lf', {}));

  Promise.all(['books', 'topics', 'concepts', 'pyq', 'questions', 'updates', 'glossary', 'cards'].map(n => getJSON(`data/${n}.json`)))
    .then(([b, t, c, p, q, u, g, cards]) => { B = b; T = t; CON = c; PYQ = p.items; Q = q; U = u; G = g; CARDS = cards; route(); })
    .catch(() => { root.innerHTML = '<p class="note warn">Could not load the study data. Check your connection and reload.</p>'; });
  addEventListener('hashchange', route);

  const track = () => profile()?.track || 'DNB';
  const label = m => `${m.book === 'O' ? 'Obs' : 'Gyn'} ${m.n}`;
  const topic = id => T.find(t => t.id === id);
  const tierOf = m => {
    const ts = m.topics.map(id => topic(id)?.pred?.[track()]?.tier).filter(Boolean);
    return ts.includes('A') ? 'A' : ts.includes('B') ? 'B' : ts.length ? 'C' : '';
  };
  const tierTag = t => t ? `<span class="tier t${t}" title="Predicted likelihood tier for your exam (High-yield page)">${t}</span>` : '';
  const status = m => { const p = mods()[m.id] || {}; return p.done ? 'done' : (p.read || p.pre) ? 'reading' : ''; };

  function route() {
    const h = decodeURIComponent(location.hash.slice(1));
    const [id, sec] = h.split('/');
    const m = B.modules.find(x => x.id === id);
    if (m) moduleView(m, sec); else index();
  }

  /* ------------------------------------------------ index */
  function planOrder() {
    const p = profile();
    if (!p || !window.Planner) {
      const o = [], a = B.order.O, g = B.order.G;
      for (let i = 0; i < Math.max(a.length, g.length); i++) { if (a[i]) o.push(a[i]); if (g[i]) o.push(g[i]); }
      return o;
    }
    return window.Planner.plan({ modules: B.modules, order: B.order, track: p.track, exam: new Date(p.exam).getTime(), minutes: p.minutes, prog: {}, known: p.known }).items.map(i => i.id);
  }
  function index() {
    document.title = 'Learn · obg.prep';
    const t = norm(F.text.trim());
    let list = B.modules.filter(m => (!F.book || m.book === F.book) &&
      (!F.show || (F.show === 'notes' ? m.note : F.show === 'todo' ? status(m) !== 'done' : status(m) === 'done')) &&
      (!t || norm(m.title + ' ' + m.section + ' ' + label(m)).includes(t)));
    if (F.sort === 'book') list.sort((a, b) => a.book.localeCompare(b.book) * -1 || a.n - b.n);
    else if (F.sort === 'yield') list.sort((a, b) => b.y[track()] - a.y[track()]);
    else { const o = planOrder(); list.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id)); }
    const nNotes = B.modules.filter(m => m.note).length, nDone = B.modules.filter(m => status(m) === 'done').length;
    const opt = (v, l, c) => `<option value="${v}"${c === v ? ' selected' : ''}>${l}</option>`;
    root.innerHTML = `
      <div class="stats"><div><div class="stat">${nDone}<span class="muted">/${B.modules.length}</span></div><div class="label">done</div></div>
        <div><div class="stat">${nNotes}</div><div class="label">with full notes</div></div>
        <div><div class="stat">${CARDS.length}</div><div class="label">flashcards</div></div></div>
      <div class="tabs" id="bk"><button data-b="" class="${F.book === '' ? 'on' : ''}">Both books</button><button data-b="O" class="${F.book === 'O' ? 'on' : ''}">Obstetrics</button><button data-b="G" class="${F.book === 'G' ? 'on' : ''}">Gynaecology</button></div>
      <div class="toolbar"><input type="search" id="lt" placeholder="Find a chapter: preeclampsia, fistula, PCOS…" value="${esc(F.text)}" aria-label="Find a chapter">
        <select id="ls" aria-label="Order">${opt('plan', 'My plan order', F.sort)}${opt('yield', 'Most likely examined first', F.sort)}${opt('book', 'Book order', F.sort)}</select>
        <select id="lf" aria-label="Show">${opt('', 'All', F.show)}${opt('todo', 'Not done', F.show)}${opt('done', 'Done', F.show)}${opt('notes', 'With full notes', F.show)}</select></div>
      <ol class="rows">${list.map(m => `<li><a class="row" href="#${m.id}">${window.pix(m.book === 'O' ? 'uterus' : 'heart')}
        <span class="meta"><span class="status-dot ${status(m) === 'done' ? 'mastered' : status(m) === 'reading' ? 'due' : ''}"></span>${label(m)}</span>
        <span class="title">${esc(m.title)}<small>${esc(m.section)} · ${m.min} min${m.cards ? ` · ${m.cards} cards` : ''}${m.note ? '' : ' · book + checklist'}</small></span>
        <span class="end">${tierTag(tierOf(m))}</span></a></li>`).join('')}</ol>`;
    const save = () => { store.set('lf', F); const pos = $('#lt').selectionStart, foc = document.activeElement?.id; index(); if (foc) { $('#' + foc)?.focus(); if (foc === 'lt') $('#lt').setSelectionRange(pos, pos); } };
    let tm; $('#lt').addEventListener('input', e => { F.text = e.target.value; clearTimeout(tm); tm = setTimeout(save, 120); });
    $('#ls').addEventListener('change', e => { F.sort = e.target.value; save(); });
    $('#lf').addEventListener('change', e => { F.show = e.target.value; save(); });
    $('#bk').addEventListener('click', e => { const b = e.target.closest('[data-b]'); if (b) { F.book = b.dataset.b; save(); } });
    side.innerHTML = `<p class="tiny muted" style="margin-top:1.6rem">Tiers A/B/C: how likely the chapter's topics are to be asked in your exam, from past papers (see <a href="predict.html">High-yield</a>).</p>`;
  }

  /* ------------------------------------------------ module */
  async function moduleView(m, sec) {
    document.title = `${label(m)} ${m.title} · obg.prep`;
    const note = m.note ? await getJSON(`data/notes/${m.id}.json`).catch(() => null) : null;
    const prog = mods()[m.id] || {};
    const sibs = B.modules.filter(x => x.book === m.book).sort((a, b) => a.n - b.n);
    const i = sibs.indexOf(m), prev = sibs[i - 1], next = sibs[i + 1];
    const myCards = CARDS.filter(c => c.m === m.id);
    const srs = store.get('srs', {});
    const learned = myCards.filter(c => srs[c.id] && srs[c.id].st > 0).length;
    const topics = m.topics.map(topic).filter(Boolean);
    const pyq = PYQ.filter(x => x.topics.some(t => m.topics.includes(t)))
      .sort((a, b) => b.session.localeCompare(a.session));
    const qs = Q.filter(q => q.m.includes(m.id) || q.topics.some(t => m.topics.includes(t)));
    const ups = U.filter(u => u.topics.some(t => m.topics.includes(t)));
    const terms = G.filter(g => g.m.includes(m.id));
    const steps = [['pre', 'Pretest'], ['read', 'Read'], ['cards', 'Flashcards'], ['done', 'Done']];
    root.innerHTML = `
      <div class="tabs"><a href="#">← All chapters</a>${prev ? `<a href="#${prev.id}">‹ ${label(prev)}</a>` : ''}${next ? `<a href="#${next.id}">${label(next)} ›</a>` : ''}
        <button class="end" data-feedback="${label(m)} ${esc(m.title)}">Report / suggest</button></div>
      <header class="mod-head">
        <div class="label">${m.book === 'O' ? 'Williams Obstetrics 26e' : 'Williams Gynecology 4e'} · ${esc(m.section)} · pp. ${m.p1}–${m.p2}</div>
        <h1>${label(m)} · ${esc(m.title)}</h1>
        <div class="tags">${topics.map(t => `<a class="tag" href="predict.html#${t.id}">${tierTag(t.pred?.[track()]?.tier)} ${esc(t.title)}</a>`).join('')}</div>
        <ol class="stepper">${steps.map(([k, l]) => `<li class="${prog[k] ? 'ok' : ''}">${l}</li>`).join('')}</ol>
      </header>
      ${note ? pretest(m, myCards, prog) : ''}
      ${note ? notesHTML(note) : `<div class="note"><p><strong>Full notes for this chapter are being written.</strong> Until then: read pp. ${m.p1}–${m.p2} of the book with the checklist below. Tick each heading once you can explain it aloud in two sentences; that is the standard the exam asks for.</p></div>`}
      ${myCards.length ? `<section class="mod-cards"><h2 class="section-label">Flashcards · ${myCards.length}</h2>
        <p>${learned ? `${learned} of ${myCards.length} already in your reviews.` : 'Add them now; they come back on their own schedule.'}</p>
        <div class="btns"><a class="btn" href="cards.html#m=${m.id}">${learned < myCards.length ? `Learn ${myCards.length - learned} new card${myCards.length - learned > 1 ? 's' : ''} now` : 'Review this chapter'}</a>
          <button class="btn ghost" id="markDone">${prog.done ? 'Done ✓ (undo)' : 'Mark chapter done'}</button></div>
        <details><summary><span class="n">${window.pix('cards')}</span><span class="t">See all cards</span><span class="end"></span></summary>
          <div class="body"><ol class="card-list">${myCards.map(c => `<li><div>${c.f}</div><div class="muted">${c.b}</div></li>`).join('')}</ol></div></details></section>`
        : `<div class="btns"><button class="btn" id="markDone">${prog.done ? 'Done ✓ (undo)' : 'Mark chapter done'}</button></div>`}
      ${checklist(m, !note)}
      ${pyq.length || qs.length ? `<h2 class="section-label">Asked in the exam</h2>
        ${pyq.length ? `<ol class="pyq">${pyq.slice(0, 14).map(x => `<li><span class="label">${x.exam} ${x.session} · P${x.paper}${x.q ? ' Q' + x.q : ''}${x.src === 'reported' ? ' · reported' : ''}</span> ${esc(x.s)}${x.qid ? ` · <a href="practice.html#q=${x.qid}">model answer</a>` : ''}</li>`).join('')}</ol>` : ''}
        ${qs.length ? `<p><a class="btn ghost sm" href="practice.html#topic=${m.topics[0] || ''}">Practise ${qs.length} question${qs.length > 1 ? 's' : ''} on these topics</a></p>` : ''}` : ''}
      ${ups.length ? `<h2 class="section-label">Guideline updates for this chapter</h2><ol class="rows">${ups.map(u => `<li><a class="row" href="updates.html#${u.id}">${window.pix('spark')}<span class="meta">${esc(u.date)}</span><span class="title">${esc(u.title)}<small>${esc(u.org)}</small></span><span class="end"></span></a></li>`).join('')}</ol>` : ''}
      ${terms.length ? `<h2 class="section-label">Glossary terms</h2><p class="small">${terms.map(g => `<a class="gl" href="glossary.html#${g.id}">${esc(g.t)}</a>`).join(' · ')}</p>` : ''}
      <div class="pager">${prev ? `<a class="btn ghost" href="#${prev.id}">‹ ${label(prev)} ${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a class="btn ghost" href="#${next.id}">${label(next)} ${esc(next.title)} ›</a>` : ''}</div>`;
    side.innerHTML = note ? `<div class="label" style="margin-top:1.6rem">On this page</div><ol class="toc">${note.sections.map(s => `<li><a href="#${m.id}/${s.id}">${esc(s.h)}</a></li>`).join('')}<li><a href="#${m.id}/checklist">Book checklist</a></li></ol>` : '';
    wire(m, note, myCards);
    if (sec) { const el = document.getElementById(sec === 'checklist' ? 'checklist' : 'sec-' + sec); el?.scrollIntoView(); } else scrollTo(0, 0);
  }

  function notesHTML(note) {
    return `<div class="notes">${note.intro || ''}${note.sections.map(s => `<section class="nsec" id="sec-${s.id}"><h2>${esc(s.h)}</h2>${s.html}</section>`).join('')}
      <p class="tiny muted">Original notes written for obg.prep (${esc(note.status)}${note.updated ? ', updated ' + esc(note.updated) : ''}). They summarise and explain; for figures, tables and full detail use the book pages above.</p></div>`;
  }

  function pretest(m, cards, prog) {
    if (prog.pre || prog.read) return '';
    const qs = cards.filter(c => c.t?.includes('pre')).concat(cards.filter(c => c.k === 'q' && !c.t?.includes('pre'))).slice(0, 3);
    if (!qs.length) return '';
    return `<section class="pretest card" id="pretest"><div class="label">Step 1 · Pretest · 2 minutes</div>
      <p>Before reading, try these. Guess if you have to: being wrong first makes the right answer stick better (the pretesting effect).</p>
      <ol>${qs.map(c => `<li><div>${c.f}</div><details class="pt"><summary><span class="n"></span><span class="t small">Show answer</span><span class="end"></span></summary><div class="body muted">${c.b}</div></details></li>`).join('')}</ol>
      <div class="btns"><button class="btn sm" id="preDone">Done, start reading</button></div></section>`;
  }

  function checklist(m, open) {
    const items = CON[m.id] || [];
    if (!items.length) return '';
    const chk = store.get('chk', {})[m.id] || [];
    const n1 = items.filter(x => x[2] <= 2).length;
    return `<details id="checklist" class="checkl"${open ? ' open' : ''}><summary><span class="n">${window.pix('check')}</span>
      <span class="t">Everything in the book chapter<small>${n1} headings · tick what you can explain · ${chk.length} ticked</small></span><span class="end"></span></summary>
      <div class="body"><ul class="concepts tick">${items.map((x, i) => `<li class="l${x[2]}"><label><input type="checkbox" data-ci="${i}"${chk.includes(i) ? ' checked' : ''}> ${esc(x[0])}${x[1] ? ` <span class="pg">p.${x[1]}</span>` : ''}</label></li>`).join('')}</ul></div></details>`;
  }

  function wire(m, note, myCards) {
    $('#preDone')?.addEventListener('click', () => { markModule(m.id, 'pre'); $('#pretest').remove(); toast('Now read: look for the answers you missed.'); });
    $('#markDone')?.addEventListener('click', () => {
      const p = mods()[m.id] || {};
      if (p.done) { markModule(m.id, 'done', null); toast('Marked not done.'); }
      else { markModule(m.id, 'read'); markModule(m.id, 'done'); logDay('read'); toast(myCards.length ? 'Done. Its cards will keep it fresh.' : 'Done.'); }
      moduleView(m);
    });
    root.querySelector('#checklist')?.addEventListener('change', e => {
      const i = +e.target.dataset.ci; if (Number.isNaN(i)) return;
      const all = store.get('chk', {}); const s = new Set(all[m.id] || []);
      e.target.checked ? s.add(i) : s.delete(i); all[m.id] = [...s]; store.set('chk', all);
    });
    if (note) {
      const last = root.querySelector('.nsec:last-of-type');
      if (last && 'IntersectionObserver' in window) {
        const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { if (!(mods()[m.id] || {}).read) { markModule(m.id, 'read'); logDay('read'); } io.disconnect(); } });
        io.observe(last);
      }
    }
  }
})();

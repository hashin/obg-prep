/* Flashcard review with FSRS-6 (assets/js/fsrs.js).
   Hash options (combine with &):
     #due            due cards (default)            #n=30        stop after 30 cards
     #m=O18          learn/review one chapter       #t=pph       one topic (all its chapters)
     #u=<update id>  cards of one guideline update  #hy          high-yield cram (top-tier topics)  */
(() => {
  'use strict';
  const { $, store, getJSON, esc, profile, scheduler, logDay, toast, markModule } = window.OBG;
  const root = $('#cards'), side = $('#cside');
  const F = scheduler(), L = window.FSRS.label;
  const GR = { 1: 'Again', 2: 'Hard', 3: 'Good', 4: 'Easy' };
  let CARDS, byId, B, T, opts, queue = [], done = [], undo = [], cur = null, shown = false, t0 = Date.now(), srs;

  Promise.all([getJSON('data/cards.json'), getJSON('data/books.json'), getJSON('data/topics.json')]).then(([c, b, t]) => {
    CARDS = c; B = b; T = t; byId = Object.fromEntries(c.map(x => [x.id, x]));
    start();
  }).catch(() => { root.innerHTML = '<p class="note warn">Could not load cards. Check your connection and reload.</p>'; });
  addEventListener('hashchange', start);

  const parse = () => Object.fromEntries(location.hash.slice(1).split('&').filter(Boolean).map(kv => { const [k, v] = kv.split('='); return [k, v === undefined ? true : decodeURIComponent(v)]; }));
  const track = () => profile()?.track || 'DNB';
  function tierScore(card) {
    // expected exam questions of the topics behind this card (higher = more valuable to keep alive)
    const m = B.modules.find(x => x.id === card.m);
    if (m) return m.y[track()] || 0;
    return 0.5; // update cards: recent guidelines are examined often
  }
  function moduleCards(id) { return CARDS.filter(c => c.m === id); }

  function start() {
    opts = parse(); srs = store.get('srs', {}); done = []; undo = []; t0 = Date.now(); shown = false;
    const now = Date.now();
    let pool, label, introduce = false;
    if (opts.m) { pool = moduleCards(opts.m); introduce = true; const mm = B.modules.find(x => x.id === opts.m); label = mm ? `${mm.book === 'O' ? 'Obs' : 'Gyn'} ${mm.n} · ${mm.title}` : opts.m; }
    else if (opts.t) { const t = T.find(x => x.id === opts.t); pool = CARDS.filter(c => t && t.mods.includes(c.m)); introduce = true; label = t ? t.title : opts.t; }
    else if (opts.u) { pool = CARDS.filter(c => c.m === 'U:' + opts.u); introduce = true; label = 'Guideline update'; }
    else if (opts.hy) {
      const top = new Set(T.filter(t => t.pred?.[track()]?.tier === 'A').flatMap(t => t.mods));
      pool = CARDS.filter(c => top.has(c.m) && srs[c.id] && srs[c.id].st > 0);
      label = 'High-yield cram (tier A topics you have learned)';
    } else { pool = CARDS.filter(c => srs[c.id] && F.isDue(srs[c.id], now)); label = 'Due today'; }

    const learning = [], review = [], fresh = [];
    for (const c of pool) {
      const s = srs[c.id];
      if (!s || s.st === 0) { if (introduce) fresh.push(c); }
      else if (s.st === 1 || s.st === 3) learning.push(c);
      else if (F.isDue(s, now) || opts.hy || introduce && opts.all) review.push(c);
    }
    learning.sort((a, b) => srs[a.id].due - srs[b.id].due);
    const limit = +opts.n || 400;
    if (opts.hy) review.sort((a, b) => (F.retrievability(srs[a.id], now) ?? 1) - (F.retrievability(srs[b.id], now) ?? 1));
    else if (review.length > limit) {
      // Backlog: keep the most valuable cards alive first, and among those the ones still likely remembered.
      review.sort((a, b) => tierScore(b) - tierScore(a) || (F.retrievability(srs[b.id], now) ?? 0) - (F.retrievability(srs[a.id], now) ?? 0));
    } else review.sort((a, b) => srs[a.id].due - srs[b.id].due);
    queue = [...learning, ...review, ...fresh].slice(0, limit).map(c => c.id);
    root.dataset.label = label;
    if (!queue.length) return empty(label);
    document.body.dataset.ownKeys = '1';
    nextCard();
  }

  function empty(label) {
    document.body.dataset.ownKeys = '';
    const total = Object.values(srs).filter(s => s.st > 0).length;
    root.innerHTML = `<h1>${esc(label)}</h1><p>${total ? 'Nothing is due here right now. Cards come back on the day you are most likely to be about to forget them.' : 'You have no cards yet. Cards are added when you finish a chapter on the Learn page, or from a guideline update.'}</p>
      <div class="btns"><a class="btn" href="learn.html">Learn a chapter</a><a class="btn ghost" href="index.html">Back to Today</a>${total ? '<a class="btn ghost" href="#hy">High-yield cram</a>' : ''}</div>`;
    sidebar();
  }

  function nextCard() {
    const now = Date.now();
    // learning cards not yet due go behind others; if only they remain, show the soonest (short-term memory model handles it)
    queue.sort((a, b) => {
      const sa = srs[a], sb = srs[b];
      const wa = sa && (sa.st === 1 || sa.st === 3) && sa.due > now ? sa.due : 0;
      const wb = sb && (sb.st === 1 || sb.st === 3) && sb.due > now ? sb.due : 0;
      return wa - wb;
    });
    const id = queue.shift();
    if (!id) return finish();
    cur = byId[id]; shown = false;
    render();
  }

  function origin(c) {
    if (c.m.startsWith('U:')) return `<a href="updates.html#${esc(c.m.slice(2))}">Guideline update</a>`;
    const m = B.modules.find(x => x.id === c.m);
    return m ? `<a href="learn.html#${m.id}">${m.book === 'O' ? 'Obs' : 'Gyn'} ${m.n} · ${esc(m.title)}</a>` : '';
  }

  function render() {
    const now = Date.now(), s = srs[cur.id];
    const left = queue.length + 1, n = done.length;
    const pv = shown ? F.preview(s, now, cur.id) : null;
    const isNew = !s || s.st === 0;
    root.innerHTML = `
      <div class="tabs"><span class="label">${esc(root.dataset.label)}</span><span class="label">${n} done · ${left} left · ~${Math.max(1, Math.round(left * 9 / 60))} min</span>
        <a class="end" href="index.html">End session</a></div>
      <div class="progress" style="margin:0 0 18px"><i style="width:${(n / (n + left) * 100).toFixed(1)}%"></i></div>
      <article class="flash${shown ? ' shown' : ''}">
        <div class="label">${isNew ? '<span class="tag acc">New</span> ' : ''}${origin(cur)}${cur.t ? ' · ' + cur.t.map(esc).join(' · ') : ''}</div>
        <div class="front">${cur.f}</div>
        ${shown ? `<div class="back">${cur.b}</div>` : ''}
      </article>
      ${shown ? `<div class="rate4">${[1, 2, 3, 4].map(g => `<button class="g${g}" data-g="${g}"><span>${GR[g]}</span><small>${L(pv[g], now)}</small><kbd>${g}</kbd></button>`).join('')}</div>`
        : `<div class="btns"><button class="btn" id="show">Show answer <kbd>Space</kbd></button></div>`}
      <div class="btns small"><button class="linkish muted" id="undo" ${undo.length ? '' : 'disabled'}>Undo <kbd>Z</kbd></button>
        <button class="linkish muted" data-feedback="Card ${esc(cur.id)}">Report this card</button></div>`;
    sidebar();
  }

  function grade(g) {
    if (!shown || !cur) return;
    const now = Date.now(), before = srs[cur.id];
    const res = F.review(before, g, now, cur.id);
    undo.push({ id: cur.id, before: before ? JSON.parse(JSON.stringify(before)) : null, queue: [...queue], done: [...done] });
    srs[cur.id] = res.card;
    store.set('srs', srs);
    const log = store.get('log', []);
    log.push([Math.round(now / 1000), cur.id, g, res.ivl]);
    if (log.length > 20000) log.splice(0, log.length - 20000);
    store.set('log', log);
    logDay(before && before.st > 0 ? 'rev' : 'new');
    done.push([cur.id, g]);
    if (res.ivl === 0) queue.push(cur.id);   // learning step: comes back in this session
    nextCard();
  }

  function doUndo() {
    const u = undo.pop(); if (!u) return;
    if (u.before) srs[u.id] = u.before; else delete srs[u.id];
    store.set('srs', srs);
    const log = store.get('log', []); log.pop(); store.set('log', log);
    queue = u.queue; done = u.done; cur = byId[u.id]; shown = true; render();
  }

  function finish() {
    document.body.dataset.ownKeys = '';
    const mins = Math.max(1, Math.round((Date.now() - t0) / 60000));
    const total = done.length, again = done.filter(d => d[1] === 1).length;
    if (opts.m) markModule(opts.m, 'cards');
    logDay('min', mins);
    root.innerHTML = `<h1>Session done</h1>
      <div class="stats"><div><div class="stat">${total}</div><div class="label">answers</div></div>
      <div><div class="stat">${total ? Math.round((1 - again / total) * 100) : 0}%</div><div class="label">recalled</div></div>
      <div><div class="stat">${mins}</div><div class="label">minutes</div></div></div>
      <p>${again ? `${again} card${again > 1 ? 's' : ''} slipped; they will come back soon. That is how memory is built.` : 'Clean run.'}</p>
      <div class="btns"><a class="btn" href="index.html">Back to Today</a><a class="btn ghost" href="learn.html">Learn next chapter</a></div>`;
    sidebar();
  }

  function sidebar() {
    const all = Object.values(srs).filter(s => s.st > 0);
    const now = Date.now();
    const rs = all.filter(s => s.st === 2).map(s => F.retrievability(s, now)).filter(x => x != null);
    const avg = rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : null;
    side.innerHTML = `<div class="label" style="margin-top:1.6rem">Your memory</div>
      <p class="small">${all.length} cards in rotation${avg != null ? ` · estimated recall today <strong>${Math.round(avg * 100)}%</strong>` : ''}. Target ${Math.round((profile()?.retention || 0.9) * 100)}% (change in <a href="plan.html#settings">Plan</a>).</p>
      <p class="tiny muted">Again = forgot · Hard = recalled with real effort · Good = recalled · Easy = instant. If unsure between two, choose the lower one.</p>`;
  }

  root.addEventListener('click', e => {
    if (e.target.closest('#show')) { shown = true; render(); return; }
    const b = e.target.closest('[data-g]'); if (b) { grade(+b.dataset.g); return; }
    if (e.target.closest('#undo')) doUndo();
    if (e.target.closest('.flash') && !shown) { shown = true; render(); }
  });
  document.addEventListener('keydown', e => {
    if (!cur || !document.body.dataset.ownKeys || e.metaKey || e.ctrlKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    if (!$('#searchDlg').hidden || ($('#fbDlg') && !$('#fbDlg').hidden)) return;
    if ((e.key === ' ' || e.key === 'Enter') && !shown) { e.preventDefault(); shown = true; render(); }
    else if (shown && '1234'.includes(e.key)) { e.preventDefault(); grade(+e.key); }
    else if (e.key.toLowerCase() === 'z') { e.preventDefault(); doUndo(); }
    else if (e.key === 'Escape') location.href = 'index.html';
  });
})();

/* High-yield forecast: topic probabilities from data/topics.json (built by tools/build.py; see docs/PREDICTION.md). */
(() => {
  'use strict';
  const { $, store, getJSON, esc, norm, profile } = window.OBG;
  const root = $('#predict'), side = $('#pside');
  let T, P, B, Q;
  const F = Object.assign({ exam: profile()?.track || 'DNB', paper: '', area: '', tier: '', text: '' }, store.get('yf', {}));

  Promise.all([getJSON('data/topics.json'), getJSON('data/pyq.json'), getJSON('data/books.json'), getJSON('data/questions.json')])
    .then(([t, p, b, q]) => { T = t; P = p; B = b; Q = q; draw(); openHash(); })
    .catch(() => { root.innerHTML = '<p class="note warn">Could not load the forecast. Check your connection and reload.</p>'; });
  addEventListener('hashchange', openHash);

  const modLink = id => { const m = B.modules.find(x => x.id === id); return m ? `<a href="learn.html#${m.id}">${m.book === 'O' ? 'Obs' : 'Gyn'} ${m.n}</a>` : id; };
  const pct = x => Math.round(x * 100) + '%';

  function draw() {
    const ex = F.exam, meta = P.prediction.exams[ex], t = norm(F.text.trim());
    const rows = T.filter(x => x.pred[ex] && (!F.paper || x.pred[ex].sp?.[F.paper] != null) &&
      (!F.area || x.area === F.area) && (!F.tier || x.pred[ex].tier === F.tier) && (!t || norm(x.title + ' ' + x.id).includes(t)))
      .sort((a, b) => F.paper ? (b.pred[ex].sp[F.paper] || 0) - (a.pred[ex].sp[F.paper] || 0) : b.pred[ex].p - a.pred[ex].p);
    const counts = { A: 0, B: 0, C: 0 }; T.forEach(x => x.pred[ex] && counts[x.pred[ex].tier]++);
    const tierOf = {}; T.forEach(x => { if (x.pred[ex]) tierOf[x.id] = x.pred[ex].tier; });
    const past = P.items.filter(i => i.exam === ex && tierOf[i.topics[0]]), byTier = { A: 0, B: 0, C: 0 };
    past.forEach(i => byTier[tierOf[i.topics[0]]]++);
    const sh = k => past.length ? Math.round(byTier[k] / past.length * 100) + '%' : '–';
    const opt = (v, l, c) => `<option value="${v}"${String(c) === String(v) ? ' selected' : ''}>${l}</option>`;
    const papers = Object.entries(B.exams[ex].papers);
    root.innerHTML = `
      <div class="tabs" id="ex"><button data-ex="DNB" class="${ex === 'DNB' ? 'on' : ''}">DNB OBG</button><button data-ex="DGO" class="${ex === 'DGO' ? 'on' : ''}">DGO</button></div>
      <div class="stats">
        <div><div class="stat">${meta.n_items}</div><div class="label">past questions used</div></div>
        <div><div class="stat">${meta.n_sessions}</div><div class="label">sessions (${esc(meta.sessions[0] || '')}–${esc(meta.sessions.at(-1) || '')})</div></div>
        <div><div class="stat" style="color:var(--accent)">${counts.A}</div><div class="label">tier A topics</div></div>
        <div><div class="stat">${counts.B}</div><div class="label">tier B</div></div></div>
      <details class="note" id="honest"><summary><span class="n">${window.pix('chart')}</span><span class="t"><strong>How reliable is this? Less than most “expected questions” lists.</strong><small>What we tested and what it means for you</small></span><span class="end"></span></summary><div class="body">
        <p class="small">We checked whether past papers predict the next one: fitting on all DNB sessions before each session from 2022 to 2025 and scoring on the 90 questions that followed. <strong>Knowing which topics were asked before did not beat treating every syllabus topic of that paper as equally likely.</strong> A new question repeated a topic already asked in the same paper 31% of the time; picking topics at random gives 32%. Examiners range widely across the syllabus.</p>
        <p class="small">What does carry signal is breadth: topics examinable in two or more DNB papers drew about 1.3 questions each over the decade, against 0.6 for single-paper topics. So the percentages below mostly reflect how many papers a topic can appear in, with a small nudge from past frequency and recent guideline changes.</p>
        <p class="small"><strong>What to do with it:</strong> cover every chapter (the plan does this when time allows). When time is short, start with tier A and B and write answers on them, but do not stop there. Even in hindsight, the ${counts.A} tier A topics account for only ${sh('A')} of past ${ex} questions; ${sh('B')} came from tier B and ${sh('C')} from tier C.</p></div></details>
      ${ex === 'DGO' ? `<p class="note warn">DGO papers are less well documented (${meta.n_items} questions; per paper ${Object.entries(meta.items_per_paper).map(([k, v]) => 'P' + k + ': ' + v).join(', ')}). DGO estimates therefore lean on the DNB pattern for the same subject. Treat them as a rough guide and add papers you have (see the footer link to report).</p>` : ''}
      <div class="toolbar"><input type="search" id="yt" placeholder="Find a topic" value="${esc(F.text)}" aria-label="Find a topic">
        <select id="yp" aria-label="Paper">${opt('', 'All papers', F.paper)}${papers.map(([k, v]) => opt(k, `Paper ${k}: ${v}`, F.paper)).join('')}</select>
        <select id="ya" aria-label="Area">${opt('', 'All areas', F.area)}${Object.entries(B.areas).map(([k, v]) => opt(k, v, F.area)).join('')}</select>
        <select id="yr" aria-label="Tier">${opt('', 'All tiers', F.tier)}${opt('A', 'Tier A', F.tier)}${opt('B', 'Tier B', F.tier)}${opt('C', 'Tier C', F.tier)}</select></div>
      <div class="btns"><a class="btn" href="cards.html#hy">Cram tier A flashcards</a><a class="btn ghost" href="learn.html">Study order by yield (Learn → order)</a></div>
      <p class="label">${rows.length} topics · ${F.paper ? `sorted by share of Paper ${F.paper}` : 'sorted by chance of at least one question in the session'}</p>
      <div class="ytable">${rows.map(x => row(x, ex)).join('')}</div>`;
    const save = () => { store.set('yf', F); const foc = document.activeElement?.id, pos = $('#yt').selectionStart; draw(); if (foc) { $('#' + foc)?.focus(); if (foc === 'yt') $('#yt').setSelectionRange(pos, pos); } };
    let tm; $('#yt').addEventListener('input', e => { F.text = e.target.value; clearTimeout(tm); tm = setTimeout(save, 120); });
    $('#yp').addEventListener('change', e => { F.paper = e.target.value; save(); });
    $('#ya').addEventListener('change', e => { F.area = e.target.value; save(); });
    $('#yr').addEventListener('change', e => { F.tier = e.target.value; save(); });
    $('#ex').addEventListener('click', e => { const b = e.target.closest('[data-ex]'); if (b) { F.exam = b.dataset.ex; F.paper = ''; save(); } });
    side.innerHTML = `<div class="label" style="margin-top:1.6rem">How to use this</div>
      <ul class="small"><li><strong>A</strong> (≥40%): learn first, write at least one full answer.</li><li><strong>B</strong> (20–40%): notes, cards, an outline drill.</li><li><strong>C</strong>: chapter and cards. Most sessions still draw several questions from here.</li></ul>
      <p class="tiny muted">The percentage is the estimated chance that the topic appears at least once across all papers of one session. ↑ marks a topic with a guideline change in the last ${P.prediction.params.momentum_years} years. Generated ${esc(P.prediction.generated)}.</p>`;
  }

  function row(x, ex) {
    const pr = x.pred[ex];
    const qn = x.qids.length;
    const items = x.pyq.map(i => P.items[i]).filter(i => i.exam === ex).sort((a, b) => b.session.localeCompare(a.session));
    const other = x.pyq.map(i => P.items[i]).filter(i => i.exam !== ex).length;
    return `<details class="yrow" id="${x.id}"><summary>
        <span class="tier t${pr.tier}">${pr.tier}</span>
        <span class="t">${esc(x.title)}${pr.mom ? ' <span title="Guideline change in recent years" class="mom">↑</span>' : ''}<small>${esc(B.areas[x.area])} · ${ex} paper${x.papers[ex].length > 1 ? 's' : ''} ${x.papers[ex].join(', ')} · asked ${pr.n}×${pr.last ? ', last ' + esc(pr.last) : ''}</small></span>
        <span class="pbar"><i style="width:${pct(pr.p)}"></i></span><span class="end">${pct(pr.p)}</span></summary>
      <div class="body">
        <p class="small">Expected questions per session: <strong>${pr.eq.toFixed(2)}</strong>. By paper: ${Object.entries(pr.sp || {}).map(([k, v]) => `P${k} ${(v * 100).toFixed(1)}% of questions`).join(' · ')}.</p>
        <p class="small">Study: ${x.mods.map(modLink).join(', ') || '—'}${qn ? ` · <a href="practice.html#topic=${x.id}">${qn} practice question${qn > 1 ? 's' : ''}</a>` : ''}${x.upd.length ? ` · <a href="updates.html#${x.upd[0]}">${x.upd.length} update${x.upd.length > 1 ? 's' : ''}</a>` : ''} · <a href="cards.html#t=${x.id}">cards</a></p>
        ${items.length ? `<ol class="pyq">${items.map(i => `<li><span class="label">${i.session} · P${i.paper}${i.q ? ' Q' + i.q : ''}${i.marks ? ' · ' + esc(i.marks) + ' m' : ''}${i.src === 'reported' ? ' · reported' : ''}</span> ${esc(i.s)}${i.url ? ` <a href="${esc(i.url)}" rel="noopener">paper ↗</a>` : ''}${i.qid ? ` · <a href="practice.html#q=${i.qid}">model answer</a>` : ''}</li>`).join('')}</ol>` : `<p class="small muted">Not yet seen in the ${ex} papers we have.${other ? ` Asked ${other}× in the other exam.` : ''}</p>`}
      </div></details>`;
  }

  function openHash() {
    const id = decodeURIComponent(location.hash.slice(1));
    const el = id && document.getElementById(id);
    if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView({ block: 'start' }); }
  }
})();

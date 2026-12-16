/* Today: first-visit onboarding, then a time-boxed session ("I have 15 minutes") built from
   due flashcards, the next chapter in the plan and answer-writing practice. */
(() => {
  'use strict';
  const { $, store, getJSON, esc, profile, setProfile, mods, scheduler, streak, toast } = window.OBG;
  const root = $('#today'), side = $('#side');
  const DAY = 864e5;
  let B, T, CARDS, Q, U;

  Promise.all([getJSON('data/books.json'), getJSON('data/topics.json'), getJSON('data/cards.json'),
    getJSON('data/questions.json'), getJSON('data/updates.json')])
    .then(([b, t, c, q, u]) => { B = b; T = t; CARDS = c; Q = q; U = u; profile() ? today() : onboard(); })
    .catch(() => { root.innerHTML = '<p class="note warn">Could not load the study data. Check your connection and reload.</p>'; });

  const fmtDate = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const modById = id => B.modules.find(m => m.id === id);
  const bookShort = m => (m.book === 'O' ? 'Obs ' : 'Gyn ') + m.n;

  /* ------------------------------------------------ onboarding */
  function onboard() {
    const ses = window.Planner.sessions(Date.now(), 7);
    const areaList = Object.entries(B.areas);
    root.innerHTML = `
      <h1>Set up in one minute</h1>
      <p class="lead">Tell us where you are. We build a plan that fits your exam date and the time you really have, and recompute it every day as you go. Change anything later under <a href="plan.html">Plan</a>.</p>
      <form id="ob" class="ob">
        <fieldset><legend class="label">1 · Your exam</legend>
          <div class="choice" role="radiogroup">
            <label><input type="radio" name="track" value="DNB" required><span><strong>DNB OBG</strong><small>3-year course · 4 theory papers</small></span></label>
            <label><input type="radio" name="track" value="DGO" required><span><strong>DGO</strong><small>2-year diploma · 3 theory papers</small></span></label>
          </div></fieldset>
        <fieldset><legend class="label">2 · When is your final theory exam?</legend>
          <select name="exam" id="obExam">${ses.map((d, i) => `<option value="${d.toISOString().slice(0, 10)}"${i === 1 ? ' selected' : ''}>${d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} · in ${Math.round((d - Date.now()) / DAY / 30.4)} months</option>`).join('')}
            <option value="custom">Another date…</option></select>
          <input type="date" name="examCustom" id="obCustom" hidden>
          <p class="tiny muted">Just started a 3-year DNB? Pick the session about three years away. The exact date can be edited later.</p></fieldset>
        <fieldset><legend class="label">3 · Minutes a day you can give, honestly, on a normal duty day</legend>
          <div class="chips" id="obMin">${[20, 30, 45, 60, 90, 120, 180].map(n => `<button type="button" data-min="${n}" class="${n === 60 ? 'on' : ''}">${n < 60 ? n + ' min' : n / 60 + ' h'}</button>`).join('')}</div>
          <p class="tiny muted">Short sessions work: flashcards take seconds each and the plan adapts. Busy days are expected.</p></fieldset>
        <fieldset><legend class="label">4 · Areas you have already studied well (optional)</legend>
          <p class="tiny muted">These chapters become quick passes: a short summary and flashcards instead of a full read.</p>
          <div class="checks">${areaList.map(([k, v]) => `<label><input type="checkbox" name="known" value="${k}"> ${esc(v)}</label>`).join('')}</div></fieldset>
        <div class="btns"><button class="btn" type="submit">Build my plan →</button></div>
        <p class="tiny muted">Everything is stored only in this browser. Use <em>Backup</em> (footer) to move to another device.</p>
      </form>`;
    let minutes = 60;
    $('#obMin').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (!b) return; minutes = +b.dataset.min; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); });
    $('#obExam').addEventListener('change', e => { $('#obCustom').hidden = e.target.value !== 'custom'; });
    $('#ob').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      let exam = f.get('exam');
      if (exam === 'custom') exam = f.get('examCustom');
      if (!exam || new Date(exam) < Date.now()) { toast('Choose an exam date in the future.'); return; }
      const areas = new Set(f.getAll('known'));
      const topicArea = Object.fromEntries(T.map(t => [t.id, t.area]));
      const known = B.modules.filter(m => m.topics.length && areas.has(topicArea[m.topics[0]])).map(m => m.id);
      setProfile({ track: f.get('track'), exam, minutes, retention: 0.9, known, start: new Date().toISOString().slice(0, 10) });
      today();
      scrollTo(0, 0);
    });
  }

  /* ------------------------------------------------ today */
  function dueCards(F, now) {
    const srs = store.get('srs', {});
    const ids = new Set(CARDS.map(c => c.id));
    return Object.entries(srs).filter(([id, s]) => ids.has(id) && F.isDue(s, now)).map(([id]) => id);
  }
  function today() {
    const p = profile(), F = scheduler(), now = Date.now(), prog = mods();
    const srs = store.get('srs', {});
    const active = Object.values(srs).filter(s => s.st > 0).length;
    const plan = window.Planner.plan({ modules: B.modules, order: B.order, track: p.track, exam: new Date(p.exam).getTime(),
      minutes: p.minutes, prog, known: p.known, activeCards: active, now });
    const due = dueCards(F, now);
    const qs = store.get('qsrs', {});
    const qDue = Object.entries(qs).filter(([, s]) => F.isDue(s, now)).map(([id]) => id);
    const nextItems = window.Planner.next(plan, prog, 6);
    const doneMods = Object.values(prog).filter(x => x.done).length;
    const lastPick = store.get('todayMin', Math.min(60, p.minutes));
    const unread = U.filter(u => !store.get('upd', {})[u.id]).slice(0, 3);

    root.innerHTML = `
      <div class="kicker label">${esc(p.track)} · exam ${fmtDate(p.exam)} · <strong>${plan.daysLeft}</strong> days · ${plan.phase} phase · <a href="plan.html">edit</a></div>
      <h1 style="margin-top:.3em">How much time do you have right now?</h1>
      <div class="chips big" id="tmin">${[5, 15, 30, 60, 90].map(n => `<button data-min="${n}" class="${n === lastPick ? 'on' : ''}">${n} min</button>`).join('')}</div>
      <ol class="steps" id="steps"></ol>
      <h2 class="section-label">Progress</h2>
      <div class="stats">
        <div><div class="stat">${doneMods}<span class="muted">/${B.modules.length}</span></div><div class="label">chapters done</div></div>
        <div><div class="stat">${active}</div><div class="label">cards learning</div></div>
        <div><div class="stat" style="color:var(--warn)">${due.length}</div><div class="label">cards due now</div></div>
        <div><div class="stat">${streak()}</div><div class="label">day streak</div></div>
      </div>
      <div class="progress" style="margin:0 0 6px"><i style="width:${(doneMods / B.modules.length * 100).toFixed(1)}%"></i></div>
      <p class="tiny muted">${plan.mode === 'complete'
        ? `On this pace (${plan.pace} min of new chapters a day) you finish the first pass of both books by ${fmtDate(plan.finish)}, then consolidate.`
        : `Time is short, so the plan is in triage: ${plan.items.filter(i => i.kind === 'learn' || i.kind === 'quick').length} chapters in full (highest expected marks per minute first), ${plan.skims} as quick skims, ${plan.later} left for after the exam. <a href="plan.html">See why</a>.`}</p>
      <h2 class="section-label">Next in your plan</h2>
      <ol class="rows">${nextItems.map(i => { const m = modById(i.id); return `
        <li><a class="row" href="learn.html#${m.id}">${window.pix(m.book === 'O' ? 'uterus' : 'heart')}
          <span class="meta">${bookShort(m)}</span><span class="title">${esc(m.title)}<small>${kindLabel(i.kind)} · ${i.t} min${m.note ? '' : ' · notes coming: read the book with the checklist'}</small></span>
          <span class="end">${prog[m.id]?.read ? 'reading' : ''}</span></a></li>`; }).join('')}</ol>
      ${forecast(F, now)}
      ${unread.length ? `<h2 class="section-label">New in guidelines</h2><ol class="rows">${unread.map(u => `<li><a class="row" href="updates.html#${u.id}">${window.pix('book')}<span class="meta">${esc(u.date)}</span><span class="title">${esc(u.title)}<small>${esc(u.org)}</small></span><span class="end">${u.cards.length} cards</span></a></li>`).join('')}</ol>` : ''}
      ${backupNudge(active)}`;
    const draw = min => { store.set('todayMin', min); $('#steps').innerHTML = steps(min, { due, qDue, nextItems, prog, plan, p }); };
    $('#tmin').addEventListener('click', e => { const b = e.target.closest('[data-min]'); if (!b) return; [...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); draw(+b.dataset.min); });
    draw(lastPick);
    side.innerHTML = `<div class="label" style="margin-top:1.6rem">Shortcuts</div><ul class="foot-links">
      <li><a href="cards.html">Review flashcards (${due.length} due)</a></li><li><a href="predict.html">What is likely to be asked</a></li>
      <li><a href="practice.html#mock">Timed mock paper</a></li><li><button class="linkish" data-feedback="Today page">Report / suggest</button></li></ul>`;
  }
  const kindLabel = k => ({ learn: 'Learn', quick: 'Quick pass (you know this area)', skim: 'Skim: summary + high-yield cards', later: 'After the exam' }[k] || k);

  /* Build the time-boxed session. Reviews first (they decay), then new learning, then writing practice. */
  function steps(M, { due, qDue, nextItems, prog }) {
    const out = []; let rem = M;
    const secPerCard = 9;
    if (due.length) {
      const need = Math.ceil(due.length * secPerCard / 60);
      const cap = M <= 5 ? M : M <= 15 ? Math.round(M * 0.7) : Math.round(M * 0.45);
      const t = Math.max(1, Math.min(need, cap)), n = Math.min(due.length, Math.round(t * 60 / secPerCard));
      out.push(step('cards', `Review ${n} due flashcard${n > 1 ? 's' : ''}`, n < due.length ? `the ${n} that matter most first; ${due.length - n} can wait for your next gap` : 'all due cards', t, `cards.html#due&n=${n}`));
      rem -= t;
    }
    const nx = nextItems[0] && modById(nextItems[0].id);
    if (nx && rem >= 12) {
      const left = nextItems[0].t, t = Math.min(rem - (M >= 45 ? 10 : 0), left);
      out.push(step('book', `${t < left ? 'Start' : 'Learn'}: ${bookShort(nx)} ${nx.title}`, nx.note ? (t < left ? `about ${t} of ${left} min; your place is saved` : 'pretest → notes → add cards') : 'concept checklist + book pages', t, `learn.html#${nx.id}`));
      rem -= t;
    }
    if (rem >= 5) {
      const q = pickQuestion(qDue, prog);
      if (q) {
        const full = rem >= 20;
        out.push(step('pen', full ? 'Write one answer under time' : 'Outline drill (5 min)', `${q.topic}${qDue.includes(q.id) ? ' · due for revision' : ''}`, full ? 20 : 5, `practice.html#${full ? 'q' : 'drill'}=${q.id}`));
        rem -= full ? 20 : 5;
      }
    }
    if (rem >= 5 && !due.length) out.push(step('star', 'High-yield cram', 'cards from the topics most likely to be asked', Math.min(rem, 15), 'cards.html#hy'));
    if (!out.length) out.push(step('check', 'Nothing due', 'You are up to date. Learn a new chapter or do a quick outline drill.', 0, 'learn.html'));
    return out.join('');
  }
  function step(icon, title, sub, t, href) {
    return `<li><a class="row" href="${href}">${window.pix(icon)}<span class="meta">${t ? t + ' min' : ''}</span>
      <span class="title">${esc(title)}<small>${esc(sub)}</small></span><span class="end">Start →</span></a></li>`;
  }
  function pickQuestion(qDue, prog) {
    if (qDue.length) return Q.find(q => q.id === qDue[0]);
    const qs = store.get('qsrs', {});
    const p = profile();
    const doneTopics = new Set(B.modules.filter(m => prog[m.id]?.done).flatMap(m => m.topics));
    const tier = id => { const t = T.find(x => x.id === id); return t?.pred?.[p.track]?.p || 0; };
    const fresh = Q.filter(q => !qs[q.id] && q.exam.includes(p.track));
    const known = fresh.filter(q => q.topics.some(t => doneTopics.has(t)));
    const pool = known.length ? known : fresh;
    return pool.sort((a, b) => tier(b.topics[0]) - tier(a.topics[0]))[0];
  }
  function forecast(F, now) {
    const srs = store.get('srs', {});
    const days = Array.from({ length: 7 }, (_, i) => F.day(now) + i);
    const counts = days.map(d => Object.values(srs).filter(s => s.st === 2 ? s.due === d || (d === days[0] && s.due < d) : (s.st === 1 || s.st === 3) && d === days[0]).length);
    if (!counts.some(Boolean)) return '';
    const mx = Math.max(...counts);
    const name = i => i === 0 ? 'Today' : new Date(now + i * DAY).toLocaleDateString(undefined, { weekday: 'short' });
    return `<h2 class="section-label">Flashcards due in the next 7 days</h2><div class="bars">${counts.map((c, i) => `
      <div class="bar-row"><span>${name(i)}</span><span class="b acc" style="width:${(c / mx * 100).toFixed(1)}%"></span><span class="n">${c}</span></div>`).join('')}</div>`;
  }
  function backupNudge(active) {
    const last = store.get('lastBackup', 0);
    if (active < 50 || Date.now() - last < 14 * DAY) return '';
    return `<p class="note">You have ${active} cards in progress and ${last ? 'no backup for ' + Math.round((Date.now() - last) / DAY) + ' days' : 'no backup yet'}. Browsers can clear site data. <button class="linkish" onclick="OBG.exportAll()"><strong>Download a backup</strong></button> (one small file).</p>`;
  }
})();

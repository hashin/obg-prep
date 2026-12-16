/* Plan: settings, time budget, phase timeline, week-by-week schedule, backup/restore. */
(() => {
  'use strict';
  const { $, store, getJSON, esc, profile, setProfile, mods, markModule, exportAll, importAll, toast } = window.OBG;
  const root = $('#plan');
  const DAY = 864e5;
  let B, T;
  Promise.all([getJSON('data/books.json'), getJSON('data/topics.json')]).then(([b, t]) => { B = b; T = t; draw(); })
    .catch(() => { root.innerHTML = '<p class="note warn">Could not load the plan data. Check your connection and reload.</p>'; });

  const fmt = t => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const label = m => `${m.book === 'O' ? 'Obs' : 'Gyn'} ${m.n}`;
  const KIND = { learn: 'Learn', quick: 'Quick pass', skim: 'Skim', later: 'After exam' };

  function draw() {
    const p = profile();
    if (!p) { root.innerHTML = `<p>No plan yet.</p><div class="btns"><a class="btn" href="index.html">Set up in one minute</a></div>${dataBlock()}`; wireData(); return; }
    const prog = mods(), now = Date.now();
    const active = Object.values(store.get('srs', {})).filter(s => s.st > 0).length;
    const pl = window.Planner.plan({ modules: B.modules, order: B.order, track: p.track, exam: new Date(p.exam).getTime(), minutes: p.minutes, prog, known: p.known, activeCards: active, now });
    const examT = new Date(p.exam).getTime(), sprintStart = examT - pl.sprint * DAY;
    const firstPassEnd = Math.min(pl.finish, sprintStart);
    const byWeek = {};
    for (const it of pl.items) {
      if (it.day == null) continue;
      const wk = Math.floor(it.day / 7);
      (byWeek[wk] = byWeek[wk] || []).push(it);
    }
    const later = pl.items.filter(i => i.kind === 'later');
    const split = [['Reviews', pl.reviewMin, 'var(--warn)'], ['New chapters', pl.pace, 'var(--accent)'], ['Answer writing', pl.practiceMin, 'var(--ink)']];
    const spare = Math.max(0, pl.daily - pl.reviewMin - pl.pace - pl.practiceMin);
    const opt = (v, l, c) => `<option value="${v}"${String(c) === String(v) ? ' selected' : ''}>${l}</option>`;
    root.innerHTML = `
      <div class="stats">
        <div><div class="stat">${pl.daysLeft}</div><div class="label">days to exam</div></div>
        <div><div class="stat">${pl.phase}</div><div class="label">phase</div></div>
        <div><div class="stat">${pl.done}<span class="muted">/${pl.total}</span></div><div class="label">chapters done</div></div>
        <div><div class="stat">${pl.mode === 'complete' ? 'Full' : 'Triage'}</div><div class="label">plan mode</div></div></div>
      <h2 class="section-label">Your ${pl.daily} minutes a day</h2>
      <div class="splitbar">${split.map(([l, v, c]) => v ? `<span style="flex:${v};background:${c}" title="${l}: ${v} min"></span>` : '').join('')}${spare ? `<span style="flex:${spare};background:var(--line-soft)" title="Spare: ${spare} min"></span>` : ''}</div>
      <p class="small">${split.map(([l, v]) => `<strong>${v} min</strong> ${l.toLowerCase()}`).join(' · ')}${spare ? ` · ${spare} min spare (use for mocks or a second chapter)` : ''}</p>
      <p class="small muted">${pl.mode === 'complete'
        ? `All ${pl.items.length} remaining chapters fit. At ${pl.pace} min a day of new learning the first pass of both books ends around <strong>${fmt(pl.finish)}</strong>; after that the time goes to consolidation (questions, weak cards, second reading of tier A chapters). The final ${pl.sprint} days before the exam are a revision sprint.`
        : `The remaining chapters need about ${Math.round(pl.needed / 60)} h of learning but you have about ${Math.round(pl.capacity / 60)} h before the revision sprint. So the plan puts the chapters with the most expected exam questions per minute first, skims ${pl.skims} more and leaves ${pl.later} for after the exam. Adding even 15 minutes a day changes this; try it below.`}</p>
      <div class="timeline"><div><span class="label">Now</span><strong>Foundation</strong><small>until ${fmt(firstPassEnd)}</small></div>
        <div><span class="label">${fmt(firstPassEnd)}</span><strong>Consolidation</strong><small>questions, mocks, weak areas</small></div>
        <div><span class="label">${fmt(sprintStart)}</span><strong>Sprint · ${pl.sprint} days</strong><small>high-yield cram, timed papers</small></div>
        <div><span class="label">${fmt(examT)}</span><strong>Exam</strong><small>${esc(p.track)}</small></div></div>

      <h2 class="section-label" id="settings">Settings</h2>
      <form id="set" class="setform">
        <label>Exam <select name="track">${opt('DNB', 'DNB OBG', p.track)}${opt('DGO', 'DGO', p.track)}</select></label>
        <label>Theory exam date <input type="date" name="exam" value="${esc(p.exam)}"></label>
        <label>Minutes a day <input type="number" name="minutes" min="10" max="600" step="5" value="${p.minutes}"></label>
        <label>Flashcard target <select name="retention">${opt(0.85, '85% · fewest reviews', p.retention)}${opt(0.9, '90% · recommended', p.retention)}${opt(0.93, '93% · final months', p.retention)}</select></label>
        <div class="btns"><button class="btn sm" type="submit">Save and recompute</button></div>
      </form>
      <p class="tiny muted">Higher targets cost many more reviews for a small gain (going from 90% to 95% roughly doubles review load). Consider 93% only in the last 2–3 months.</p>

      <h2 class="section-label">Week by week</h2>
      ${Object.entries(byWeek).map(([w, its]) => `<details${+w === 0 ? ' open' : ''}><summary><span class="n">W${+w + 1}</span>
        <span class="t">${fmt(now + w * 7 * DAY)} – ${fmt(now + (w * 7 + 6) * DAY)}<small>${its.length} chapter${its.length > 1 ? 's' : ''} · ${its.reduce((a, i) => a + i.t, 0)} min</small></span><span class="end"></span></summary>
        <div class="body"><ul class="checklist">${its.map(i => { const m = B.modules.find(x => x.id === i.id); return `<li><input type="checkbox" data-done="${m.id}"${prog[m.id]?.done ? ' checked' : ''} aria-label="Done">
          <div><a href="learn.html#${m.id}"><strong>${label(m)} · ${esc(m.title)}</strong></a><br><span class="small muted">${KIND[i.kind]} · ${i.t} min${m.note ? '' : ' · book + checklist'}</span></div></li>`; }).join('')}</ul></div></details>`).join('') || '<p>Everything is done. Use the time for questions and timed papers.</p>'}
      ${later.length ? `<details><summary><span class="n">—</span><span class="t">Not in the plan before the exam<small>${later.length} chapters with the fewest expected questions per minute</small></span><span class="end"></span></summary>
        <div class="body"><p class="small">${later.map(i => { const m = B.modules.find(x => x.id === i.id); return `<a href="learn.html#${m.id}">${label(m)} ${esc(m.title)}</a>`; }).join(' · ')}</p></div></details>` : ''}
      ${dataBlock()}`;
    $('#set').addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(e.target);
      const exam = f.get('exam');
      if (!exam || new Date(exam) < Date.now()) { toast('Choose an exam date in the future.'); return; }
      setProfile({ track: f.get('track'), exam, minutes: Math.max(10, +f.get('minutes') || 60), retention: +f.get('retention') });
      toast('Saved. Plan recomputed.'); draw();
    });
    root.querySelectorAll('[data-done]').forEach(c => c.addEventListener('change', e => { markModule(e.target.dataset.done, 'done', e.target.checked ? Date.now() : null); draw(); }));
    wireData();
  }

  function dataBlock() {
    const last = store.get('lastBackup', 0);
    return `<h2 class="section-label" id="data">Your data</h2>
      <p class="small">Progress lives only in this browser${last ? ` · last backup ${fmt(last)}` : ' · never backed up'}. Download a backup now and then, and to move to a new phone or laptop.</p>
      <div class="btns"><button class="btn sm" id="exp">Download backup</button>
        <label class="btn ghost sm">Restore (merge)<input type="file" accept=".json,application/json" id="impM" hidden></label>
        <label class="btn ghost sm">Restore (replace)<input type="file" accept=".json,application/json" id="impR" hidden></label>
        <button class="btn ghost sm" id="reset">Start over</button></div>`;
  }
  function wireData() {
    $('#exp')?.addEventListener('click', exportAll);
    $('#impM')?.addEventListener('change', e => e.target.files[0] && importAll(e.target.files[0], 'merge'));
    $('#impR')?.addEventListener('change', e => e.target.files[0] && confirm('Replace everything on this device with the backup?') && importAll(e.target.files[0], 'replace'));
    $('#reset')?.addEventListener('click', () => {
      if (!confirm('Delete your plan, flashcard history and answers on this device? Download a backup first if unsure.')) return;
      Object.keys(localStorage).filter(k => k.startsWith('obg:')).forEach(k => localStorage.removeItem(k));
      location.href = 'index.html';
    });
  }
})();

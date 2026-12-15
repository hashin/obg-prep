/* Study plan: week-by-week checklist with calendar dates, linked chapters and questions; progress saved locally. */
(() => {
  'use strict';
  const { $, store, getJSON, esc } = window.OBG;
  const root = $('#plan');
  Promise.all([getJSON('data/plan.json'), getJSON('data/chapters.json'), getJSON('data/questions.json')]).then(([P, C, Q]) => {
    const ch = {}; C.forEach(c => ch[c.n] = c);
    const qById = {}; Q.forEach(q => qById[q.id] = q);
    const done = store.get('plan', {});
    const DAY = 864e5;
    const rated = id => !!store.get('rate:' + id, null);

    function weekQs(w) {
      const ids = new Set(); (w.chapters || []).forEach(n => (ch[n]?.qids || []).forEach(id => ids.add(id)));
      return [...ids].map(id => qById[id]).filter(Boolean).sort((a, b) => (a.src === 'theme') - (b.src === 'theme'));
    }
    function startDate() {
      const exam = store.get('examDate', '');
      if (!exam) return null;
      return new Date(new Date(exam).getTime() - 19 * 7 * DAY); // week 0 begins 19 weeks before the exam
    }
    function render() {
      const st = startDate();
      const exam = store.get('examDate', '');
      let total = 0, ticked = 0;
      const weeks = P.weeks.map(w => {
        const items = w.tasks.map((t, i) => ({ k: w.w + ':' + i, t }));
        (w.chapters || []).forEach(n => items.push({ k: w.w + ':ch' + n, t: `Read Williams Ch ${n}: <a href="chapters.html#ch${n}">${esc(ch[n].title)}</a> <span class="muted small">(pp. ${ch[n].p1}–${ch[n].p2})</span> and review its <a href="glossary.html?ch=${n}">glossary terms</a>` }));
        if (w.gyn) items.push({ k: w.w + ':gyn', t: w.gyn });
        items.forEach(x => { total++; if (done[x.k]) ticked++; });
        const qs = weekQs(w), qDone = qs.filter(q => rated(q.id)).length;
        const wd = items.filter(x => done[x.k]).length;
        const date = st ? new Date(st.getTime() + w.w * 7 * DAY) : null;
        return `<details id="w${w.w}"${location.hash === '#w' + w.w ? ' open' : ''}>
          <summary><span class="n">W${String(w.w).padStart(2, '0')}</span>
          <span class="t">${esc(w.title)}<small>${date ? date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + ' · ' : ''}${esc(w.goal)}</small></span>
          <span class="end">${wd}/${items.length}${qs.length ? ` · ${qDone}/${qs.length} Q` : ''}</span></summary>
          <div class="body">
            <ul class="checklist">${items.map(x => `<li class="${done[x.k] ? 'done' : ''}"><input type="checkbox" data-k="${x.k}" ${done[x.k] ? 'checked' : ''} aria-label="mark done"><div>${x.t}</div></li>`).join('')}</ul>
            ${qs.length ? `<h3 class="label" style="margin-top:22px">Write these answers this week (${qs.length})</h3>
              <ol class="rows">${qs.map(q => `<li class="row link">${window.pix(rated(q.id) ? 'check' : 'list')}<span class="meta">${q.sess[0] ? esc(q.sess[0]) : 'High-yield'}</span>
                <span class="title"><a href="practice.html#q=${q.id}" data-week="${w.w}">${q.q}</a></span><span class="end">${esc(q.marks)} m</span></li>`).join('')}</ol>` : ''}
          </div></details>`;
      }).join('');
      const pct = total ? Math.round(ticked / total * 100) : 0;
      let nowW = '';
      if (st) { const w = Math.floor((Date.now() - st.getTime()) / (7 * DAY)); nowW = w < 0 ? `Plan starts ${st.toLocaleDateString()}` : w > 18 ? 'Exam week: good luck!' : `You should be in <a href="#w${w}">week ${w}</a> today`; }
      root.innerHTML = `
        <div class="stats"><div><div class="stat">${pct}%</div><div class="label">plan completed</div></div>
          <div><div class="stat">${ticked}/${total}</div><div class="label">tasks done</div></div>
          <div><div class="label" style="margin-bottom:6px">Exam date</div><input type="text" id="examDate" placeholder="YYYY-MM-DD" value="${esc(exam)}" style="font-family:var(--mono);width:140px" inputmode="numeric" aria-label="Exam date">
          <div class="small muted" style="margin-top:4px">${nowW}</div></div></div>
        <div class="progress" style="margin-bottom:20px"><i style="width:${pct}%"></i></div>
        ${weeks}`;
      $('#examDate').addEventListener('change', e => {
        const v = e.target.value.trim();
        if (!v || !isNaN(new Date(v))) { store.set('examDate', v); render(); } else e.target.value = exam;
      });
    }
    root.addEventListener('change', e => {
      const k = e.target.dataset.k; if (!k) return;
      const d = store.get('plan', {}); if (e.target.checked) d[k] = 1; else delete d[k];
      store.set('plan', d); Object.assign(done, d); if (!e.target.checked) delete done[k];
      const openIds = [...root.querySelectorAll('details[open]')].map(x => x.id);
      render(); openIds.forEach(id => { const el = document.getElementById(id); if (el) el.open = true; });
    });
    root.addEventListener('click', e => {
      const a = e.target.closest('[data-week]'); if (!a) return;
      const w = P.weeks.find(x => x.w === +a.dataset.week);
      store.set('sess', { ids: weekQs(w).map(q => q.id), label: 'Week ' + w.w });
    });
    render();
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  }).catch(() => root.innerHTML = '<p class="note warn">Could not load the plan.</p>');
})();

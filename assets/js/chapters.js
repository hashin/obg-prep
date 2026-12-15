/* Chapter map: each Williams 26e chapter with its section outline, linked questions and glossary terms. */
(() => {
  'use strict';
  const { $, store, getJSON, esc } = window.OBG;
  const root = $('#chapters');
  Promise.all([getJSON('data/chapters.json'), getJSON('data/questions.json'), getJSON('data/glossary.json')]).then(([C, Q, G]) => {
    const qById = {}; Q.forEach(q => qById[q.id] = q);
    const gById = {}; G.forEach(g => gById[g.id] = g);
    const read = store.get('read', {});
    let sec = '', html = '';
    for (const c of C) {
      if (c.section !== sec) { sec = c.section; html += `<h2 class="section-label">${esc(sec)}</h2>`; }
      const qs = c.qids.map(id => qById[id]).filter(Boolean);
      const nb = qs.filter(q => q.src !== 'theme').length;
      html += `<details id="ch${c.n}"><summary><span class="n">${String(c.n).padStart(2, '0')}</span><span class="t">${esc(c.title)}<small>pp. ${c.p1}–${c.p2} · ${c.concepts.length} sections · ${c.terms.length} terms${read[c.n] ? ' · ✓ read' : ''}</small></span>
        <span class="end">${qs.length} Q${nb ? ` · ${nb} exam` : ''}</span></summary><div class="body">
        <div class="btns"><label class="btn ghost sm"><input type="checkbox" data-read="${c.n}" ${read[c.n] ? 'checked' : ''}> Mark as read</label>
        ${qs.length ? `<a class="btn sm" href="practice.html#q=${qs[0].id}" data-sess="${c.n}">Practise ${qs.length} question${qs.length > 1 ? 's' : ''}</a>` : ''}
        <a class="btn ghost sm" href="glossary.html?ch=${c.n}">Glossary for this chapter (${c.terms.length})</a></div>
        ${qs.length ? `<h3 class="label">Exam questions mapped here</h3><ul>${qs.map(q => `<li><a href="practice.html#q=${q.id}">${q.q}</a> <span class="small muted">${q.sess.join('; ') || 'high-yield practice'}</span></li>`).join('')}</ul>` : ''}
        ${c.terms.length ? `<h3 class="label">Key terms</h3><p class="small">${c.terms.map(id => `<a class="gl" href="glossary.html#${id}">${esc(gById[id].t)}</a>`).join(' · ')}</p>` : ''}
        <h3 class="label">Section outline · printed page numbers</h3>
        <ul class="concepts">${c.concepts.map(([t, pg, l]) => `<li class="l${l}">${esc(t)} <span class="pg">p. ${pg}</span></li>`).join('')}</ul>
        </div></details>`;
    }
    root.innerHTML = html;
    root.addEventListener('change', e => {
      const n = e.target.dataset.read; if (!n) return;
      const r = store.get('read', {}); r[n] = e.target.checked; store.set('read', r);
    });
    root.addEventListener('click', e => {
      const a = e.target.closest('[data-sess]'); if (!a) return;
      const c = C.find(x => x.n === +a.dataset.sess);
      store.set('sess', { ids: c.qids, label: 'Ch ' + c.n + ' questions' });
    });
    const open = () => { const el = location.hash && document.getElementById(location.hash.slice(1)); if (el && el.tagName === 'DETAILS') { el.open = true; el.scrollIntoView(); } };
    addEventListener('hashchange', open); open();
  }).catch(() => root.innerHTML = '<p class="note warn">Could not load chapters.</p>');
})();

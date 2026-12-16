/* Glossary: A–Z list, instant filter, chapter filter (both books), deep links (#term-id). */
(() => {
  'use strict';
  const { $, getJSON, esc, norm } = window.OBG;
  const root = $('#glossary');
  Promise.all([getJSON('data/glossary.json'), getJSON('data/books.json')]).then(([G, B]) => {
    const C = B.modules.filter(m => G.some(g => g.m.includes(m.id)));
    const title = {}; B.modules.forEach(m => title[m.id] = m.title);
    const lab = id => (id[0] === 'O' ? 'Obs ' : 'Gyn ') + id.slice(1);
    G.forEach(g => g._s = norm(g.t + ' ' + g.d.replace(/<[^>]+>/g, ' ')));
    const params = new URLSearchParams(location.search);
    root.innerHTML = `
      <div class="toolbar"><input type="search" id="gq" placeholder="Filter ${G.length} terms…" aria-label="Filter glossary" value="${esc(params.get('q') || '')}">
      <select id="gc" aria-label="Chapter"><option value="">All chapters</option>${C.map(c => `<option value="${c.id}">${lab(c.id)}. ${esc(c.title)}</option>`).join('')}</select>
      <label class="small"><input type="checkbox" id="gd"> search definitions too</label></div>
      <nav class="az" id="az" aria-label="Jump to letter"></nav><p class="small muted" id="gn"></p><dl class="gl-list" id="gl"></dl>`;
    const gq = $('#gq'), gc = $('#gc'), gd = $('#gd');
    if (params.get('ch')) gc.value = /^\d+$/.test(params.get('ch')) ? 'O' + params.get('ch') : params.get('ch');
    const letter = t => { const c = norm(t).replace(/^[^a-z0-9]+/, '')[0] || '#'; return /[a-z]/.test(c) ? c.toUpperCase() : '#'; };
    function render() {
      const q = norm(gq.value.trim()), ch = gc.value, deep = gd.checked || q.length > 3;
      const rows = G.filter(g => (!ch || g.m.includes(ch)) &&
        (!q || q.split(/\s+/).every(w => deep ? g._s.includes(w) : norm(g.t).includes(w))));
      if (q) rows.sort((a, b) => (norm(b.t).startsWith(q) - norm(a.t).startsWith(q)) || (norm(b.t).includes(q) - norm(a.t).includes(q)));
      let html = '', L = '';
      const letters = new Set();
      for (const g of rows) {
        const l = letter(g.t);
        if (!q && l !== L) { L = l; letters.add(l); html += `<div class="gl-letter" id="L-${l}">${l}</div>`; }
        html += `<div class="gl-item" id="${g.id}"><dt>${esc(g.t)}</dt><dd>${g.d}</dd>
          <dd class="ref">${g.m.map(id => `<a href="learn.html#${id}" title="${esc(title[id] || '')}">${lab(id)}</a>`).join(', ')}
          · <a href="#" onclick="OBG.openSearch(${esc(JSON.stringify(g.t.split(/[(,—]/)[0].trim()))});return false">search everywhere</a></dd></div>`;
      }
      $('#gl').innerHTML = html || '<p class="muted">No terms match. Try the global search (press /), which also covers every section heading of the book.</p>';
      $('#gn').textContent = `${rows.length} term${rows.length === 1 ? '' : 's'}`;
      $('#az').innerHTML = q ? '' : [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(l => letters.has(l) ? `<a href="#L-${l}">${l}</a>` : `<a aria-disabled="true" style="opacity:.3">${l}</a>`).join('');
    }
    let t; gq.addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 80); });
    gc.addEventListener('change', render); gd.addEventListener('change', render);
    render();
    if (location.hash.length > 1) { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) el.scrollIntoView(); }
  }).catch(() => root.innerHTML = '<p class="note warn">Could not load the glossary.</p>');
})();

/* Shared: theme, global search, storage helpers, offline service worker. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const store = {
    get(k, d) { try { const v = localStorage.getItem('obg:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('obg:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const cache = {};
  const getJSON = u => cache[u] || (cache[u] = fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); }));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/β/g, 'beta').replace(/α/g, 'alpha').replace(/[–—]/g, '-');
  window.OBG = { $, store, getJSON, esc, norm };

  /* theme */
  $('#themeBtn')?.addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme ||
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = cur === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
  });
  /* mobile menu */
  const menuBtn = $('#menuBtn');
  const setMenu = open => { document.body.classList.toggle('menu-open', open); menuBtn?.setAttribute('aria-expanded', open); };
  menuBtn?.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  $('#nav')?.addEventListener('click', e => { if (e.target.closest('a,button')) setMenu(false); });
  /* header hairline once scrolled */
  const top = $('.top');
  const onScroll = () => top?.classList.toggle('scrolled', scrollY > 4);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  /* keyboard shortcuts: letters shown in [brackets] in the nav */
  const KEYS = {};
  document.querySelectorAll('[data-key]').forEach(a => KEYS[a.dataset.key.toLowerCase()] = a.getAttribute('href'));
  $('#kbdBtn')?.addEventListener('click', () => alert('Keyboard shortcuts\n\nS or /  search everything\nH  home · E  exam guide · P  study plan\nQ  practice · G  glossary · C  chapters\n\nIn search: ↑ ↓ to move, Enter to open, Esc to close.'));

  /* ------------------------------------------------ global search */
  const dlg = $('#searchDlg'), input = $('#searchInput'), list = $('#searchResults');
  let docs = null, kind = '', sel = 0, lastFocus = null;
  const KIND = { Q: 'Question', G: 'Glossary', C: 'Chapter', S: 'Book section' };
  const W = { Q: 1.15, G: 1.25, C: 1.1, S: 0.8 };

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
    return s * W[d.k] - d.t.length / 400;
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
    if (!q) { list.innerHTML = '<li class="empty">Type to search questions, model answers, the glossary and every Williams 26e section heading. Tip: press <kbd>S</kbd> on any page.</li>'; return; }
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
      `<li><a href="${d.u}"${i === 0 ? ' class="sel"' : ''}><span class="k">${KIND[d.k]}</span><span class="t">${hl(d.t, terms)}</span>` +
      `<span class="s">${hl(d.k === 'S' ? d.x : snippet(d, terms), terms)}</span></a></li>`).join('')
      : '<li class="empty">No matches. Try a shorter or different word (e.g. “abruption”, “MgSO4”, “PPH”).</li>';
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
    if (!typing && dlg.hidden && !e.metaKey && !e.ctrlKey && !e.altKey) {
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
  // warm the index in idle time so the first search is instant
  (window.requestIdleCallback ? requestIdleCallback(() => load().catch(() => {}), { timeout: 3000 }) : setTimeout(() => load().catch(() => {}), 1500));

  /* ------------------------------------------------ offline */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();

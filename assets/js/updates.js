/* Updates feed (content/updates/*.md → data/updates.json). Hash: #<update id>. */
(() => {
  'use strict';
  const { $, store, getJSON, esc, norm, toast } = window.OBG;
  const root = $('#updates'), side = $('#uside');
  let U, T;
  const F = Object.assign({ type: '', india: false, unread: false, text: '' }, store.get('uf', {}));
  const TYPES = { guideline: 'Guideline', trial: 'Trial', law: 'Law & policy', programme: 'Programme', drug: 'Drug / vaccine', staging: 'Staging', data: 'Data' };

  Promise.all([getJSON('data/updates.json'), getJSON('data/topics.json')]).then(([u, t]) => { U = u; T = t; route(); })
    .catch(() => { root.innerHTML = '<p class="note warn">Could not load updates. Check your connection and reload.</p>'; });
  addEventListener('hashchange', route);
  const read = () => store.get('upd', {});
  const topicTitle = id => T.find(t => t.id === id)?.title || id;

  function route() {
    const id = decodeURIComponent(location.hash.slice(1));
    const u = U.find(x => x.id === id);
    u ? one(u) : list();
  }
  function list() {
    const r = read(), t = norm(F.text.trim());
    const rows = U.filter(u => (!F.type || u.type === F.type) && (!F.india || u.india) && (!F.unread || !r[u.id]) &&
      (!t || norm(u.title + ' ' + u.org + ' ' + u.topics.join(' ')).includes(t)));
    const opt = (v, l) => `<option value="${v}"${F.type === v ? ' selected' : ''}>${l}</option>`;
    root.innerHTML = `
      <div class="toolbar"><input type="search" id="ut" placeholder="Search updates: PPH, HPV, MTP…" value="${esc(F.text)}" aria-label="Search updates">
        <select id="uty" aria-label="Type">${opt('', 'All types')}${Object.entries(TYPES).map(([k, v]) => opt(k, v)).join('')}</select>
        <label class="small"><input type="checkbox" id="ui"${F.india ? ' checked' : ''}> India only</label>
        <label class="small"><input type="checkbox" id="uu"${F.unread ? ' checked' : ''}> Unread</label></div>
      <p class="label">${rows.length} of ${U.length} · newest first · ${U.filter(u => !r[u.id]).length} unread</p>
      <ol class="rows">${rows.map(u => `<li><a class="row" href="#${u.id}">${window.pix(u.india ? 'flask' : 'spark')}
        <span class="meta">${r[u.id] ? '' : '<span class="status-dot due" title="unread"></span>'}${esc(u.date)}</span>
        <span class="title">${esc(u.title)}<small>${esc(u.org)} · ${esc(TYPES[u.type] || u.type)}${u.supersedes ? ' · replaces ' + esc(u.supersedes) : ''}</small></span>
        <span class="end">${u.cards.length ? u.cards.length + ' cards' : ''}</span></a></li>`).join('')}</ol>
      ${U.length ? '' : '<p class="muted">No updates yet.</p>'}`;
    const save = () => { store.set('uf', F); const foc = document.activeElement?.id, pos = $('#ut').selectionStart; list(); if (foc) { $('#' + foc)?.focus(); if (foc === 'ut') $('#ut').setSelectionRange(pos, pos); } };
    let tm; $('#ut').addEventListener('input', e => { F.text = e.target.value; clearTimeout(tm); tm = setTimeout(save, 120); });
    $('#uty').addEventListener('change', e => { F.type = e.target.value; save(); });
    $('#ui').addEventListener('change', e => { F.india = e.target.checked; save(); });
    $('#uu').addEventListener('change', e => { F.unread = e.target.checked; save(); });
    side.innerHTML = `<p class="tiny muted" style="margin-top:1.6rem">Something important missing or out of date? <button class="linkish" data-feedback="Updates feed"><strong>Tell us</strong></button>, with the source.</p>`;
    scrollTo(0, 0);
  }
  function one(u) {
    document.title = u.title + ' · obg.prep';
    const r = read(); r[u.id] = r[u.id] || Date.now(); store.set('upd', r);
    root.innerHTML = `
      <div class="tabs"><a href="#">← All updates</a><button class="end" data-feedback="Update ${esc(u.id)}">Report / suggest</button></div>
      <header class="mod-head"><div class="label">${esc(u.date)} · ${esc(u.org)} · ${esc(TYPES[u.type] || u.type)}${u.india ? ' · India' : ''}</div>
        <h1>${esc(u.title)}</h1>
        <div class="tags">${u.topics.map(t => `<a class="tag" href="predict.html#${t}">${esc(topicTitle(t))}</a>`).join('')}</div></header>
      <div class="notes">${u.intro || ''}${u.sections.map(s => `<section class="nsec"><h2>${esc(s.h)}</h2>${s.html}</section>`).join('')}</div>
      <p class="small">Source: <a href="${esc(u.src)}" rel="noopener">${esc(u.src.replace(/^https?:\/\//, '').slice(0, 80))}</a>${u.supersedes ? ` · replaces: ${esc(u.supersedes)}` : ''}</p>
      ${u.cards.length ? `<div class="btns"><a class="btn" href="cards.html#u=${encodeURIComponent(u.id)}">Learn its ${u.cards.length} card${u.cards.length > 1 ? 's' : ''}</a></div>` : ''}`;
    side.innerHTML = '';
    scrollTo(0, 0);
  }
})();

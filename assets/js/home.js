/* Home: live counts and "continue where you left off". */
(() => {
  const { $, store, getJSON, esc } = window.OBG;
  Promise.all([getJSON('data/questions.json'), getJSON('data/glossary.json')]).then(([Q, G]) => {
    $('#qCount').textContent = Q.length + ' Q';
    $('#gCount').textContent = G.length + ' terms';
    const rated = Q.filter(q => store.get('rate:' + q.id, null));
    const due = rated.filter(q => store.get('rate:' + q.id).due <= Date.now());
    const drafts = Q.filter(q => !store.get('rate:' + q.id, null) && store.get('ans:' + q.id, '').trim());
    const plan = store.get('plan', {});
    const rows = [];
    if (due.length) rows.push(`<a class="row" href="practice.html?status=due">${window.pix('clock')}<span class="meta">Revision</span><span class="title">${due.length} answer${due.length > 1 ? 's are' : ' is'} due for revision today</span><span class="end">→</span></a>`);
    if (drafts.length) rows.push(`<a class="row" href="practice.html#q=${drafts[0].id}">${window.pix('list')}<span class="meta">Draft</span><span class="title">Finish your draft: ${drafts[0].q}</span><span class="end">→</span></a>`);
    rows.push(`<a class="row" href="plan.html">${window.pix('calendar')}<span class="meta">Plan</span><span class="title">${Object.keys(plan).length ? Object.keys(plan).length + ' plan tasks ticked. Open the plan to continue.' : 'You have not started the plan yet. Begin with Week 0.'}</span><span class="end">→</span></a>`);
    rows.push(`<a class="row" href="practice.html">${window.pix('chart')}<span class="meta">Progress</span><span class="title">${rated.length} of ${Q.length} questions attempted and rated</span><span class="end">${Math.round(rated.length / Q.length * 100)}%</span></a>`);
    $('#resume').innerHTML = rows.join('');
  }).catch(() => {});
})();

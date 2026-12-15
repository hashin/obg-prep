/* Exam guide: theme chart computed from the question bank. */
(() => {
  const { $, getJSON, esc } = window.OBG;
  getJSON('data/questions.json').then(Q => {
    const ex = Q.filter(q => q.src !== 'theme');
    const by = {}; ex.forEach(q => by[q.area] = (by[q.area] || 0) + 1);
    const max = Math.max(...Object.values(by));
    $('#themeChart').innerHTML = `<p class="label">NBEMS-sourced questions in this bank, by area (n = ${ex.length})</p>` +
      Object.entries(by).sort((a, b) => b[1] - a[1]).map(([a, n]) =>
        `<div class="bar-row"><span>${esc(a)}</span><span class="b acc" style="width:${(n / max * 100).toFixed(0)}%"></span><span class="n">${n}</span></div>`).join('');
    const t = {}; ex.forEach(q => { (t[q.topic] = t[q.topic] || []).push(q); });
    $('#hotTopics').innerHTML = Object.entries(t).sort((a, b) => b[1].length - a[1].length).slice(0, 14).map(([k, qs]) =>
      `<li><a class="row" href="practice.html?topic=${encodeURIComponent(k)}">${window.pix('list')}<span class="meta">${qs.length} question${qs.length > 1 ? 's' : ''}</span>
       <span class="title">${esc(k)}<small>${[...new Set(qs.flatMap(q => q.sess))].slice(0, 4).map(esc).join(' · ')}</small></span><span class="end">→</span></a></li>`).join('');
  }).catch(() => {});
})();

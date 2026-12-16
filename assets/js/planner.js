/* Study planner: turns "what is left, how many days, how many minutes a day" into an ordered plan.
 * Pure functions, no DOM. Browser: window.Planner · Node: require('./planner.js') (tests/planner.test.js).
 * Design and reasons: docs/DECISIONS.md D-033, D-034; constants are explained in docs/DESIGN.md#planner.
 */
(function (root) {
  'use strict';
  const DAY = 864e5;
  const K = {
    reviewMinPerCard: 0.012, // review minutes per active card per day (≈0.07 reviews/card/day × 10 s, FSRS at 90%)
    reviewCapShare: 0.5,     // reviews never take more than half the daily time in the forecast
    practiceShare: 0.15,     // daily share reserved for answer-writing practice (theory exam!)
    quickShare: 0.35,        // a chapter the student already studied: skim notes + add cards
    skimShare: 0.15,         // triage: 60-second summary + high-yield cards only
    sprintMin: 7, sprintMax: 28, sprintShare: 0.12, // final revision block before the exam
    buffer: 0.8,             // aim to finish the first pass with 20% of the learning days spare
    minPace: 25,             // minutes/day of new learning at least, when time allows
    obsWeight: 0.55          // obstetrics : gynaecology share of exam questions (both tracks)
  };

  const daysBetween = (a, b) => Math.ceil((b - a) / DAY);

  function itemMinutes(m, kind) {
    if (kind === 'quick') return Math.max(8, Math.round(m.min * K.quickShare));
    if (kind === 'skim') return Math.max(5, Math.round(m.min * K.skimShare));
    return m.min;
  }

  /* Interleave obstetrics and gynaecology lists so cumulative minutes follow the exam weighting. */
  function interleave(obs, gyn, weightO) {
    const out = []; let i = 0, j = 0, tO = 0, tG = 0;
    while (i < obs.length || j < gyn.length) {
      const takeO = j >= gyn.length || (i < obs.length && tO / weightO <= tG / (1 - weightO));
      if (takeO) { out.push(obs[i]); tO += obs[i].t; i++; } else { out.push(gyn[j]); tG += gyn[j].t; j++; }
    }
    return out;
  }

  /**
   * @param o.modules   array from data/books.json (id, book, min, cards, y{DNB,DGO}, rank)
   * @param o.order     {O:[ids], G:[ids]} curriculum order
   * @param o.track     'DNB' | 'DGO'
   * @param o.exam      exam date (ms)
   * @param o.minutes   minutes per day the student can give
   * @param o.prog      {moduleId: {done, read, cards, ...}}
   * @param o.known     [moduleIds] the student said they already studied
   * @param o.activeCards number of cards already in review
   * @param o.now       ms
   */
  function plan(o) {
    const now = o.now || Date.now();
    const daily = Math.max(10, o.minutes || 60);
    const daysLeft = Math.max(1, daysBetween(now, o.exam));
    const sprint = Math.min(K.sprintMax, Math.max(K.sprintMin, Math.round(daysLeft * K.sprintShare)), Math.max(0, daysLeft - 1));
    const learnDays = Math.max(1, daysLeft - sprint);
    const known = new Set(o.known || []);
    const prog = o.prog || {};
    const byId = {}; o.modules.forEach(m => byId[m.id] = m);
    const remaining = o.modules.filter(m => !(prog[m.id] && prog[m.id].done));
    const kindOf = m => known.has(m.id) ? 'quick' : 'learn';

    const newCards = remaining.reduce((a, m) => a + (m.cards || 0), 0);
    const avgActive = (o.activeCards || 0) + newCards / 2;
    const reviewMin = Math.min(Math.round(avgActive * K.reviewMinPerCard), Math.round(daily * K.reviewCapShare));
    const practiceMin = daily >= 30 ? Math.round(daily * K.practiceShare) : 0;
    const learnPerDay = Math.max(5, daily - reviewMin - practiceMin);
    const capacity = learnPerDay * learnDays;
    const needed = remaining.reduce((a, m) => a + itemMinutes(m, kindOf(m)), 0);

    let mode, items;
    const y = m => (m.y && m.y[o.track]) || 0;
    if (needed <= capacity) {
      mode = 'complete';
      const list = b => (o.order[b] || []).map(id => byId[id]).filter(m => m && remaining.includes(m))
        .map(m => ({ id: m.id, kind: kindOf(m), t: itemMinutes(m, kindOf(m)), book: m.book }));
      items = interleave(list('O'), list('G'), K.obsWeight);
    } else {
      // Triage: best expected exam questions per minute first (yield / time), then skim the rest if time allows.
      mode = 'triage';
      const ranked = remaining.map(m => ({ m, kind: kindOf(m), t: itemMinutes(m, kindOf(m)) }))
        .sort((a, b) => (y(b.m) / b.t) - (y(a.m) / a.t) || y(b.m) - y(a.m));
      items = []; let used = 0; const rest = [];
      for (const r of ranked) {
        if (used + r.t <= capacity * 0.85) { items.push({ id: r.m.id, kind: r.kind, t: r.t, book: r.m.book }); used += r.t; }
        else rest.push(r);
      }
      for (const r of rest) {
        const t = itemMinutes(r.m, 'skim');
        if (used + t <= capacity) { items.push({ id: r.m.id, kind: 'skim', t, book: r.m.book }); used += t; }
        else items.push({ id: r.m.id, kind: 'later', t: 0, book: r.m.book });
      }
    }

    // Pace: do not cram a 3-year course into 3 months unless the student wants to; finish with a buffer.
    const plannedMin = items.reduce((a, it) => a + it.t, 0);
    const pace = Math.min(learnPerDay, Math.max(Math.ceil(plannedMin / Math.max(1, learnDays * K.buffer)), K.minPace));
    // Day-by-day schedule (an item may span days).
    let dayIdx = 0, left = pace;
    for (const it of items) {
      if (it.kind === 'later') { it.day = null; continue; }
      let need = it.t; it.day = dayIdx;
      while (need > 0) {
        const take = Math.min(need, left); need -= take; left -= take;
        if (left <= 0 && need > 0) { dayIdx++; left = pace; }
      }
      it.end = dayIdx;
      if (left <= 0) { dayIdx++; left = pace; }
    }
    const firstPassDays = items.filter(i => i.day != null).reduce((a, i) => Math.max(a, i.end + 1), 0);
    const finish = now + firstPassDays * DAY;
    const doneCount = o.modules.length - remaining.length;
    let phase;
    if (daysLeft <= sprint) phase = 'Sprint';
    else if (items.every(i => i.kind !== 'learn' && i.kind !== 'quick')) phase = 'Consolidation';
    else phase = 'Foundation';
    return {
      daysLeft, sprint, learnDays, daily, reviewMin, practiceMin, learnPerDay, pace, capacity, needed, mode,
      items, finish, firstPassDays, phase, done: doneCount, total: o.modules.length,
      skims: items.filter(i => i.kind === 'skim').length, later: items.filter(i => i.kind === 'later').length
    };
  }

  /* The first plan item(s) that are not finished — what to learn next. */
  function next(p, prog, n = 1) {
    return p.items.filter(i => i.kind !== 'later' && !(prog[i.id] && prog[i.id].done)).slice(0, n);
  }

  /* Exam sessions: NBEMS theory exams run in June and December (dates vary; the student can edit). */
  function sessions(now, count = 7) {
    const d = new Date(now), out = [];
    let y = d.getFullYear(), m = d.getMonth() + 1;
    while (out.length < count) {
      for (const mm of [6, 12]) {
        if (y > d.getFullYear() || mm > m) {
          const t = new Date(y, mm - 1, 15);
          if (t - now > 20 * DAY && out.length < count) out.push(t);
        }
      }
      y++; m = 0;
    }
    return out;
  }

  const api = { plan, next, sessions, itemMinutes, interleave, K };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Planner = api;
})(typeof window !== 'undefined' ? window : globalThis);

/* FSRS-6 spaced-repetition scheduler (Free Spaced Repetition Scheduler, open-spaced-repetition project).
 * Pure functions, no DOM. Works in the browser (window.FSRS) and in Node (module.exports) for tests.
 *
 * Memory model (three numbers per card):
 *   D  difficulty      1..10   how hard the card is for this student
 *   S  stability       days    time for recall probability to fall from 100% to 90%
 *   R  retrievability  0..1    probability of recall now:  R(t,S) = (1 + F·t/S)^(-w20)
 * After each review the grade (1 Again, 2 Hard, 3 Good, 4 Easy) updates D and S; the next interval is
 * the time at which R falls to the student's target retention.
 * Formulas and default weights follow py-fsrs 6 / ts-fsrs (FSRS-6). See docs/SRS.md for the derivation,
 * references and the choices made for this site (learning steps, day boundary, fuzz, exam cap).
 */
(function (root) {
  'use strict';
  const W = [0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796,
    1.4835, 0.0614, 0.2629, 1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542];
  const S_MIN = 0.001, S_MAX = 36500;
  const NEW = 0, LEARNING = 1, REVIEW = 2, RELEARNING = 3;
  const AGAIN = 1, HARD = 2, GOOD = 3, EASY = 4;
  const MIN = 60e3, DAY_MS = 864e5;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function make(opts) {
    const w = (opts && opts.w) || W;
    const DECAY = -w[20];
    const FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
    const p = Object.assign({
      retention: 0.9,        // target probability of recall at the moment a card falls due
      maxIvl: S_MAX,         // days; the app caps this at the days left to the exam
      dayStartHour: 4,       // a "study day" runs 04:00–03:59 local time, so late-night sessions count as the same day
      steps: [1, 6],         // learning steps in minutes after Again / Hard on a new card
      relearnStep: 10,       // minutes before a lapsed card comes back in the same session
      fuzz: true
    }, opts || {});

    const R = (t, s) => Math.pow(1 + FACTOR * t / s, DECAY);
    const ivlFor = s => {
      const raw = s / FACTOR * (Math.pow(p.retention, 1 / DECAY) - 1);
      return clamp(Math.round(raw), 1, Math.max(1, Math.round(p.maxIvl)));
    };
    const S0 = g => clamp(w[g - 1], S_MIN, S_MAX);
    const D0 = g => clamp(w[4] - Math.exp(w[5] * (g - 1)) + 1, 1, 10);
    const nextD = (d, g) => {
      const delta = -w[6] * (g - 3);
      const damped = d + delta * (10 - d) / 9;
      return clamp(w[7] * D0(EASY) + (1 - w[7]) * damped, 1, 10);
    };
    const recallS = (d, s, r, g) => clamp(s * (1 + Math.exp(w[8]) * (11 - d) * Math.pow(s, -w[9]) *
      (Math.exp((1 - r) * w[10]) - 1) * (g === HARD ? w[15] : 1) * (g === EASY ? w[16] : 1)), S_MIN, S_MAX);
    const forgetS = (d, s, r) => clamp(Math.min(
      w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]),
      s / Math.exp(w[17] * w[18])), S_MIN, S_MAX);
    const shortS = (s, g) => {
      let inc = Math.exp(w[17] * (g - 3 + w[18])) * Math.pow(s, -w[19]);
      if (g >= GOOD) inc = Math.max(inc, 1);
      return clamp(s * inc, S_MIN, S_MAX);
    };

    /* Calendar day index with a 04:00 rollover in local time. */
    const day = ts => {
      const d = new Date(ts - p.dayStartHour * 3600e3);
      return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / DAY_MS);
    };
    const dayStart = di => { // timestamp of 04:00 local on day index di
      const d = new Date(di * DAY_MS);
      return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), p.dayStartHour).getTime();
    };

    /* Deterministic fuzz (so previews and the real schedule agree), spreads cards learnt together. */
    function fuzzed(ivl, seed) {
      if (!p.fuzz || ivl < 3) return ivl;
      let delta = 1;
      for (const [a, b, f] of [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]])
        delta += f * Math.max(Math.min(ivl, b) - a, 0);
      let h = 2166136261;
      for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
      const u = ((h >>> 0) % 10007) / 10007;
      const lo = Math.max(2, Math.round(ivl - delta)), hi = Math.min(Math.round(ivl + delta), Math.max(1, Math.round(p.maxIvl)));
      return clamp(Math.floor(u * (hi - lo + 1) + lo), 1, Math.max(1, Math.round(p.maxIvl)));
    }

    /* Card state: {st, s, d, due, last, reps, lapses}
     *   st   0 new · 1 learning · 2 review · 3 relearning
     *   due  timestamp (ms) for learning/relearning; day index for review
     *   last day index of the last review */
    const blank = () => ({ st: NEW, s: 0, d: 0, due: 0, last: null, reps: 0, lapses: 0 });

    function retrievability(c, now) {
      if (!c || c.st === NEW || c.last == null) return null;
      return R(Math.max(0, day(now) - c.last), c.s);
    }
    function isDue(c, now) {
      if (!c || c.st === NEW) return false;
      return c.st === REVIEW ? c.due <= day(now) : c.due <= now;
    }

    /* Apply grade g at time now. Returns {card, ivl (days, 0 = same session), due label}. */
    function review(card, g, now, seed) {
      const c = Object.assign(blank(), card || {});
      const today = day(now);
      const elapsed = c.last == null ? 0 : Math.max(0, today - c.last);
      const r = c.st === NEW ? 1 : R(elapsed, c.s);
      let ivl = 0;
      if (c.st === NEW) {
        c.s = S0(g); c.d = D0(g);
      } else if (elapsed === 0) {             // same-day repeat: short-term memory model
        c.s = shortS(c.s, g); c.d = nextD(c.d, g);
      } else if (g === AGAIN) {
        c.s = forgetS(c.d, c.s, r); c.d = nextD(c.d, g);
      } else {
        c.s = recallS(c.d, c.s, r, g); c.d = nextD(c.d, g);
      }
      const wasReview = c.st === REVIEW;
      if (g === AGAIN) {
        if (wasReview) c.lapses++;
        c.st = c.st === NEW || c.st === LEARNING ? LEARNING : RELEARNING;
        c.due = now + (c.st === LEARNING ? p.steps[0] : p.relearnStep) * MIN;
      } else if (g === HARD && (c.st === NEW || c.st === LEARNING || c.st === RELEARNING)) {
        c.st = c.st === RELEARNING ? RELEARNING : LEARNING;
        c.due = now + (p.steps[1] || p.steps[0] * 1.5) * MIN;
      } else {
        ivl = fuzzed(ivlFor(c.s), (seed || '') + ':' + c.reps);
        if (g === EASY && wasReview) { // keep the button order meaningful: Easy is always longer than Good
          const good = ivlFor(recallS(card.d, card.s, r, GOOD));
          ivl = Math.max(ivl, good + 1);
        }
        ivl = Math.min(ivl, Math.max(1, Math.round(p.maxIvl)));
        c.st = REVIEW; c.due = today + ivl;
      }
      c.last = today; c.reps++;
      return { card: c, ivl, r };
    }

    /* Preview all four outcomes (for button labels). */
    function preview(card, now, seed) {
      const out = {};
      for (const g of [AGAIN, HARD, GOOD, EASY]) out[g] = review(card, g, now, seed);
      return out;
    }

    return { review, preview, retrievability, isDue, day, dayStart, blank, ivlFor, R, S0, D0, params: p, w,
      NEW, LEARNING, REVIEW, RELEARNING, AGAIN, HARD, GOOD, EASY };
  }

  /* Human label for an interval. */
  function label(res, now) {
    if (res.ivl === 0) {
      const m = Math.round((res.card.due - now) / MIN);
      return m < 60 ? m + ' min' : Math.round(m / 60) + ' h';
    }
    const d = res.ivl;
    if (d < 30) return d + ' d';
    if (d < 365) return (d / 30).toFixed(d < 90 ? 1 : 0).replace(/\.0$/, '') + ' mo';
    return (d / 365).toFixed(1).replace(/\.0$/, '') + ' y';
  }

  const api = { make, label, DEFAULT_W: W };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FSRS = api;
})(typeof window !== 'undefined' ? window : globalThis);

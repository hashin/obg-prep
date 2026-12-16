// Run: node tests/fsrs.test.js   (no dependencies)
const assert = require('assert');
const FSRS = require('../assets/js/fsrs.js');
const f = FSRS.make({ fuzz: false });
const T0 = new Date(2026, 0, 5, 10).getTime(), DAY = 864e5;

// 1. Retrievability is 0.9 exactly when elapsed = stability (definition of stability).
for (const s of [1, 5, 40, 300]) assert(Math.abs(f.R(s, s) - 0.9) < 1e-9, 'R(S,S) must be 0.9');
// 2. At 90% target retention the interval equals the stability (rounded).
assert.strictEqual(f.ivlFor(10), 10);
// 3. Initial stabilities follow the grade order.
assert(f.S0(1) < f.S0(2) && f.S0(2) < f.S0(3) && f.S0(3) < f.S0(4));
// 4. A run of Good answers gives growing intervals.
let c = null, now = T0, ivls = [];
for (let i = 0; i < 6; i++) { const r = f.review(c, f.GOOD, now, 'x'); c = r.card; ivls.push(r.ivl); now += r.ivl * DAY; }
for (let i = 1; i < ivls.length; i++) assert(ivls[i] > ivls[i - 1], 'intervals grow: ' + ivls);
console.log('Good x6 intervals (days):', ivls.join(', '));
// 5. Button order on a review card: Again < Hard <= Good < Easy.
const pv = f.preview(c, now, 'x');
assert(pv[1].ivl === 0 && pv[2].ivl <= pv[3].ivl && pv[3].ivl < pv[4].ivl, 'button order');
// 6. A lapse lowers stability and moves the card to relearning, due in minutes.
const lap = f.review(c, f.AGAIN, now, 'x');
assert(lap.card.s < c.s && lap.card.st === f.RELEARNING && lap.card.lapses === 1 && lap.ivl === 0);
// 7. Lower retention target gives longer intervals.
const lo = FSRS.make({ fuzz: false, retention: 0.85 }), hi = FSRS.make({ fuzz: false, retention: 0.95 });
assert(lo.ivlFor(20) > f.ivlFor(20) && f.ivlFor(20) > hi.ivlFor(20));
console.log('S=20 d → interval at 85/90/95%:', lo.ivlFor(20), f.ivlFor(20), hi.ivlFor(20));
// 8. Exam cap: no interval beyond maxIvl.
const capped = FSRS.make({ fuzz: false, maxIvl: 12 });
let cc = null, t = T0; for (let i = 0; i < 6; i++) { const r = capped.review(cc, 4, t, 'y'); cc = r.card; assert(r.ivl <= 12); t += Math.max(1, r.ivl) * DAY; }
// 9. Day boundary at 04:00: 02:00 belongs to the previous study day.
const late = new Date(2026, 0, 6, 2).getTime(), eve = new Date(2026, 0, 5, 22).getTime();
assert.strictEqual(f.day(late), f.day(eve));
// 10. Fuzz is deterministic for the same seed.
const fz = FSRS.make({});
assert.strictEqual(fz.review(c, 3, now, 'seed').ivl, fz.review(c, 3, now, 'seed').ivl);
console.log('fsrs: all tests passed');

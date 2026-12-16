// node tests/planner.test.js — checks the study planner on synthetic and real module data.
const P = require('../assets/js/planner.js');
const fs = require('fs'), path = require('path');
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.error('FAIL', m); } };
const DAY = 864e5, now = Date.UTC(2026, 0, 10);

const books = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/books.json')));
const mods = books.modules;

// 1. Plenty of time: every module planned for full learning, curriculum order, obs/gyn interleaved.
let p = P.plan({ modules: mods, order: books.order, track: 'DNB', exam: now + 900 * DAY, minutes: 120, now });
ok(p.mode === 'complete', 'long horizon should be complete mode');
ok(p.items.length === mods.length, 'all modules planned');
ok(p.items.every(i => i.kind === 'learn'), 'all learn');
const firstTen = p.items.slice(0, 10).map(i => i.book);
ok(firstTen.includes('O') && firstTen.includes('G'), 'obs and gyn interleaved early: ' + firstTen.join(''));
ok(p.firstPassDays <= p.learnDays, 'first pass fits before sprint');
console.log('complete: pace', p.pace, 'min/day, first pass in', p.firstPassDays, 'days of', p.learnDays);

// 2. Late joiner: 60 days, 45 min/day -> triage, highest yield-per-minute first, some skims or later.
p = P.plan({ modules: mods, order: books.order, track: 'DNB', exam: now + 60 * DAY, minutes: 45, now });
ok(p.mode === 'triage', 'short horizon should triage');
const planned = p.items.filter(i => i.kind === 'learn');
const y = id => mods.find(m => m.id === id).y.DNB / P.itemMinutes(mods.find(m => m.id === id), 'learn');
ok(planned.length > 0 && y(planned[0].id) >= y(planned[planned.length - 1].id), 'yield per minute is descending');
ok(p.items.filter(i => i.kind !== 'later').reduce((a, i) => a + i.t, 0) <= p.capacity, 'planned time within capacity');
console.log('triage: learn', planned.length, 'skim', p.skims, 'later', p.later, 'capacity', p.capacity, 'needed', p.needed);

// 3. Done modules drop out; known modules become quick passes.
const prog = { [mods[0].id]: { done: now } };
p = P.plan({ modules: mods, order: books.order, track: 'DGO', exam: now + 400 * DAY, minutes: 90, prog, known: [mods[1].id], now });
ok(!p.items.some(i => i.id === mods[0].id), 'done module removed');
ok(p.items.find(i => i.id === mods[1].id).kind === 'quick', 'known module is quick');

// 4. Exam sessions are June/December and in the future.
const s = P.sessions(now, 5);
ok(s.length === 5 && s.every(d => [5, 11].includes(d.getMonth()) && d > now), 'sessions');

if (fails) { console.error(fails + ' planner test(s) failed'); process.exit(1); }
console.log('planner: all tests passed');

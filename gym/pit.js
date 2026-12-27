// LONEWOLF OS · THE FORGE OF THE UNDERWORLD (v6.5)
// The third realm inside OFF-GRID. Press ⚒ and you drop into the pit: this is where training lives.
// Sessions logged here clock in on the OFF-GRID gym automatically — never entered twice.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, X = () => O.X(), esc = s => LW.esc(String(s == null ? '' : s)), sfx = n => O.sfx(n);
const OG = () => LW.og;
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const today = () => LW.today(), uid = () => O.uid();
const live = K => Object.entries(X()[K] || {}).filter(([, v]) => v && !v.del).map(([id, v]) => Object.assign({ id }, v));
const rm = () => document.documentElement.classList.contains('rm');
const inForge = () => LW.wiz && LW.wiz.realm() === 'forge';
const clip = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;

// =====================================================================
// 1 · THE BLOOD BATH — the way in
// =====================================================================
function bloodbath(mid) {
  const c = document.createElement('canvas'); c.className = 'fgspell'; document.body.append(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d');
  const drops = Array.from({ length: 46 }, () => ({ x: Math.random() * W, w: 6 + Math.random() * 26, d: Math.random() * .45, len: 40 + Math.random() * 190 }));
  const t0 = performance.now(); let flipped = false;
  try { sfx('breach'); } catch (e) {}
  (function f(now) {
    const p = Math.min(1, (now - t0) / 1250); x.clearRect(0, 0, W, H);
    const rise = p < .55 ? (p / .55) : 1, fall = p < .55 ? 0 : (p - .55) / .45;
    // the flood climbs, then drains away
    const top = H - H * rise * 1.08 + H * fall * 1.12;
    const g = x.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, '#6b0a16'); g.addColorStop(.35, '#a3101f'); g.addColorStop(1, '#2a0407');
    x.fillStyle = g; x.fillRect(0, top, W, H - top + 2);
    // the surface, never flat
    x.beginPath(); x.moveTo(0, top);
    for (let i = 0; i <= W; i += 22) x.lineTo(i, top + Math.sin(i * .035 + p * 9) * 9 + Math.cos(i * .07 - p * 6) * 5);
    x.lineTo(W, H); x.lineTo(0, H); x.closePath(); x.fill();
    // runs sliding down the glass
    drops.forEach(d => {
      const dp = Math.max(0, Math.min(1, (p - d.d) / .5));
      if (dp <= 0) return;
      const y0 = top - 6, y1 = y0 + d.len * dp;
      const dg = x.createLinearGradient(0, y0, 0, y1);
      dg.addColorStop(0, 'rgba(163,16,31,0)'); dg.addColorStop(1, `rgba(140,10,22,${(1 - fall).toFixed(2)})`);
      x.fillStyle = dg; x.fillRect(d.x, y0, d.w, y1 - y0);
      x.beginPath(); x.arc(d.x + d.w / 2, y1, d.w * .5, 0, 7); x.fill();
    });
    x.fillStyle = `rgba(0,0,0,${(p < .5 ? p : 1 - p) * .5})`; x.fillRect(0, 0, W, H);
    if (p > .5 && !flipped) { flipped = true; mid(); }
    if (p < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}

// =====================================================================
// 2 · WHAT YOU LIFT — seeded once from your own plan, yours to edit after
// =====================================================================
const UNITS = { kg: 'kg', pins: 'pins', bw: 'bodyweight', rounds: 'intervals', time: 'minutes', dist: 'distance', log: 'type it in after', cardio: 'cardio' };
const TIMED = u => u === 'rounds' || u === 'time' || u === 'dist' || u === 'log';
const GLYPH = {
  press: '<svg viewBox="0 0 48 32"><path d="M4 22h40M8 22v6M40 22v6M10 14h28M10 10v8M38 10v8M16 18h16"/><circle cx="24" cy="9" r="3"/></svg>',
  incline: '<svg viewBox="0 0 48 32"><path d="M6 26h36M10 26 34 10M12 20v8M32 12v6M8 8h10M8 4v8M18 4v8"/><circle cx="26" cy="16" r="3"/></svg>',
  fly: '<svg viewBox="0 0 48 32"><circle cx="24" cy="10" r="4"/><path d="M24 14v10M24 16 10 8M24 16l14-8M6 6v6M42 6v6M18 28h12"/></svg>',
  lateral: '<svg viewBox="0 0 48 32"><circle cx="24" cy="8" r="4"/><path d="M24 12v12M24 15H8M24 15h16M4 12v6M44 12v6M18 28h12"/></svg>',
  front: '<svg viewBox="0 0 48 32"><circle cx="20" cy="8" r="4"/><path d="M20 12v12M20 15h16M38 12v6M14 28h12"/></svg>',
  rope: '<svg viewBox="0 0 48 32"><path d="M24 2v10M20 12h8l-2 6h-4zM22 18l-3 8M26 18l3 8"/><circle cx="24" cy="2" r="2"/></svg>',
  pulldown: '<svg viewBox="0 0 48 32"><path d="M8 4h32M14 4v4M34 4v4M24 8v6"/><circle cx="24" cy="17" r="4"/><path d="M24 21v7M18 30h12"/></svg>',
  row: '<svg viewBox="0 0 48 32"><path d="M6 24h36M10 12h24M10 8v8M34 8v8"/><circle cx="24" cy="16" r="4"/><path d="M24 20v4"/></svg>',
  hyper: '<svg viewBox="0 0 48 32"><path d="M10 26h12M16 26v-8M16 18 34 10"/><circle cx="38" cy="8" r="4"/><path d="M14 20l-6 6"/></svg>',
  shrug: '<svg viewBox="0 0 48 32"><circle cx="24" cy="8" r="4"/><path d="M14 14h20M14 14v10M34 14v10M10 24h8M30 24h8"/></svg>',
  rear: '<svg viewBox="0 0 48 32"><circle cx="24" cy="10" r="4"/><path d="M24 14v10M24 16l-14 6M24 16l14 6M6 20v6M42 20v6"/></svg>',
  legext: '<svg viewBox="0 0 48 32"><path d="M8 20h16v8H8zM24 20V8h-8M24 22l14-8M36 12v8"/><circle cx="18" cy="12" r="3"/></svg>',
  legcurl: '<svg viewBox="0 0 48 32"><path d="M8 12h18v8H8zM26 20l12 6M36 24v6M14 20v8"/><circle cx="12" cy="8" r="3"/></svg>',
  legpress: '<svg viewBox="0 0 48 32"><path d="M6 26h14v-8H6zM20 22 36 8M34 4h10v10h-10zM12 18v-4"/></svg>',
  calf: '<svg viewBox="0 0 48 32"><path d="M18 4v18M30 4v18M12 22h24M18 26h12M20 22v4M28 22v4"/></svg>',
  run: '<svg viewBox="0 0 48 32"><circle cx="30" cy="7" r="3"/><path d="M30 10l-6 6 6 6M24 16l-8-2M30 22l4 6M24 22l-6 6M6 30h36"/></svg>',
  crunch: '<svg viewBox="0 0 48 32"><path d="M6 26h36M14 26l8-8M22 18l8 2M30 20l6-6"/><circle cx="38" cy="12" r="3"/></svg>',
  squat: '<svg viewBox="0 0 48 32"><circle cx="24" cy="6" r="3"/><path d="M12 12h24M24 9v6M24 15l-5 7v6M24 15l5 7v6"/></svg>',
  row2: '<svg viewBox="0 0 48 32"><path d="M4 26h40M10 26v-4h12v4M22 22l8-6M30 16h8M34 12v8"/><circle cx="16" cy="16" r="3.5"/><path d="M16 19.5v2.5"/></svg>',
  bike: '<svg viewBox="0 0 48 32"><circle cx="11" cy="23" r="6"/><circle cx="37" cy="23" r="6"/><path d="M11 23l8-11h8M19 12l6 11M27 12h6M33 9v6"/></svg>',
  stair: '<svg viewBox="0 0 48 32"><path d="M4 28h8v-6h8v-6h8v-6h8v-6h8"/><circle cx="30" cy="8" r="3"/><path d="M30 11v6l-4 4"/></svg>',
  rope2: '<svg viewBox="0 0 48 32"><circle cx="24" cy="7" r="3"/><path d="M24 10v8M24 13h-5M24 13h5M24 18l-3 8M24 18l3 8"/><path d="M19 13c-10 2-10 16 5 16s15-14 5-16"/></svg>',
  battle: '<svg viewBox="0 0 48 32"><circle cx="8" cy="9" r="3"/><path d="M8 12v8M8 20l-3 8M8 20l3 8M8 15h5"/><path d="M13 15c5 0 5 8 10 8s5-8 10-8 5 8 10 8"/></svg>',
  knee: '<svg viewBox="0 0 48 32"><path d="M10 3h28M24 3v5"/><circle cx="24" cy="11" r="3"/><path d="M24 14v7M24 21l-6 3M24 21l6 3M18 24l-2 5M30 24l2 5"/></svg>',
  plank: '<svg viewBox="0 0 48 32"><path d="M4 26h40M10 26v-6M38 26v-8M10 20l28-2"/><circle cx="41" cy="16" r="3"/></svg>',
  twist: '<svg viewBox="0 0 48 32"><circle cx="20" cy="9" r="3"/><path d="M20 12v8M20 20l-6 6M20 20l6 6M20 15l10 3M30 18l4-3"/></svg>',
  legraise: '<svg viewBox="0 0 48 32"><path d="M4 24h28"/><circle cx="9" cy="20" r="3"/><path d="M12 22h12M24 22l8-10M32 12v-4"/></svg>',
  curl: '<svg viewBox="0 0 48 32"><circle cx="18" cy="7" r="3"/><path d="M18 10v8M18 13l8 2M26 15l2-6M22 18l-2 8M18 26h8"/><rect x="25" y="4" width="8" height="5" rx="2"/></svg>',
  hammer: '<svg viewBox="0 0 48 32"><circle cx="18" cy="7" r="3"/><path d="M18 10v8M18 13l7 3M25 16v-7M22 18l-2 8"/><rect x="22" y="5" width="6" height="4" rx="1"/><rect x="22" y="16" width="6" height="4" rx="1"/></svg>',
  cablecurl: '<svg viewBox="0 0 48 32"><path d="M8 4v18M8 22h8M16 22l8-4"/><circle cx="28" cy="9" r="3"/><path d="M28 12v8M28 15l-4 3M28 20l-3 8M28 20l3 8"/></svg>',
  swing: '<svg viewBox="0 0 48 32"><circle cx="24" cy="6" r="3"/><path d="M24 9v7M24 16l-5 8M24 16l5 8M24 12l-8 6"/><rect x="11" y="17" width="7" height="7" rx="2"/></svg>'
};
// id, name, group, unit, sets, top load, drop per set, glyph, note
const EX_SEED = [
  ['flat-bench',    'Flat bench press',      'Chest',     'kg',   3, 17.5, 2.5, 'press',    'Dumbbells. Top set first, then down the ladder.'],
  ['incline-bench', 'Incline bench press',   'Chest',     'kg',   3, 17.5, 2.5, 'incline',  'Upper chest. Same ladder as flat.'],
  ['peck-deck',     'Peck deck',             'Chest',     'pins', 3, 12,   1,   'fly',      'Squeeze and hold a beat at the top.'],
  ['lateral-raise', 'Lateral raise',         'Shoulders', 'kg',   3, 12.5, 2.5, 'lateral',  'Lead with the elbows, not the hands.'],
  ['front-raise',   'Front raise',           'Shoulders', 'kg',   3, 12.5, 2.5, 'front',    'Controlled down. No swing.'],
  ['triceps-cable', 'Triceps cable',         'Triceps',   'pins', 4, 9,    1,   'rope',     'Bar with different grips, then the rope.'],
  ['lat-pulldown',  'Lat pulldown',          'Back',      'kg',   5, 86,   5,   'pulldown', 'Pull to the collarbone, elbows down.'],
  ['seated-row',    'Seated row',            'Back',      'pins', 5, 12,   1,   'row',      'Chest up, drive the elbows back.'],
  ['roman-chair',   'Roman chair',           'Back',      'bw',   3, 0,    0,   'hyper',    'Bodyweight. Add load when it gets easy.'],
  ['shrugs',        'Shrugs',                'Traps',     'kg',   3, 20,   2.5, 'shrug',    'Straight up, pause at the top.'],
  ['rev-peck-deck', 'Reverse peck deck',     'Rear delts','pins', 4, 10,   1,   'rear',     'Wide arc, thumbs back.'],
  ['leg-ext',       'Leg extension',         'Quads',     'kg',   4, 65,   5,   'legext',   'Lock out and hold for a second.'],
  ['ham-curl',      'Hamstring curl',        'Hamstrings','kg',   4, 65,   5,   'legcurl',  'Slow on the way back.'],
  ['leg-press',     'Leg press',             'Legs',      'pins', 5, 10,   1,   'legpress', 'Change foot placement each set for glutes.'],
  ['calf-raise',    'Standing calf raise',   'Calves',    'pins', 3, 99,   0,   'calf',     'Full stack. Deep stretch at the bottom.'],
  ['treadmill',     'Treadmill · 1 km',      'Cardio',    'cardio', 1, 0,  0,   'run',      '5 km/h, incline 12.'],
  ['crunches',      'Crunches',              'Core',      'bw',   3, 0,    0,   'crunch',   'Finisher. Slow, no neck pulling.'],
  ['squats',        'Bodyweight squats',     'Legs',      'bw',   3, 0,    0,   'squat',    'Finisher, or a warm-up for leg day.']
];
// A/B/C, the three days of your week
const DAY_SEED = {
  A: { name: 'Chest · Shoulders · Triceps', days: [1, 4], ex: ['flat-bench', 'incline-bench', 'peck-deck', 'lateral-raise', 'front-raise', 'triceps-cable'], extra: ['treadmill', 'crunches'] },
  B: { name: 'Back · Traps · Rear delts',   days: [2, 5], ex: ['lat-pulldown', 'seated-row', 'roman-chair', 'shrugs', 'rev-peck-deck'],                     extra: ['treadmill', 'crunches'] },
  C: { name: 'Legs · Cardio',               days: [3, 6], ex: ['leg-ext', 'ham-curl', 'leg-press', 'calf-raise', 'treadmill'],                               extra: ['crunches', 'squats'] }
};
// the cardio and core work, added in stage 2 so an app already installed picks it up
// the arms you have been training without telling the app
const BICEP_SEED = [
  ['db-curl',     'Dumbbell curl', 'Biceps', 'kg',   { g: 'curl',      sets: 3, top: 12.5, drop: 2.5, note: 'Elbows pinned. No swinging the shoulders.' }],
  ['hammer-curl', 'Hammer curl',   'Biceps', 'kg',   { g: 'hammer',    sets: 3, top: 12.5, drop: 2.5, note: 'Neutral grip. Hits the brachialis and the forearm.' }],
  ['cable-curl',  'Cable curl',    'Biceps', 'pins', { g: 'cablecurl', sets: 3, top: 7,    drop: 1,   note: 'Constant tension all the way down.' }]
];
const CARDIO_SEED = [
  ['row-int',     'Rowing intervals',    'Cardio', 'rounds', { g: 'row2',   work: 90, rest: 90,  rounds: 5, note: 'Hard pulls. Legs drive first, then the back.' }],
  ['row-steady',  'Rowing · 2 km',       'Cardio', 'dist',   { g: 'row2',   km: 2,               note: 'One continuous effort. Hold the rhythm.' }],
  ['bike-sprint', 'Bike sprints',        'Cardio', 'rounds', { g: 'bike',   work: 30, rest: 90,  rounds: 8, note: 'All out on the work, spin easy on the rest.' }],
  ['tread-int',   'Treadmill intervals', 'Cardio', 'rounds', { g: 'run',    work: 60, rest: 120, rounds: 8, note: 'Run the minute, walk the two.' }],
  ['stair',       'Stair climber',       'Cardio', 'time',   { g: 'stair',  mins: 10,            note: 'Steady. Stand tall, no leaning on the rails.' }],
  ['rope-skip',   'Skipping rope',       'Cardio', 'rounds', { g: 'rope2',  work: 60, rest: 60,  rounds: 5, open: 1, note: 'Out on the floor. Take a corner if you would rather.' }],
  ['battle-rope', 'Battle ropes',        'Cardio', 'rounds', { g: 'battle', work: 30, rest: 30,  rounds: 8, open: 1, note: 'Alternating waves. Drive from the hips, not the arms.' }],
  ['knee-raise',  'Hanging knee raises', 'Core',   'bw',     { g: 'knee',   sets: 3,             note: 'No swinging. Curl the hips up.' }],
  ['plank',       'Plank',               'Core',   'rounds', { g: 'plank',  work: 45, rest: 30,  rounds: 3, open: 1, note: 'Straight line, ribs down, glutes tight.' }],
  ['russian-twist','Russian twists',     'Core',   'bw',     { g: 'twist',  sets: 3,  open: 1,   note: 'Turn from the ribs, not the arms.' }],
  ['leg-raise',   'Leg raises',          'Core',   'bw',     { g: 'legraise', sets: 3, open: 1,  note: 'Lower slow. Lower back stays down.' }],
  ['db-swing',    'Dumbbell swings',     'Legs',   'kg',     { g: 'swing',  sets: 3, top: 17.5, drop: 2.5, note: 'Hips snap it up, arms just hold on. The hinge your plan was missing.' }]
];
function seed() {
  const F = (X().fprog.meta ||= { v: 0, t: 0 }), now = Date.now(); let dirty = false;
  if (F.v < 1) {
    EX_SEED.forEach(([id, name, grp, unit, sets, top, drop, g, note]) => {
      if (!X().fex['fx-' + id]) X().fex['fx-' + id] = { name, grp, unit, sets, top, drop, g, note, best: unit === 'kg' || unit === 'pins' ? top : 0, rest: 30, t: now };
    });
    Object.entries(DAY_SEED).forEach(([k, d]) => { if (!X().fprog[k]) X().fprog[k] = { name: d.name, days: d.days, ex: d.ex.map(e => 'fx-' + e), extra: d.extra.map(e => 'fx-' + e), t: now }; });
    F.v = 1; dirty = true;
  }
  if (F.v < 3 && F.v >= 2) {
    BICEP_SEED.forEach(([id, name, grp, unit, o]) => {
      if (!X().fex['fx-' + id]) X().fex['fx-' + id] = Object.assign({ name, grp, unit, sets: 3, top: 0, drop: 0, g: 'curl', note: '', rest: 30, best: 0, t: now }, o);
    });
    const tm2 = X().fex['fx-treadmill'];   // the treadmill varies as you go — type what you actually did
    if (tm2 && tm2.unit === 'time') { tm2.unit = 'log'; tm2.note = 'Change speed and incline as you like. Type what you did at the end.'; tm2.t = now; }
    F.v = 3; dirty = true;
  }
  if (F.v < 2) {
    CARDIO_SEED.forEach(([id, name, grp, unit, o]) => {
      if (!X().fex['fx-' + id]) X().fex['fx-' + id] = Object.assign({ name, grp, unit, sets: 1, top: 0, drop: 0, g: 'run', note: '', rest: 30, best: 0, t: now }, o);
    });
    // your 1 km walk becomes the 20-minute version: the biggest fat-loss lever that costs no recovery
    const tm = X().fex['fx-treadmill'];
    if (tm && tm.unit === 'cardio') { tm.unit = 'time'; tm.mins = 20; tm.name = 'Incline walk'; tm.note = '5 km/h, incline 12. Every day if you can.'; tm.t = now; }
    const C = X().fprog.C;   // swings belong with legs
    if (C && !C.del && (C.ex || []).indexOf('fx-db-swing') < 0) { C.ex = [...C.ex, 'fx-db-swing']; C.t = now; }
    BICEP_SEED.forEach(([id, name, grp, unit, o]) => {
      if (!X().fex['fx-' + id]) X().fex['fx-' + id] = Object.assign({ name, grp, unit, sets: 3, top: 0, drop: 0, g: 'curl', note: '', rest: 30, best: 0, t: now }, o);
    });
    const tm2 = X().fex['fx-treadmill'];
    if (tm2) { tm2.unit = 'log'; tm2.name = 'Treadmill'; tm2.note = 'Change speed and incline as you like. Type what you did at the end.'; tm2.t = now; }
    F.v = 3; dirty = true;
  }
  if (dirty) { F.t = now; LW.save(); }
}
LW.on('ready', () => setTimeout(seed, 2200));
addEventListener('lw-synced', () => setTimeout(seed, 300));

const ex = id => { const e = X().fex[id]; return e && !e.del ? Object.assign({ id }, e) : null; };
const dayKeys = () => ['A', 'B', 'C'].filter(k => X().fprog[k] && !X().fprog[k].del);
const dayFor = d => { const w = OG().wd(d); return dayKeys().find(k => (X().fprog[k].days || []).includes(w)) || null; };
const sessions = () => live('fses').sort((a, b) => (b.start || 0) - (a.start || 0));
// A split counts as trained when two or more of its lifts show up in a session —
// so a day where you cover chest AND back marks both, whatever the calendar said.
function lastDone(k) {
  const ids = (X().fprog[k] || {}).ex || [];
  const s = sessions().find(z => (z.sets || []).filter(x => ids.indexOf(x.ex) >= 0).length >= 2);
  return s ? s.d : null;
}
// next up is whatever you have gone longest without, never the day of the week
function nextKey() {
  const ks = dayKeys(); if (!ks.length) return null;
  const never = ks.find(k => !lastDone(k)); if (never) return never;
  return ks.slice().sort((a, b) => lastDone(a) < lastDone(b) ? -1 : 1)[0];
}
const daysSince = d => { if (!d) return null; const a = new Date(d + 'T12:00'), b = new Date(today() + 'T12:00');
  return Math.round((b - a) / 86400000); };
const agoTxt = d => { const n = daysSince(d); return n === null ? 'never' : n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; };
const sessOn = d => sessions().filter(s => s.d === d);
const fmtClockS = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fmtW = (e, w) => e.unit === 'bw' ? 'bodyweight' : e.unit === 'log' ? (w ? w + ' min' : 'your call') : e.unit === 'time' ? (e.mins || 10) + ' min'
  : e.unit === 'dist' ? (w ? fmtClockS(w) : (e.km || 1) + ' km')
  : e.unit === 'rounds' ? `${e.rounds || 5} × ${e.work || 30}s` : e.unit === 'cardio' ? '1 km'
  : e.unit === 'pins' ? (w >= 99 ? 'full stack' : w + ' pins') : w + ' kg';
// what a cardio card promises before you start it
const presc = e => e.unit === 'rounds' ? `${e.rounds || 5} rounds · ${e.work || 30}s on / ${e.rest || 30}s off`
  : e.unit === 'time' ? `${e.mins || 10} minutes` : e.unit === 'dist' ? `${e.km || 1} km for time`
  : e.unit === 'log' ? 'go as you please · log it after' : '';
const fmtClock = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// the ladder you actually used last time, or the one your plan says
function ladderFor(e) {
  const last = sessions().find(s => (s.sets || []).some(x => x.ex === e.id));
  if (last) { const used = last.sets.filter(x => x.ex === e.id).map(x => x.w); if (used.length) return used; }
  const out = []; for (let i = 0; i < (e.sets || 3); i++) out.push(Math.max(0, +(e.top - i * (e.drop || 0)).toFixed(2)));
  return out;
}

// =====================================================================
// 3 · PHOTOS — your own, pulled through the Underworld on the way in
// =====================================================================
const IDB = (() => { let db; const open = () => db ? Promise.resolve(db) : new Promise((res, rej) => { const r = indexedDB.open('lw-forge', 1); r.onupgradeneeded = () => r.result.createObjectStore('pic'); r.onsuccess = () => res(db = r.result); r.onerror = () => rej(r.error); });
  const tx = (m, f) => open().then(d => new Promise((res, rej) => { const t = d.transaction('pic', m), q = f(t.objectStore('pic')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return { put: (k, v) => tx('readwrite', s => s.put(v, k)), get: k => tx('readonly', s => s.get(k)), del: k => tx('readwrite', s => s.delete(k)) }; })();
const shrink = file => new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 720 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', .76)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
function paintPics(host) {
  (host || document).querySelectorAll('[data-fpic]:not([data-fdone])').forEach(async el => {
    el.dataset.fdone = 1;
    try { const img = await IDB.get(el.dataset.fpic); if (img && el.isConnected) el.innerHTML = `<img src="${img}" alt=""><i class="fgrain"></i>`; } catch (e) {}
  });
}
function pickPhoto(id, after) {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { await IDB.put(id, await shrink(f)); LW.toast('Photo bound to the iron'); if (after) after(); } catch (e) { LW.toast('Could not read that photo', true); } };
  inp.click();
}
const card = (e, extra) => `<button class="fgex${extra && extra.cls ? ' ' + extra.cls : ''}" data-fex="${e.id}">
  <span class="fgpic" data-fpic="${e.id}">${GLYPH[e.g] || GLYPH.press}<i class="fgrain"></i></span>
  <b>${esc(e.name)}</b><small>${TIMED(e.unit) ? esc(presc(e)) : e.unit === 'cardio' ? esc(e.note) : `${e.sets} sets · ${fmtW(e, e.top)}`}</small>
  ${extra && extra.tag ? `<em>${extra.tag}</em>` : ''}</button>`;

// =====================================================================
// 4 · PROGRESSION — you asked what I'd suggest
// Two EASY top sets in a row → raise the top by one step. Nothing to think about.
// =====================================================================
const STEP = e => e.unit === 'pins' ? 1 : e.unit === 'kg' ? (e.top >= 40 ? 5 : 2.5) : 0;
function prCheck(e) {
  const ss = sessions().slice(0, 6), tops = [];
  ss.forEach(s => { const mine = (s.sets || []).filter(x => x.ex === e.id); if (mine.length) tops.push(mine[0]); });
  if (tops.length < 2) return null;
  if (tops[0].feel === 'easy' && tops[1].feel === 'easy' && tops[0].w >= tops[1].w) return { kind: 'raise', to: +(tops[0].w + STEP(e)).toFixed(2) };
  const stale = tops.slice(0, 4);
  if (stale.length >= 4 && stale.every(x => x.w === stale[0].w) && e.unit !== 'bw' && e.unit !== 'cardio') return { kind: 'nudge', to: +(stale[0].w + STEP(e)).toFixed(2) };
  return null;
}

// =====================================================================
// 5 · THE FLOOR · THE RACK · THE LEDGER · THE BODY
// =====================================================================
const RAIL = [['forgehome', 'anvil', 'The Floor', 'today · begin'], ['frack', 'rack', 'The Rack', 'every lift'],
  ['fledger', 'ledger', 'The Ledger', 'sessions · PRs'], ['fbody', 'body', 'The Body', 'weight · photos'], ['plan', 'plan', 'Plan', 'shared to-do']];
const RICON = {
  anvil: '<svg viewBox="0 0 24 24"><path d="M3 8h11l4 3h3l-2 4H9l-3-4H3zM9 15v4M7 21h10l-2-2H9z"/></svg>',
  rack: '<svg viewBox="0 0 24 24"><path d="M4 6v12M20 6v12M4 9h16M4 15h16M8 7v4M16 13v4"/></svg>',
  ledger: '<svg viewBox="0 0 24 24"><path d="M5 3h12l3 3v15H5zM8 8h8M8 12h8M8 16h5"/></svg>',
  body: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.5"/><path d="M12 8v7M12 10l-4 2M12 10l4 2M12 15l-3 6M12 15l3 6"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
};
const TABOF = { fsess: 'forgehome' };
function tabs() {
  const r = $('.rail'); if (!r) return;
  if (!r.querySelector('.fgt')) { const a = r.querySelector('.tab[data-v="rig"]') || r.lastElementChild;
    a.insertAdjacentHTML('beforebegin', RAIL.map(([k, ic, n, s]) => `<button class="tab fgt" data-fg="${k}">${RICON[ic]}<span>${n}<small>${s}</small></span></button>`).join('')); }
  const cur = O.CUR && $('#v-op.on') ? (TABOF[O.CUR.id] || O.CUR.id) : '';
  $$('.rail .fgt').forEach(b => b.classList.toggle('on', b.dataset.fg === cur));
}
document.addEventListener('click', e => { const b = e.target.closest('.rail .fgt'); if (b) { O.open(b.dataset.fg); sfx('click'); setTimeout(tabs, 30); } });
setInterval(() => { if (inForge()) tabs(); }, 1400);
LW.on('ready', () => { const ob = $('#opBody'); if (ob) new MutationObserver(() => { if (inForge()) setTimeout(tabs, 20); setTimeout(() => paintPics(), 40); }).observe(ob, { childList: true }); });

// ---------- THE FLOOR ----------
O.page('forgehome', 'The Floor', 'The forge under the world. What the iron asks of you today.', body => {
  const T = today(), isRest = !dayFor(T), k = isRest ? null : nextKey(), nk = nextKey(), prog = k ? X().fprog[k] : null, done = sessOn(T), mins = done.reduce((a, s) => a + (s.mins || 0), 0);
  const last = sessions().find(s => s.d !== T), week = O.daysBack(7).filter(d => sessOn(d).length).length;
  const list = prog ? prog.ex.map(ex).filter(Boolean) : [];
  const vol = s => (s.sets || []).length, plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  body.innerHTML = `<div class="fgfloor">
    <div class="fghero"><canvas id="fgHound"></canvas><div class="fghero-t">
      <small>${OG().DOWL[OG().wd(T)].toUpperCase()} · THE PIT</small>
      <h2>${k ? esc(prog.name) : 'REST'}</h2>
      ${k ? `<p>${list.length} lifts · ${list.reduce((a, e) => a + (e.sets || 1), 0)} sets waiting</p>
        <p class="fgwhy">${lastDone(k) ? `Last forged <b>${esc(agoTxt(lastDone(k)))}</b> · longest left alone` : '<b>Not forged yet</b> · so it goes first'}</p>
        ${done.length ? `<p class="fgdone">✓ Forged today · ${mins} min · ${plural(done.reduce((a, s) => a + vol(s), 0), 'set')}</p><button class="btn go big" data-fgo>⚒ BACK TO THE FIRE</button>`
          : `<button class="btn go big" data-fgo>⚒ BEGIN</button>`}
        <button class="fgswap" data-fgswap>train something else →</button>
        <p class="fgvoice">${esc(say('begin'))}</p>`
        : `${done.length
            ? `<p>Rest day, and you forged anyway.</p><p class="fgdone">✓ ${plural(done.reduce((a, s) => a + vol(s), 0), 'set')} · ${mins} min</p><button class="btn go big" data-fgany>⚒ BACK TO THE FIRE</button>`
            : `<p>${OG().DOWL[OG().wd(T)]}. The fire is banked. Rest is part of the work.</p>
               ${nk ? `<p class="fgwhy">When you come back: <b>${esc(X().fprog[nk].name)}</b></p>` : ''}
               <button class="btn" data-fgany>Train anyway</button>`}`}
        <p class="fgvoice">${esc(say('rest'))}</p>
    </div></div>
    <div class="fgstats">${[[week, 'days this week'], [sessions().length, 'sessions forged'], [live('fex').filter(e => e.best > 0).length, 'lifts tracked'], [O.todayXP ? O.todayXP('gym') : 0, 'XP today']]
      .map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
    ${k ? `<h3 class="fgh">TODAY'S IRON</h3><div class="fgcards">${list.map(e => card(e, { tag: e.unit === 'bw' || e.unit === 'cardio' ? '' : ladderFor(e).map(w => e.unit === 'pins' && w >= 99 ? 'FULL' : w).join(' → ') })).join('')}</div>
      ${(prog.extra || []).length ? `<h3 class="fgh">FINISHERS</h3><div class="fgcards">${prog.extra.map(ex).filter(Boolean).map(e => card(e, { cls: 'sm' })).join('')}</div>` : ''}` : ''}
    <h3 class="fgh">CARDIO · ANY DAY</h3>
    <p class="fgsub">Two hard sessions a week and the walk every day. That is the whole prescription.</p>
    <div class="fgcards">${live('fex').filter(e => e.grp === 'Cardio').sort((a, b) => (a.open ? 1 : 0) - (b.open ? 1 : 0)).map(e => card(e, { cls: 'go', tag: e.open ? 'on the floor' : 'on a machine' })).join('')}</div>
    <h3 class="fgh">CORE</h3>
    <div class="fgcards">${live('fex').filter(e => e.grp === 'Core').map(e => card(e, { cls: 'sm go' })).join('')}</div>
    ${last ? `<h3 class="fgh">LAST TIME</h3><div class="box fglast"><b>${esc((X().fprog[last.day] || {}).name || 'Cardio')}</b><small>${esc(OG().nice(last.d))} · ${last.mins || 0} min · ${vol(last)} sets</small></div>` : ''}
  </div>`;
  const go = () => startSession(k || dayKeys()[0]);
  const b1 = body.querySelector('[data-fgo]'); if (b1) b1.onclick = go;
  const b2 = body.querySelector('[data-fgany]'); if (b2) b2.onclick = pickDay;
  const b3 = body.querySelector('[data-fgswap]'); if (b3) b3.onclick = pickDay;
  body.querySelectorAll('.fgex.go').forEach(b => b.onclick = ev => {
    ev.stopPropagation(); const id = b.dataset.fex;
    if (S) { S.cur = id; S.idx = setsDone(id); S.w = null; S.run = null; paintSession(); }
    else startSession(dayFor(today()), id);
  });
  hound(body.querySelector('#fgHound'));
  paintPics(body);
});

// the split is yours to pick — a rest day you want to train, or a day you want to move
function pickDay() {
  const ks = dayKeys().slice().sort((a, b) => (daysSince(lastDone(b)) == null ? 999 : daysSince(lastDone(b))) - (daysSince(lastDone(a)) == null ? 999 : daysSince(lastDone(a)))), T = today(), onToday = nextKey();
  const m = document.createElement('div'); m.className = 'lkmodal fgsheet fgpick';
  m.innerHTML = `<div class="lkbox"><h3>WHICH IRON?</h3>
    <p class="mut">Ordered by how long each has been left alone. Take whichever you want.</p>
    <div class="fgdays">${['__cardio', ...ks].map(k => { if (k === '__cardio') { const lc = sessions().find(s => !s.day);
        return `<button data-fday="__cardio" class="cardio"><b>Cardio only</b><small>${live('fex').filter(e => e.grp === 'Cardio').length} machines · no lifting</small>
          <em>${lc ? 'last ' + esc(OG().nice(lc.d)) : 'never'}</em></button>`; }
      const d = X().fprog[k], n = (d.ex || []).length, ld = lastDone(k), up = k === onToday;
      return `<button data-fday="${k}"${up ? ' class="on"' : ''}><b>${esc(d.name)}</b>
        <small>${n} lifts · ${(d.ex || []).map(ex).filter(Boolean).reduce((a, e) => a + (e.sets || 1), 0)} sets</small>
        <em>last forged ${esc(agoTxt(ld))}${up ? ' · up next' : ''}</em></button>`; }).join('')}</div>
    <div class="row2" style="margin-top:10px"><span class="sp"></span><button class="btn" id="fpX">Not today</button></div></div>`;
  document.body.append(m); sfx('click');
  m.onclick = ev => { if (ev.target === m || ev.target.id === 'fpX') return m.remove();
    const b = ev.target.closest('[data-fday]'); if (!b) return; m.remove();
    startSession(b.dataset.fday === '__cardio' ? null : b.dataset.fday); };
}

// ---------- THE RACK ----------
O.page('frack', 'The Rack', 'Every lift you own. Tap one for its history, its ladder and its picture.', body => {
  const all = live('fex').sort((a, b) => a.grp.localeCompare(b.grp) || a.name.localeCompare(b.name));
  const groups = [...new Set(all.map(e => e.grp))];
  body.innerHTML = groups.map(g => `<h3 class="fgh">${esc(g.toUpperCase())}</h3><div class="fgcards">${all.filter(e => e.grp === g).map(e => card(e, { tag: e.best ? 'best ' + fmtW(e, e.best) : '' })).join('')}</div>`).join('')
    + `<button class="btn" id="fgNew" style="margin-top:14px">＋ Add a lift</button>`;
  body.querySelector('#fgNew').onclick = () => editEx(null);
  paintPics(body);
});
document.addEventListener('click', e => { const b = e.target.closest('[data-fex]'); if (b && !$('.fsesh')) exSheet(b.dataset.fex); });

function exSheet(id) {
  const e = ex(id); if (!e) return;
  const hist = sessions().map(s => ({ d: s.d, sets: (s.sets || []).filter(x => x.ex === id) })).filter(h => h.sets.length).slice(0, 12);
  const tip = prCheck(e);
  const m = document.createElement('div'); m.className = 'lkmodal fgsheet';
  m.innerHTML = `<div class="lkbox"><div class="fgsh-h"><span class="fgpic big" data-fpic="${id}">${GLYPH[e.g] || GLYPH.press}<i class="fgrain"></i></span>
      <div><h3>${esc(e.name)}</h3><small>${esc(e.grp)} · ${e.unit === 'cardio' ? 'cardio' : `${e.sets} sets · ${UNITS[e.unit]}`}</small>
      ${e.best ? `<p class="fgbest">BEST · ${fmtW(e, e.best)}</p>` : ''}</div></div>
    ${e.note ? `<p class="mut">${esc(e.note)}</p>` : ''}
    ${tip ? `<div class="fgtip">${tip.kind === 'raise' ? '🔥 Two easy top sets in a row.' : '⚠ Four sessions at the same weight.'} Try <b>${fmtW(e, tip.to)}</b> next time.</div>` : ''}
    ${hist.length ? `<h4>LAST SESSIONS</h4><div class="fghist">${hist.map(h => `<div><small>${esc(OG().nice(h.d))}</small><b>${h.sets.map(x => e.unit === 'bw' || e.unit === 'cardio' ? '✓' : x.w).join(' → ')}</b></div>`).join('')}</div>` : '<p class="mut">No sets logged yet.</p>'}
    <div class="row2" style="margin-top:12px;flex-wrap:wrap"><button class="btn sm" data-fphoto="${id}">📷 Photo</button><button class="btn sm" data-fedit="${id}">✎ Edit</button><span class="sp"></span><button class="btn" id="fgX">Close</button></div></div>`;
  document.body.append(m); paintPics(m);
  m.onclick = ev => { if (ev.target === m || ev.target.id === 'fgX') return m.remove();
    const p = ev.target.closest('[data-fphoto]'); if (p) return pickPhoto(p.dataset.fphoto, () => { m.querySelectorAll('[data-fpic]').forEach(el => el.removeAttribute('data-fdone')); paintPics(m); paintPics(); });
    const ed = ev.target.closest('[data-fedit]'); if (ed) { m.remove(); editEx(ed.dataset.fedit); } };
}
function editEx(id) {
  const e = id ? ex(id) : { name: '', grp: 'Chest', unit: 'kg', sets: 3, top: 10, drop: 2.5, g: 'press', note: '', rest: 30 };
  const m = document.createElement('div'); m.className = 'lkmodal fgsheet';
  m.innerHTML = `<div class="lkbox"><h3>${id ? '✎ ' + esc(e.name) : '＋ New lift'}</h3>
    <label>Name<input class="inp" id="feN" value="${esc(e.name)}"></label>
    <div class="row2"><label>Group<input class="inp" id="feG" value="${esc(e.grp)}"></label>
      <label>Unit<select class="sel" id="feU">${Object.entries(UNITS).map(([k, v]) => `<option value="${k}"${e.unit === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div class="row2"><label>Sets<input class="inp" type="number" id="feS" value="${e.sets}" min="1" max="12"></label>
      <label>Top<input class="inp" type="number" id="feT" value="${e.top}" step="0.5"></label>
      <label>Drop per set<input class="inp" type="number" id="feD" value="${e.drop}" step="0.5"></label>
      <label>Rest (s)<input class="inp" type="number" id="feR" value="${e.rest || 30}" step="5"></label></div>
    <label>Note<input class="inp" id="feNo" value="${esc(e.note || '')}"></label>
    <div class="row2" style="margin-top:10px">${id ? '<button class="btn" id="feDel">🗑</button>' : ''}<span class="sp"></span><button class="btn" id="feNo2">Cancel</button><button class="btn go" id="feOk">Save</button></div></div>`;
  document.body.append(m);
  const q = s => m.querySelector(s);
  m.onclick = ev => { if (ev.target === m || ev.target.id === 'feNo2') m.remove(); };
  q('#feOk').onclick = () => { const name = q('#feN').value.trim(); if (!name) return q('#feN').focus();
    const k = id || uid(); X().fex[k] = Object.assign(X().fex[k] || { g: 'press', best: 0 }, { name, grp: q('#feG').value.trim() || 'Other', unit: q('#feU').value,
      sets: Math.max(1, +q('#feS').value || 3), top: +q('#feT').value || 0, drop: +q('#feD').value || 0, rest: +q('#feR').value || 30, note: q('#feNo').value.trim(), t: Date.now() });
    LW.save(); m.remove(); if (O.onOp('frack')) O.PAGES.frack.r(document.querySelector('#opBody')); };
  if (q('#feDel')) q('#feDel').onclick = () => { X().fex[id] = { del: 1, t: Date.now() }; LW.save(); m.remove(); if (O.onOp('frack')) O.PAGES.frack.r($('#opBody')); };
}

// ---------- THE LEDGER ----------
O.page('fledger', 'The Ledger', 'Everything you have forged. What climbs, what has gone cold.', body => {
  const ss = sessions(), byEx = {};
  ss.forEach(s => (s.sets || []).forEach(x => { (byEx[x.ex] ||= []).push(Object.assign({ d: s.d }, x)); }));
  const lifts = Object.keys(byEx).map(ex).filter(Boolean);
  const climbing = lifts.filter(e => { const h = byEx[e.id]; return h.length > 2 && h[0].w > h[h.length - 1].w; });
  body.innerHTML = `<div class="fgstats">${[[ss.length, 'sessions'], [ss.reduce((a, s) => a + (s.sets || []).length, 0), 'sets'], [ss.reduce((a, s) => a + (s.mins || 0), 0), 'minutes'], [climbing.length, 'lifts climbing']].map(([v, l]) => `<div><b>${v}</b><small>${l}</small></div>`).join('')}</div>
    <h3 class="fgh">PERSONAL BESTS</h3><div class="fgprs">${lifts.filter(e => e.best).sort((a, b) => a.grp.localeCompare(b.grp)).map(e => { const t = prCheck(e);
      return `<div class="fgpr${t ? ' hot' : ''}" data-fex="${e.id}"><span>${esc(e.name)}</span><b>${fmtW(e, e.best)}</b>${t ? `<em>→ try ${fmtW(e, t.to)}</em>` : ''}</div>`; }).join('') || '<p class="mut">Nothing yet.</p>'}</div>
    <h3 class="fgh">SESSIONS</h3><div class="fgsess">${ss.slice(0, 40).map(s => `<div class="box"><b>${esc((X().fprog[s.day] || {}).name || 'Cardio')}</b>
      <small>${esc(OG().nice(s.d))} · ${s.mins || 0} min · ${(s.sets || []).length} sets</small>
      <div class="fgsrow">${[...new Set((s.sets || []).map(x => x.ex))].map(id => { const e = ex(id); if (!e) return ''; const w = (s.sets || []).filter(x => x.ex === id).map(x => x.w);
        const mine = (s.sets || []).filter(x => x.ex === id)[0] || {};
        const txt = e.unit === 'log' ? `${mine.w} min${mine.km ? ' · ' + mine.km + ' km' : ''}${mine.inc ? ' · incline ' + mine.inc : ''}`
          : e.unit === 'dist' ? fmtClockS(mine.w) : e.unit === 'rounds' || e.unit === 'time' ? mine.w + ' min'
          : e.unit === 'bw' || e.unit === 'cardio' ? '✓' : w.join('→');
        return `<span>${esc(e.name)} <b>${esc(String(txt))}</b></span>`; }).join('')}</div>
      <button class="btn sm" data-fdel="${s.id}">✕</button></div>`).join('') || '<p class="mut">No sessions yet.</p>'}</div>`;
  body.onclick = ev => { const d = ev.target.closest('[data-fdel]'); if (!d) return;
    if (d.dataset.arm !== '1') { d.dataset.arm = '1'; d.textContent = 'Delete?'; return; }
    X().fses[d.dataset.fdel] = { del: 1, t: Date.now() }; LW.save(); O.PAGES.fledger.r(body); };
});

// ---------- THE BODY ----------
O.page('fbody', 'The Body', 'What the iron is doing to you. Weight, measurements, and photos that never leave this device.', body => {
  const ws = live('weights').sort((a, b) => a.d < b.d ? -1 : 1), M = live('fmeas').sort((a, b) => a.d < b.d ? -1 : 1);
  const last = ws[ws.length - 1], first = ws[0];
  body.innerHTML = `<div class="box"><h3>WEIGHT</h3>
      <div class="fgw">${last ? `<b>${last.kg} kg</b><small>${esc(OG().nice(last.d))}${first && first !== last ? ` · ${(last.kg - first.kg > 0 ? '+' : '')}${(last.kg - first.kg).toFixed(1)} kg since ${esc(OG().nice(first.d))}` : ''}</small>` : '<small class="mut">Nothing logged yet.</small>'}</div>
      <div class="row2"><input class="inp" id="fwK" type="number" step="0.1" placeholder="kg today"><button class="btn go" id="fwGo">Log</button></div></div>
    <div class="box"><h3>MEASUREMENTS</h3><div class="row2"><input class="inp" id="fmP" placeholder="part, e.g. chest"><input class="inp" id="fmC" type="number" step="0.5" placeholder="cm"><button class="btn go" id="fmGo">Log</button></div>
      <div class="fgmeas">${M.slice(-14).reverse().map(x => `<div><span>${esc(x.part)}</span><b>${x.cm} cm</b><small>${esc(OG().nice(x.d))}</small></div>`).join('') || '<p class="mut">No measurements yet.</p>'}</div></div>`;
  body.querySelector('#fwGo').onclick = () => { const v = +body.querySelector('#fwK').value; if (!(v > 20 && v < 400)) return LW.toast('Type your weight in kg', true);
    const T = today(), e = ws.find(w => w.d === T); X().weights[e ? e.id : uid()] = { d: T, kg: v, t: Date.now() }; LW.save(); sfx('tick'); O.PAGES.fbody.r(body); };
  body.querySelector('#fmGo').onclick = () => { const p = body.querySelector('#fmP').value.trim(), c = +body.querySelector('#fmC').value;
    if (!p || !(c > 0)) return LW.toast('Part and cm', true); (X().fmeas ||= {})[uid()] = { part: p, cm: c, d: today(), t: Date.now() }; LW.save(); sfx('tick'); O.PAGES.fbody.r(body); };
});

// =====================================================================
// 5a · THE VOICE — the pit talks back
// =====================================================================
const VOICE = {
  begin: ['The dead do not get stronger. You still can.', 'Everything down here was once someone who stopped.',
    'The fire does not care how you slept.', 'Nobody is coming to lift it for you.',
    'You are here. That is most of it.', 'Iron keeps no secrets. It will tell you exactly what you are.',
    'The pit opens for anyone. Few come back twice.', 'Go and earn the walk home.'],
  rest: ['Breathe. The iron is not going anywhere.', 'Thirty seconds. The dead would take them gladly.',
    'Count it down. Then go again.', 'Rest is part of the work, not the end of it.',
    'Shake it out. One more waits.', 'The fire banks. It does not go out.'],
  done: ['One more rung down the ladder.', 'Logged in stone.', 'That one is yours now.',
    'The hound saw that.', 'Good. Again.', 'Written into the ledger.'],
  pr: ['The river moves for that one.', 'A new mark on the wall.', 'That weight will never scare you again.'],
  end: ['You came down and you came back up. Few do.', 'The forge cools. You do not.',
    'Written. Go and eat.', 'That is one more day the dead did not get.',
    'The hound settles. Until tomorrow.', 'Nothing down here was wasted.'],
  rot: ['You have let this one sit long enough.', 'This is the one you have been avoiding.', 'Oldest debt first.']
};
// one line per day per place, so it reads like a voice and not a slot machine
const say = k => { const a = VOICE[k] || VOICE.begin, seed = (today() + k).split('').reduce((x, c) => x + c.charCodeAt(0), 0);
  return a[seed % a.length]; };
const sayAny = k => { const a = VOICE[k] || VOICE.begin; return a[Math.floor(Math.random() * a.length)]; };

// =====================================================================
// 5b · ALERTS — a popup, a sound and a buzz, because the phone is on the
// treadmill tray and you are watching something else
// =====================================================================
async function askNote() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try { return (await Notification.requestPermission()) === 'granted'; } catch (e) { return false; }
}
// a horn you can hear over headphones — not the little UI blips
function horn(n) {
  try {
    const A = window.SFX && typeof SFX.ac === 'function' ? SFX.ac() : null; if (!A) return;
    const vol = Math.max(.06, .34 * (window.SFX ? SFX.volume() : 1));
    for (let i = 0; i < (n || 1); i++) {
      const t0 = A.currentTime + i * .34, o = A.createOscillator(), o2 = A.createOscillator(), g = A.createGain();
      o.type = 'square'; o2.type = 'sawtooth';
      o.frequency.setValueAtTime(n > 1 ? 740 : 420, t0); o2.frequency.setValueAtTime(n > 1 ? 370 : 210, t0);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .02);
      g.gain.setValueAtTime(vol, t0 + .2); g.gain.exponentialRampToValueAtTime(.0001, t0 + .3);
      o.connect(g); o2.connect(g); g.connect(A.destination); o.start(t0); o2.start(t0); o.stop(t0 + .32); o2.stop(t0 + .32);
    }
  } catch (e) {}
}
function alert3(title, body, hard) {
  horn(hard ? 2 : 1);
  try { navigator.vibrate && navigator.vibrate(hard ? [260, 90, 260, 90, 400] : [200, 120, 200]); } catch (e) {}
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    navigator.serviceWorker.ready.then(r => r.showNotification(title, {
      body, tag: 'lw-forge-run', renotify: true, silent: true, requireInteraction: false,
      icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', data: { hash: '' }
    })).catch(() => {});
  } catch (e) {}
}
// Android stops trusting a backgrounded page's timers after a few minutes unless it is
// making sound. This keeps a whisper running so the clock stays honest while you scroll.
let KA = null;
function keepAlive(on) {
  try {
    const A = window.SFX && typeof SFX.ac === 'function' ? SFX.ac() : null; if (!A) return;
    if (on && !KA) {
      const buf = A.createBuffer(1, A.sampleRate, A.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .0012;
      const src = A.createBufferSource(), g = A.createGain();
      src.buffer = buf; src.loop = true; g.gain.value = 1; src.connect(g); g.connect(A.destination); src.start();
      KA = { src, g };
    } else if (!on && KA) { try { KA.src.stop(); } catch (e) {} KA = null; }
  } catch (e) {}
}

// =====================================================================
// 6 · THE SESSION — one line, one tap, 30 seconds of rest
// =====================================================================
let S = null;
const cardioIds = () => live('fex').filter(e => e.grp === 'Cardio' || e.grp === 'Core').map(e => e.id);
const CARDIO_DAY = { name: 'Cardio', ex: [], extra: [] };
function startSession(dayKey, startWith) {
  if (S) return;
  const prog = dayKey ? X().fprog[dayKey] : CARDIO_DAY; if (!prog) return LW.toast('No programme for today');
  S = { day: dayKey, start: Date.now(), sets: [], cur: null, idx: 0, rest: 0, restEnd: 0, el: null, lock: null };
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { if (S) S.lock = l; }).catch(() => {}); } catch (e) {}
  const el = document.createElement('div'); el.className = 'fsesh'; document.body.append(el); S.el = el;
  sfx('granted'); askNote(); keepAlive(true);
  if (startWith) { S.cur = startWith; S.idx = 0; S.w = null; }
  paintSession();
  S.tick = setInterval(tickSession, 250);
}
const setsDone = id => S.sets.filter(x => x.ex === id).length;
function paintSession() {
  if (!S) return; const prog = (S.day ? X().fprog[S.day] : CARDIO_DAY) || CARDIO_DAY, el = S.el;

  const mins = Math.round((Date.now() - S.start) / 60000);
  if (!S.cur) {
    // the grid: tap whichever machine is free
    const gcard = e => { const n = setsDone(e.id), tot = e.sets || 1, full = n >= tot;
      return `<button class="fgex${full ? ' full' : ''}" data-fpick="${e.id}"><span class="fgpic" data-fpic="${e.id}">${GLYPH[e.g] || GLYPH.press}<i class="fgrain"></i></span>
        <b>${esc(e.name)}</b><small>${TIMED(e.unit) ? esc(presc(e)) : e.unit === 'cardio' ? esc(e.note) : e.unit === 'bw' ? 'bodyweight' : ladderFor(e).map(w => e.unit === 'pins' && w >= 99 ? 'FULL' : w).join(' → ')}</small><em>${n}/${tot}${full ? ' ✓' : ''}</em></button>`; };
    const sec = (title, arr, sub) => arr.length ? `<h3 class="fgh">${title}</h3>${sub ? `<p class="fgsub">${sub}</p>` : ''}<div class="fgcards big">${arr.map(gcard).join('')}</div>` : '';
    const ALL = live('fex'), isCard = e => e.grp === 'Cardio', isCore = e => e.grp === 'Core';
    const todayIds = [...new Set([...(prog.ex || []), ...(prog.extra || [])])];
    const pick = ids => ids.map(ex).filter(Boolean);
    const others = ALL.filter(e => todayIds.indexOf(e.id) < 0 && !isCard(e) && !isCore(e));
    const grps = [...new Set(others.map(e => e.grp))].sort();
    el.innerHTML = `<div class="fsh"><b>${esc(prog.name)}</b><span class="sp"></span><small>${mins} min · ${S.sets.length} sets</small><button class="btn sm" id="fsEnd">END</button></div>
      <div class="fsbody list"><p class="mut">Tap the one you are standing at. Any order, anything on this list — the plan is a suggestion, not a cage.</p>
      ${sec("TODAY'S IRON", pick(prog.ex || []))}
      ${sec('FINISHERS', pick(prog.extra || []))}
      ${sec('CARDIO', ALL.filter(isCard))}
      ${sec('CORE', ALL.filter(isCore))}
      ${grps.map(g => sec(g.toUpperCase(), others.filter(e => e.grp === g), g === grps[0] ? 'Trained something off the plan? Log it here. It counts the same.' : '')).join('')}
      </div>`;
    el.querySelector('#fsEnd').onclick = endSession;
    el.querySelectorAll('[data-fpick]').forEach(b => b.onclick = () => { S.cur = b.dataset.fpick; S.idx = setsDone(S.cur); S.w = null; paintSession(); });
    paintPics(el);
    return;
  }
  const e = ex(S.cur);
  if (TIMED(e.unit)) return paintRun(e, prog, mins);
  const lad = ladderFor(e), n = S.idx, tot = e.sets || 1;
  if (S.w == null) S.w = lad[Math.min(n, lad.length - 1)] != null ? lad[Math.min(n, lad.length - 1)] : e.top;
  const resting = S.restEnd > Date.now();
  el.innerHTML = `<div class="fsh"><button class="btn sm" id="fsBack">◂ ALL</button><b>${esc(e.name)}</b><span class="sp"></span><small>${mins} min</small><button class="btn sm" id="fsEnd">END</button></div>
    <div class="fsbody">
      ${resting ? `<div class="frest"><small>REST</small><b id="fsT">${fmtClock((S.restEnd - Date.now()) / 1000)}</b>
         <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle class="fp" cx="60" cy="60" r="54"/></svg>
         <button class="btn" id="fsSkip">SKIP</button></div>
         <p class="fgvoice">${esc(sayAny('rest'))}</p>`
      : `<small class="fsstep">SET ${Math.min(n + 1, tot)} OF ${tot}</small>
         ${e.unit === 'bw' || e.unit === 'cardio' ? `<h2 class="fsw">${e.unit === 'cardio' ? esc(e.note) : 'BODYWEIGHT'}</h2>`
           : `<div class="fsload"><button class="btn big nudge" id="fsMinus" aria-label="lighter"></button>
            <h2 class="fsw">${S.w}<i>${e.unit === 'pins' ? (S.w >= 99 ? '' : 'pins') : 'kg'}</i></h2>
            <button class="btn big nudge" id="fsPlus" aria-label="heavier"></button></div>`}
         <button class="btn go done" id="fsDone">DONE</button>
         <p class="mut">${esc(e.note || '')}</p>`}
      <div class="fsladder">${lad.map((w, i) => `<span class="${i < n ? 'ok' : i === n ? 'now' : ''}">${e.unit === 'bw' || e.unit === 'cardio' ? '✓' : e.unit === 'pins' && w >= 99 ? 'FULL' : w}</span>`).join('')}</div>
    </div>`;
  el.querySelector('#fsEnd').onclick = endSession;
  el.querySelector('#fsBack').onclick = () => { S.cur = null; S.restEnd = 0; paintSession(); };
  const step = STEP(e) || 2.5;
  const mi = el.querySelector('#fsMinus'); if (mi) mi.onclick = () => { S.w = Math.max(0, +(S.w - step).toFixed(2)); paintSession(); };
  const pl = el.querySelector('#fsPlus'); if (pl) pl.onclick = () => { S.w = +(S.w + step).toFixed(2); paintSession(); };
  const dn = el.querySelector('#fsDone'); if (dn) dn.onclick = () => logSet(e);
  const sk = el.querySelector('#fsSkip'); if (sk) sk.onclick = () => { S.restEnd = 0; paintSession(); };
}
// ---------- the runner: intervals, a countdown, or a stopwatch ----------
function phasesFor(e) {
  if (e.unit === 'rounds') { const out = [], R = e.rounds || 5;
    for (let i = 0; i < R; i++) { out.push({ k: 'work', s: e.work || 30, r: i + 1, of: R }); if (i < R - 1) out.push({ k: 'rest', s: e.rest || 30, r: i + 1, of: R }); }
    return out; }
  if (e.unit === 'time') return [{ k: 'go', s: (e.mins || 10) * 60, r: 1, of: 1 }];
  return null;                                   // dist counts up instead
}
function startRun(e) {
  const ph = phasesFor(e);
  S.run = { ph, i: 0, end: ph ? Date.now() + ph[0].s * 1000 : 0, up: !ph ? Date.now() : 0, paused: 0, left: 0, done: 0 };
  horn(2); paintSession();
}
function paintRun(e, prog, mins) {
  const el = S.el, R = S.run, last = sessions().find(s => (s.sets || []).some(x => x.ex === e.id));
  const lastTxt = last ? (last.sets.filter(x => x.ex === e.id)[0] || {}) : null;
  const head = `<div class="fsh"><button class="btn sm" id="fsBack">◂ ALL</button><b>${esc(e.name)}</b><span class="sp"></span><small>${mins} min</small><button class="btn sm" id="fsEnd">END</button></div>`;
  if (e.unit === 'log') {                         // the treadmill changes as you go: just tell it what happened
    if (!R) {
      el.innerHTML = head + `<div class="fsbody">
        <span class="fgpic big2" data-fpic="${e.id}">${GLYPH[e.g] || GLYPH.run}<i class="fgrain"></i></span>
        <h2 class="fsrun">GO AS YOU PLEASE</h2>
        <p class="mut">${esc(e.note || '')}</p>
        ${lastTxt ? `<p class="fslast">last time · ${lastTxt.w} min${lastTxt.km ? ' · ' + lastTxt.km + ' km' : ''}</p>` : ''}
        <button class="btn go done" id="fsGo">START</button>
        <p class="fgvoice">${esc(sayAny('begin'))}</p></div>`;
      el.querySelector('#fsGo').onclick = () => { S.run = { ph: null, up: Date.now(), free: 1 }; sfx('granted'); paintSession(); };
      paintPics(el); wire(el, e); return;
    }
    if (!R.form) {                                // running: one button, nothing else to think about
      const sec = (Date.now() - R.up) / 1000;
      el.innerHTML = head + `<div class="fsbody">
        <small class="fsstep">${esc(e.name).toUpperCase()}</small>
        <div class="frest run"><b id="fsT">${fmtClockS(sec)}</b></div>
        <button class="btn go done" id="fsDoneLog">DONE</button>
        <p class="fgvoice">${esc(sayAny('rest'))}</p></div>`;
      el.querySelector('#fsDoneLog').onclick = () => {
        R.mins = Math.max(1, Math.round((Date.now() - R.up) / 60000)); R.form = 1; sfx('tick'); paintSession();
      };
      wire(el, e); return;
    }
    // the form: what you actually did
    el.innerHTML = head + `<div class="fsbody list" style="justify-content:center">
      <h2 class="fsrun">WHAT DID YOU DO?</h2>
      <div class="fglog">
        <label>Minutes<input class="inp" id="lgM" type="number" inputmode="decimal" value="${R.mins}"></label>
        <label>Distance (km)<input class="inp" id="lgK" type="number" inputmode="decimal" step="0.1" placeholder="e.g. 1.8"></label>
        <label>Speed (km/h)<input class="inp" id="lgS" type="number" inputmode="decimal" step="0.5" placeholder="avg, e.g. 5"></label>
        <label>Incline<input class="inp" id="lgI" type="number" inputmode="decimal" step="1" placeholder="e.g. 12"></label>
      </div>
      <button class="btn go done" id="fsSaveLog">SAVE IT</button>
      <p class="mut sm">Leave anything blank you did not watch.</p></div>`;
    el.querySelector('#fsSaveLog').onclick = () => {
      const q = i => { const v = parseFloat((el.querySelector(i) || {}).value); return isFinite(v) && v > 0 ? v : 0; };
      const m = q('#lgM') || R.mins, km = q('#lgK'), kmh = q('#lgS'), inc = q('#lgI');
      S.sets.push({ ex: e.id, w: m, secs: m * 60, km, kmh, inc, feel: '', t: Date.now() });
      if (km && km > (e.best || 0)) { X().fex[e.id].best = km; LW.save(); LW.toast(`🏆 furthest yet · ${km} km`); }
      S.run = null; S.cur = null; sfx('granted'); LW.toast(sayAny('done')); paintSession();
    };
    wire(el, e); return;
  }
  if (!R) {                                       // the brief, before you press go
    el.innerHTML = head + `<div class="fsbody">
      <span class="fgpic big2" data-fpic="${e.id}">${GLYPH[e.g] || GLYPH.run}<i class="fgrain"></i></span>
      <h2 class="fsrun">${esc(presc(e))}</h2>
      <p class="mut">${esc(e.note || '')}</p>
      ${e.open ? '<p class="fgopen">· out on the floor, not on a machine ·</p>' : ''}
      ${lastTxt ? `<p class="fslast">last time · ${e.unit === 'dist' ? fmtClockS(lastTxt.w) : Math.round(lastTxt.secs / 60) + ' min'}${e.best && e.unit === 'dist' ? ' · best ' + fmtClockS(e.best) : ''}</p>` : ''}
      <button class="btn go done" id="fsGo">${e.unit === 'dist' ? 'START THE CLOCK' : 'START'}</button>
      <p class="mut sm">Alerts reach you even in another app.</p></div>`;
    el.querySelector('#fsGo').onclick = () => startRun(e);
    paintPics(el); wire(el, e); return;
  }
  if (!R.ph) {                                    // distance: a stopwatch, you stop it at the line
    const sec = (Date.now() - R.up) / 1000;
    el.innerHTML = head + `<div class="fsbody">
      <small class="fsstep">${(e.km || 1)} KM · FOR TIME</small>
      <div class="frest run"><b id="fsT">${fmtClockS(sec)}</b></div>
      <button class="btn go done" id="fsStop">DONE</button>
      ${e.best ? `<p class="fslast">best · ${fmtClockS(e.best)}</p>` : ''}</div>`;
    el.querySelector('#fsStop').onclick = () => { const sc = Math.max(1, Math.round((Date.now() - R.up) / 1000)); alert3('⚒ ' + e.name, fmtClockS(sc) + ' on the clock.', true); finishRun(e, sc, sc); };
    wire(el, e); return;
  }
  const p = R.ph[R.i], left = R.paused ? R.left : (R.end - Date.now()) / 1000;
  const work = p.k === 'work', go = p.k === 'go';
  el.innerHTML = head + `<div class="fsbody">
    <small class="fsstep">${go ? esc(e.name).toUpperCase() : `ROUND ${p.r} OF ${p.of}`}</small>
    <div class="frest run ${work || go ? 'work' : 'easy'}"><small>${go ? 'KEEP GOING' : work ? 'WORK' : 'REST'}</small>
      <b id="fsT">${fmtClockS(Math.max(0, left))}</b>
      <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="54"/><circle class="fp" cx="60" cy="60" r="54"/></svg></div>
    <div class="row2 fsrunbtns"><button class="btn" id="fsPause">${R.paused ? 'RESUME' : 'PAUSE'}</button><button class="btn" id="fsNext">SKIP ▸</button></div>
    <p class="mut">${esc(e.note || '')}</p></div>`;
  el.querySelector('#fsPause').onclick = () => {
    if (R.paused) { R.end = Date.now() + R.left * 1000; R.paused = 0; } else { R.left = (R.end - Date.now()) / 1000; R.paused = 1; }
    sfx('click'); paintSession();
  };
  el.querySelector('#fsNext').onclick = () => nextPhase(e, true);
  wire(el, e);
}
function wire(el, e) {
  const bk = el.querySelector('#fsBack'); if (bk) bk.onclick = () => { if (S.run && !S.run.done && !confirmDrop()) return; S.cur = null; S.run = null; S.restEnd = 0; paintSession(); };
  const en = el.querySelector('#fsEnd'); if (en) en.onclick = endSession;
}
const confirmDrop = () => true;                   // leaving a run simply abandons it; nothing is logged
function nextPhase(e, skipped) {
  const R = S.run; if (!R) return;
  R.i++;
  if (R.i >= R.ph.length) {
    const total = R.ph.reduce((a, p) => a + p.s, 0);
    alert3('⚒ DONE · ' + e.name, `${e.unit === 'rounds' ? (e.rounds || 5) + ' rounds' : Math.round(total / 60) + ' min'} finished. Back to the floor.`, true);
    return finishRun(e, Math.round(total / 60 * 10) / 10, total);
  }
  const p = R.ph[R.i];
  R.end = Date.now() + p.s * 1000; R.paused = 0;
  if (!skipped) alert3(p.k === 'work' ? `🔥 WORK · round ${p.r} of ${p.of}` : `· REST · ${p.s}s`,
    p.k === 'work' ? `${p.s} seconds. Go.` : `Round ${p.r} done. ${p.of - p.r} to go.`, p.k === 'work');
  else sfx('click');
  paintSession();
}
function finishRun(e, value, secs) {
  S.sets.push({ ex: e.id, w: value, secs, feel: '', t: Date.now() });
  // on a distance piece a faster time is the record
  if (e.unit === 'dist' && secs > 0 && (!e.best || secs < e.best)) {
    X().fex[e.id].best = secs; LW.save(); O.addT('gym', 20, `NEW BEST · ${e.name} ${fmtClockS(secs)}`); LW.toast(`🏆 ${e.name} · ${fmtClockS(secs)}`);
  }
  S.run = null; S.cur = null; sfx('granted'); paintSession();
}

function logSet(e) {
  const top = S.idx === 0;
  const save = feel => {
    S.sets.push({ ex: e.id, w: S.w, feel: feel || '', t: Date.now() });
    if ((e.unit === 'kg' || e.unit === 'pins') && S.w > (e.best || 0)) { X().fex[e.id].best = S.w; LW.save(); O.addT('gym', 20, `NEW PR · ${e.name} ${fmtW(e, S.w)}`); sfx('granted'); LW.toast(`🏆 PR · ${e.name} ${fmtW(e, S.w)}`); }
    S.idx = setsDone(e.id); S.w = null; sfx('tick');
    const lad = ladderFor(e);
    if (S.idx >= (e.sets || 1)) { S.cur = null; S.restEnd = 0; paintSession(); return; }
    S.restEnd = Date.now() + (e.rest || 30) * 1000; S.w = lad[Math.min(S.idx, lad.length - 1)];
    paintSession();
  };
  if (!top || e.unit === 'bw' || e.unit === 'cardio') return save('');
  // only on the top set, and only one tap: this is what drives your progression
  const m = document.createElement('div'); m.className = 'lkmodal fgfeel';
  m.innerHTML = `<div class="lkbox"><h3>How was that top set?</h3><div class="ffrow">
    <button data-f="easy">EASY<small>had more in the tank</small></button>
    <button data-f="solid">SOLID<small>right where it should be</small></button>
    <button data-f="grind">GRIND<small>that was everything</small></button></div></div>`;
  document.body.append(m);
  m.onclick = ev => { const b = ev.target.closest('[data-f]'); if (!b) { if (ev.target === m) { m.remove(); save(''); } return; } m.remove(); save(b.dataset.f); };
}
function tickSession() {
  if (!S || !S.el) return;
  const R = S.run;
  if (R) {
    const t2 = S.el.querySelector('#fsT'); if (!t2) return;
    if (!R.ph) { t2.textContent = fmtClockS((Date.now() - R.up) / 1000); return; }
    if (R.paused) return;
    const p = R.ph[R.i], left = (R.end - Date.now()) / 1000;
    t2.textContent = fmtClockS(Math.max(0, left));
    const ring = S.el.querySelector('.fp'); if (ring) ring.style.strokeDashoffset = (1 - Math.max(0, left) / p.s) * 340;
    // the last three seconds get a tick so you can brace for the switch
    if (left <= 3 && left > 0 && Math.ceil(left) !== R.lastBeep) { R.lastBeep = Math.ceil(left); sfx('tick'); }
    if (left <= 0) nextPhase(e2(S.cur), false);
    return;
  }
  const t = S.el.querySelector('#fsT'); if (!t) return;
  const left = (S.restEnd - Date.now()) / 1000;
  t.textContent = fmtClock(Math.max(0, left));
  const e = ex(S.cur), full = (e && e.rest) || 30, p = S.el.querySelector('.fp');
  if (p) p.style.strokeDashoffset = (1 - Math.max(0, left) / full) * 340;
  if (left <= 0) { S.restEnd = 0; try { navigator.vibrate && navigator.vibrate([260, 120, 260]); } catch (er) {} sfx('granted'); paintSession(); }
}
function endSession() {
  if (!S) return;
  if (!S.sets.length) { closeSession(); return; }
  const mins = Math.max(1, Math.round((Date.now() - S.start) / 60000));
  const id = uid();
  X().fses[id] = { d: today(), day: S.day || '', start: S.start, end: Date.now(), mins, sets: S.sets.slice(), t: Date.now() };
  LW.save();
  // this is the clock-in: OFF-GRID now knows what you trained and for how long
  try { OG().logGym(today(), mins); } catch (e) {}
  const n = S.sets.length; closeSession();
  LW.toast(`⚒ ${n} sets · ${mins} min · clocked in on OFF-GRID`);
  setTimeout(() => LW.toast(sayAny('end')), 2600);
  if (O.onOp('forgehome')) O.open('forgehome');
}
const e2 = id => ex(id) || { name: '', unit: 'rounds' };
function closeSession() {
  if (!S) return; clearInterval(S.tick); keepAlive(false); try { S.lock && S.lock.release(); } catch (e) {}
  S.el.remove(); S = null;
}
(window.LWBACK ||= []).unshift(() => { if (!S) return false; if (S.cur) { S.cur = null; S.restEnd = 0; paintSession(); return true; } endSession(); return true; });

// =====================================================================
// 7 · THE HELL HOUND — bigger, heavier, built for the pit
// =====================================================================
function hound(canvas) {
  if (!canvas || !LW.uw || !LW.uw.gate) return;
  return LW.uw.gate(canvas, { beast: true });
}

LW.pit = { bloodbath, seed, startSession, inForge, ladderFor, prCheck };
}

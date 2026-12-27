// LONEWOLF OS · OVERCLOCK
// Push past the rated speed. Press it when you are flat: it reads your real
// state, you pick ONE target, and it shouts at you about that one thing —
// then opens it. The hype is never generic, because it is built from your data.
{
const LWX = () => LW.ops.X(), O = () => LW.ops, esc = s => LW.esc(String(s == null ? '' : s));
const T = () => LW.today();
const safe = (fn, d) => { try { const v = fn(); return v == null ? d : v; } catch (e) { return d; } };

// ---------------------------------------------------------------------
// 1 · THE SCAN — hard numbers, nothing invented
// ---------------------------------------------------------------------
function scan() {
  const s = {};
  s.streak = safe(() => LW.streak(), 0);
  s.xp = safe(() => LWX().xp, 0);
  s.hour = new Date().getHours();
  s.tasks = safe(() => (LW.og.tasksOn(T()) || []).filter(t => !LW.og.isDone(t, T())), []);
  s.late = s.tasks.filter(t => t.due && t.due < T());
  s.exam = safe(() => (LW.modules() || []).map(m => ({ m, d: LW.examDays(m.id), x: LW.nextExam && LW.nextExam(m.id) }))
    .filter(r => r.d != null && r.d >= 0).sort((a, b) => a.d - b.d)[0], null);
  s.gymToday = safe(() => (LW.ops.sessOn(T()) || []).some(z => (z.tr || z.t) === 'gym'), false);
  s.book = safe(() => Object.entries(LWX().books || {}).map(([id, b]) => Object.assign({ id }, b))
    .filter(b => !b.del && b.furthest > 0 && b.total && b.furthest < b.total)
    .sort((a, b) => (b.t || 0) - (a.t || 0))[0], null);
  s.forge = safe(() => { const F = LWX().fprog || {}, ses = Object.values(LWX().fses || {}).filter(x => !x.del).sort((a, b) => (b.start || 0) - (a.start || 0));
    const last = k => { const ids = (F[k] || {}).ex || []; const z = ses.find(q => (q.sets || []).filter(x => ids.indexOf(x.ex) >= 0).length >= 2); return z ? z.d : null; };
    const ks = ['A', 'B', 'C'].filter(k => F[k] && !F[k].del); if (!ks.length) return null;
    const never = ks.find(k => !last(k)); const k = never || ks.slice().sort((a, b) => last(a) < last(b) ? -1 : 1)[0];
    return { k, name: F[k].name, since: last(k) }; }, null);
  // how hard has today already been? not to stop you — to size the target right
  s.spent = (s.gymToday ? 1 : 0) + (safe(() => LW.ops.todayXP ? (LW.ops.todayXP('uni') > 40 ? 1 : 0) : 0, 0)) + (s.hour >= 21 ? 1 : 0);
  return s;
}

// ---------------------------------------------------------------------
// 2 · TARGETS — real things, each one a door
// ---------------------------------------------------------------------
function targets(s) {
  const out = [];
  if (s.exam) out.push({ k: 'exam', title: s.exam.m.code + ' · ' + ((s.exam.x && s.exam.x.n) || 'exam'),
    line: s.exam.d === 0 ? 'TODAY' : s.exam.d + ' days out', weight: 100 - s.exam.d,
    why: `${s.exam.m.name || s.exam.m.code} ${(s.exam.x && s.exam.x.n) || 'exam'} in ${s.exam.d} days`,
    go: () => { LW.loadModule(s.exam.m.id).then(() => LW.go('intel')).catch(() => LW.go('home')); } });
  if (s.late.length) out.push({ k: 'late', title: LW.esc ? s.late[0].x || 'Overdue task' : 'Overdue task',
    line: s.late.length > 1 ? s.late.length + ' overdue' : 'overdue', weight: 90,
    why: `an overdue task: ${s.late[0].x || 'unnamed'}${s.late.length > 1 ? ` (and ${s.late.length - 1} more behind it)` : ''}`,
    go: () => LW.ops.open('plan') });
  const open = s.tasks.filter(t => !t.due || t.due >= T());
  if (open.length) out.push({ k: 'today', title: open[0].x || 'Today\u2019s list',
    line: open.length + ' still open', weight: 60,
    why: `${open.length} task${open.length > 1 ? 's' : ''} still open today, starting with "${open[0].x || 'unnamed'}"`,
    go: () => LW.ops.open('plan') });
  if (s.forge && !s.gymToday) out.push({ k: 'forge', title: s.forge.name,
    line: s.forge.since ? 'last forged ' + s.forge.since : 'never forged', weight: 55,
    why: `${s.forge.name} in the gym — the split you have left longest`,
    go: () => { try { LW.wiz.setRealm('forge'); } catch (e) { LW.ops.open('oghome'); } } });
  if (s.book) out.push({ k: 'book', title: s.book.title,
    line: `p.${s.book.furthest} of ${s.book.total}`, weight: 30,
    why: `${s.book.title}, page ${s.book.furthest} of ${s.book.total}`,
    go: () => LW.ops.open('library') });
  return out.sort((a, b) => b.weight - a.weight).slice(0, 4);
}

// ---------------------------------------------------------------------
// 3 · THE SHOUT — written for the one thing you picked
// ---------------------------------------------------------------------
const POOL = {
  hard: [t => [`${t} is still standing.`, 'Everything else is noise.', 'Open it. Now.'],
    t => ['You already know what this is.', `${t}. One pass. No negotiating.`, 'Go.'],
    t => ['Stop reading this.', `${t} does not finish itself.`, 'Move.'],
    t => [`Root access granted.`, `Target: ${t}.`, 'Payload is you. Deploy.'],
    t => ['The gap between flat and moving is one action.', `${t}.`, 'Take it.']],
  small: [t => ['Today already took something off you.', `So make ${t} small.`, 'Ten minutes. That is the whole ask.'],
    t => ['You are running low, not running out.', `${t} — smallest version of it.`, 'One step, then decide again.'],
    t => ['Not every run is a sprint.', `${t}, cut down to one piece.`, 'Start there.']]
};
const fallback = (t, s) => (s.spent >= 2 ? POOL.small : POOL.hard)[Math.floor(Math.random() * (s.spent >= 2 ? POOL.small : POOL.hard).length)](t);

function prompt(tg, s) {
  const heavy = s.spent >= 2;
  return `You are a DedSec-style hype partner from Watch Dogs. The operator is called HADES.
Write ${heavy ? '3' : '3 or 4'} VERY short lines that shout at him about ONE specific thing he just chose to do.

THE TARGET: ${tg.why}

HIS STATE RIGHT NOW: ${s.streak}-day streak. ${s.late.length} overdue. ${s.tasks.length} open today. ${s.gymToday ? 'Already trained today.' : 'Has not trained today.'} It is ${s.hour}:00.

VOICE: sharp hacker/system metaphors — ctOS, root access, payload, firewall, blackout, uplink. Second person. Present tense. Commanding.
${heavy ? 'IMPORTANT: he has already spent a lot today. Do NOT pile on pressure and do NOT tell him to rest. Instead make the target SMALLER and sharper — the smallest version of it that still counts.' : 'Full intensity. Like a coach on the last rep.'}

RULES:
- Each line under 12 words. Fragments are good.
- NO clichés: no "you've got this", no "believe in yourself", no "crush it", no "let's go".
- Do not explain, do not advise, do not lecture.
- Last line is a command.
- Return ONLY a JSON array of strings. Nothing else.`;
}

async function shout(tg, s, el) {
  const box = el.querySelector('#ocLines');
  box.innerHTML = '<p class="octyping">uplink…</p>';
  let lines = null;
  try {
    const raw = await LW.gemini.ask(prompt(tg, s), true);
    const j = JSON.parse(String(raw).replace(/^```json\s*|\s*```$/g, ''));
    if (Array.isArray(j) && j.length) lines = j.map(String).slice(0, 4);
  } catch (e) { /* offline, no key, model busy — the pool covers it */ }
  if (!lines) lines = fallback(tg.title, s);
  box.innerHTML = '';
  lines.forEach((ln, i) => {
    const p = document.createElement('p'); p.className = 'ocline'; p.textContent = ln;
    p.style.animationDelay = (i * 0.28) + 's'; box.append(p);
  });
  const go = el.querySelector('#ocGo'); go.hidden = false; go.textContent = '▶ ' + (tg.k === 'forge' ? 'INTO THE PIT' : 'EXECUTE');
  go.onclick = () => { close(); try { tg.go(); } catch (e) {} };
  try { O().sfx('granted'); } catch (e) {}
}

// ---------------------------------------------------------------------
let EL = null;
function close() { if (EL) { EL.remove(); EL = null; } }
function open() {
  if (EL) return close();
  const s = scan(), tg = targets(s);
  const el = document.createElement('div'); el.className = 'ocwrap'; EL = el;
  const bits = [`streak ${s.streak}d`, `${s.tasks.length} open`, s.late.length ? `${s.late.length} overdue` : null,
    s.exam ? `${s.exam.m.code} in ${s.exam.d}d` : null, s.gymToday ? 'trained today' : null].filter(Boolean);
  el.innerHTML = `<div class="ocbox">
    <button class="ocx" id="ocX">✕</button>
    <div class="ochead">◢ OVERCLOCK</div>
    <div class="ocscan">${bits.map(b => `<span>${esc(b)}</span>`).join('')}</div>
    ${tg.length ? `<p class="ocask">PICK ONE. EVERYTHING ELSE GOES QUIET.</p>
      <div class="octargets">${tg.map((t, i) => `<button data-oc="${i}"><b>${esc(t.title)}</b><small>${esc(t.line)}</small></button>`).join('')}</div>`
      : `<p class="ocask">Nothing on the board. Set a target first.</p>`}
    <div id="ocLines"></div>
    <button class="btn go ocgo" id="ocGo" hidden></button></div>`;
  document.body.append(el);
  el.querySelector('#ocX').onclick = close;
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelectorAll('[data-oc]').forEach(b => b.onclick = () => {
    const t = tg[+b.dataset.oc];
    el.querySelector('.octargets').innerHTML = `<div class="oclocked">◢ LOCKED: ${esc(t.title)}</div>`;
    el.querySelector('.ocask').textContent = '';
    try { O().sfx('click'); } catch (e) {}
    shout(t, s, el);
  });
  try { O().sfx('breach'); } catch (e) {}
}
LW.on('ready', () => { const b = document.querySelector('#ocBtn'); if (b) b.onclick = open; });
addEventListener('keydown', e => { if (e.key === 'o' && (e.ctrlKey || e.metaKey) && e.shiftKey) { e.preventDefault(); open(); } });
LW.overclock = { open, close, scan, targets };
}

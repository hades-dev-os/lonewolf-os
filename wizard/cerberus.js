// LONEWOLF OS · CERBERUS (v5.0): the third head. Typed, not spoken.
// 🐺 button → quick console over whatever you're doing (knows your context).  ⤢ → the full CERBERUS page.
// Brain, part 1 (here, in the app, works offline): its own command router + the circuit engine + the parts bay.
// Brain, part 2 (your laptop, next phase): the local model + hands (Word, apps, Spotify, WhatsApp). Anything the
// router can't do yet is queued for it, never sent to an outside AI.
{
const $ = s => document.querySelector(s), O = LW.ops, X = () => O.X(), esc = s => LW.esc(s), sfx = n => O.sfx(n);
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const today = () => LW.today(), live = k => O.live(X()[k] || {}).map(([id, v]) => Object.assign({ id }, v));
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

// ---------------------------------------------------------------- two worlds: UNI and OFF-GRID each have their own console, circuits and queue (the parts bay is shared: one physical box)
const world = () => (LW.og && LW.og.side() === 'og' ? 'og' : 'uni');
const inWorld = c => (c.world || 'og') === world();

// ---------------------------------------------------------------- active project: the Workshop build Cerberus is working on (this device, OFF-GRID only)
const projId = () => { if (world() !== 'og') return null; const id = local.get('lw-cb-proj'), p = id && X().shop && X().shop[id]; return p && !p.del && !p.archived ? id : null; };
const projName = id => (X().shop[id] || {}).name || 'build';
function project(id, announce) {
  local.set('lw-cb-proj', id || '');
  if (!id) { if (announce) say('Project closed. New designs stay loose until you save them.', 'cw'); return paintHead(); }
  const cs = O.live(X().circuits || {}).filter(([, c]) => c.build === id).sort((a, b) => b[1].t - a[1].t);
  if (announce) { if (!$('.cbquick') && !$('.cbfull')) open('quick'); say(`🔧 Working on <b>${esc(projName(id))}</b>. Everything you design or change now goes into this build.${cs.length ? `<br>Its circuits: ${cs.map(([cid, c]) => `<button class="btn sm" data-cbopen="${cid}">⚡ ${esc(c.name)}</button>`).join(' ')}` : '<br>No circuit yet: say <span class="cbk">design</span> esp8266 + …'}<br><span class="mut">Say <span class="cbk">stop project</span> to unlink.</span>`); }
  paintHead();
}
function paintHead() { const c = context(); document.querySelectorAll('.cbctx').forEach(h => { h.textContent = ctxLine(c); }); }
// link a design to its build, and count the work as a build day
function linkBuild(d, auto) {
  if (!d) return; let bid = d.build && X().shop[d.build] && !X().shop[d.build].del ? d.build : projId();
  if (!bid && auto && world() === 'og') { bid = LW.shop.make(d.name || 'New build'); project(bid); LW.toast('New Workshop build: ' + (d.name || 'New build')); }
  if (!bid) return; d.build = bid; if (d.id && X().circuits[d.id]) X().circuits[d.id].build = bid; LW.shop.touch(bid);
}

// ---------------------------------------------------------------- context: what you're doing right now
function context() {
  const side = LW.og ? LW.og.side() : 'uni', v = $('.view.on'), view = v ? v.id.slice(2) : '', page = view === 'op' && O.CUR ? O.CUR.id : null;
  const c = { side, view, page, title: page ? ($('#opTitle') || {}).textContent : view };
  if (side === 'uni' && LW.MOD) c.module = { id: LW.MOD.id, code: LW.MOD.code, name: LW.MOD.name };
  const bid = projId(); if (bid) c.build = { id: bid, name: projName(bid) };
  if (LW.reader && LW.reader.state) c.book = LW.reader.state;
  return c;
}
const ctxLine = c => (c.side === 'og' ? `${document.documentElement.classList.contains('wiz') ? '🜍 WIZARD' : '☣ OFF-GRID'}${c.title ? ' · ' + c.title : ''}` : `🟣 UNI${c.module ? ' · ' + c.module.code : ''}${c.title && c.title !== c.view ? ' · ' + c.title : ''}`) + (c.build ? ' · 🔧 ' + c.build.name : '');

// ---------------------------------------------------------------- the log (this device; the queue syncs)
const LOGS = { og: [], uni: [] }, LG = () => LOGS[world()]; let logHost = null;
function say(html, cls = 'cb') { LG().push({ html, cls, t: Date.now() }); if (LG().length > 120) LG().shift(); paintLog(); }
function paintLog() { document.querySelectorAll('.cblog').forEach(h => { h.innerHTML = LG().map(l => `<div class="${l.cls}">${l.html}</div>`).join(''); h.scrollTop = h.scrollHeight; }); }
const HELP = `<b>I understand:</b>
<span class="cbk">design</span> esp8266 + 2 dc motors + l298n + 4 channel relay <i>(any mix, any board: esp8266, esp32, uno)</i>
<span class="cbk">parts</span> open the parts bay · <span class="cbk">add part</span> PIR sensor
<span class="cbk">task</span> buy jumper wires tomorrow · <span class="cbk">task</span> OOAD practical friday
<span class="cbk">tick</span> water · <span class="cbk">gym</span> 60 · <span class="cbk">drop</span> idea text · <span class="cbk">sprint</span>
<span class="cbk">status</span> what's left today · <span class="cbk">open</span> plan / habits / workshop / read…
<span class="cbk">designs</span> your saved circuits · <span class="cbk">clear</span>
<span class="cbk">work on</span> RC car <i>(a Workshop build; new name = new build)</i> · <span class="cbk">projects</span> · <span class="cbk">stop project</span>
Anything else is queued for my core on your laptop (phase 2).
<b>🜍 Wizard:</b> <span class="cbk">brew</span> black blood · <span class="cbk">recipe</span> silverbane · <span class="cbk">stock</span> · <span class="cbk">out of</span> ginger · <span class="cbk">got</span> ginger · <span class="cbk">flora</span> your question · <span class="cbk">rank</span>`;

// ---------------------------------------------------------------- the router: your own rules, no outside AI
const PAGES = { plan: 'plan', habits: 'oghabits', habit: 'oghabits', gym: 'body', body: 'body', read: 'library', library: 'library', books: 'library', write: 'novel', writing: 'novel', novel: 'novel', workshop: 'shop', shop: 'shop', builds: 'shop', drop: 'drop', drops: 'drop', 'dead drop': 'drop', base: 'oghome', home: 'oghome', wrapped: 'ogwrap', notifications: 'ognotify', radio: 'radio', grimoire: 'grimoire', recipes: 'grimoire', apothecary: 'apoth', shelf: 'apoth', ingredients: 'apoth', journal: 'journal', 'field journal': 'journal', flora: 'wizhome', hollow: 'wizhome', hall: 'wizhome', wizard: 'wizhome', cerberus: 'cerberus', console: 'cerberus' };
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
function whenOf(s) { const T = today(), og = LW.og; let m;
  if (/\btoday|tonight\b/.test(s)) return T; if (/\btomorrow\b/.test(s)) return og.addDays(T, 1);
  if ((m = s.match(/\bin (\d+) days?\b/))) return og.addDays(T, +m[1]);
  for (let i = 0; i < 7; i++) if (new RegExp('\\b(next )?' + DAYS[i] + '\\b').test(s)) { let d = og.addDays(T, 1); while (og.wd(d) !== i) d = og.addDays(d, 1); return d; }
  if ((m = s.match(/\b(\d{4}-\d{2}-\d{2})\b/))) return m[1]; return ''; }
const strip = s => s.replace(/\b(today|tonight|tomorrow|next week|in \d+ days?|on|next|this)\b/g, '').replace(new RegExp('\\b(' + DAYS.join('|') + ')\\b', 'g'), '').replace(/\s+/g, ' ').trim();
async function run(raw, from) {
  let s = String(raw || '').trim(); if (!s) return;
  s = s.replace(/^(hey |ok |yo )?(cerby|cerberus)[,:!\s]*/i, '').trim(); const low = s.toLowerCase(), ctx = context();
  say(`<span class="cbp">cerby&gt;</span> ${esc(s)}`, 'cu');
  local.set('lw-cb-last', s);
  let m;
  if (!low || /^(help|\?|commands|what can you do)/.test(low)) return say(HELP.replace(/\n/g, '<br>'));
  if (/^clear$/.test(low)) { LG().length = 0; return paintLog(); }
  if (/^(stop|close|leave|exit|no) project$/.test(low)) return project(null, true);
  { const w = LW.cbWiz && LW.cbWiz(s, low); if (w) return typeof w === 'string' ? say(w) : undefined; }   // wizard realm commands (wizard/wizard.js)
  const pm = low.match(/^(?:work on|project|open project|continue)\s+(?:the\s+|my\s+)?(.+)$/);
  if (pm || /^projects?$/.test(low)) {
    const all = LW.shop.builds();
    if (!pm) return say(`${projId() ? `Working on <b>${esc(projName(projId()))}</b>. ` : 'No project open. '}Your builds: ${all.map(b => `<button class="btn sm" data-cbproj="${b.id}">${esc(b.name)}</button>`).join(' ') || 'none yet'}<br><span class="mut">Say <span class="cbk">work on</span> name (a new name makes a new build).</span>`);
    const w = pm[1].trim(), hit = all.find(b => b.name.toLowerCase() === w) || all.find(b => b.name.toLowerCase().includes(w) || w.includes(b.name.toLowerCase()));
    return project(hit ? hit.id : LW.shop.make(s.trim().slice(s.trim().length - w.length)), true);
  }
  if (/^(designs|circuits|my circuits|saved)/.test(low)) { open('full'); TAB = 'designs'; return paintFull(); }
  if (/^(parts|parts bay|my parts|library of parts)$/.test(low)) { open('full'); TAB = 'parts'; return paintFull(); }
  if ((m = low.match(/^(?:add|new) part\s*(.*)$/))) { partEdit(null, m[1] ? s.slice(s.toLowerCase().indexOf(m[1])) : ''); return say('Part editor open. Name it, list its pins, save: I\'ll use it in every design from now on.'); }
  // follow-ups change the circuit you already have (instead of starting a new one)
  if (CUR && /^(undo|go back|previous( version)?)$/.test(low)) { if (!HIST.length) return say('Nothing to undo.', 'cw'); CUR = HIST.pop(); say('↩ Back to the previous version.'); return view(CUR); }
  const RCW = /\b(wireless|remote|rc|r\/c|radio|controller|control it|another (nodemcu|esp8266|esp32|esp|board)|second (nodemcu|esp8266|esp32|esp|board)|esp-?now|rc car|remote control)\b/;
  if (RCW.test(low) && (CUR || /\b(car|rc|robot)\b/.test(low)) && !/^(task|todo|remind)/.test(low)) return rcCmd(s, ctx);
  if (CUR && !/^(design|new (circuit|design)|start over|from scratch)\b/.test(low) && !/^(task|todo|remind|tick|gym|drop|note|idea|open|status)\b/.test(low)) { const done = editCmd(s); if (done) return; }
  if (/^(design|circuit|wire|build|connect|make|draw|show|new (circuit|design))\b|\b(esp8266|esp32|nodemcu|arduino|uno|l298n|relay|breadboard)\b/.test(low) && !/^(task|todo|remind)/.test(low)) return designCmd(s, ctx);
  if ((m = low.match(/^(?:task|todo|remind me to|remind me|add (?:a )?task)\s+(.+)/) || low.match(/^(?:add\s+)?(.+?)\s+(?:to|in) (?:my )?(?:plan|tasks|to-?do( list)?)$/))) {
    const due = whenOf(m[1]), title = strip(s.slice(s.toLowerCase().indexOf(m[1]))).replace(/\b(to (my )?plan|in (my )?plan)\b/i, '').trim();
    const side = /\b(uni|module|assignment|practical|exam|revise|revision|lecture|tutorial)\b/.test(low) || (ctx.side === 'uni' && !/\b(gym|read|write|build)\b/.test(low)) ? 'uni' : 'og';
    const id = LW.og.addTask({ title: title.charAt(0).toUpperCase() + title.slice(1), side, tr: side === 'uni' ? 'uni' : (/gym|train/.test(low) ? 'gym' : /read/.test(low) ? 'read' : /write/.test(low) ? 'write' : 'life'), due });
    LW.og.refresh(); return say(`✓ Task added to <b>${side === 'uni' ? '🟣 UNI' : '☣ OFF-GRID'}</b>${due ? ' for <b>' + LW.og.nice(due) + '</b>' : ' (backlog)'}: ${esc(title)}`);
  }
  if ((m = low.match(/^(?:tick|done|did|check)\s+(.+)/))) { const T = today(), hs = LW.og.habitsFor(T, LW.og.side()), q = m[1].replace(/^(my|the)\s+/, '');
    const h = hs.find(h => h.name.toLowerCase().includes(q)) || hs.find(h => q.split(' ').some(w => w.length > 2 && h.name.toLowerCase().includes(w)));
    if (!h) return say(`No habit matches "${esc(q)}". You have: ${hs.map(h => esc(h.name)).join(', ')}`, 'cw');
    if (LW.og.hState(h, T).done) return say(`${esc(h.name)} is already ✓ today.`);
    LW.og.hTap(h.id, T); return say(`✓ ${esc(h.name)} ticked.`); }
  if ((m = low.match(/^gym\s*(\d+)?/))) { const n = +(m[1] || 0); if (!n) { LW.og.askGym(today()); return say('How long? Pick it in the box.'); } LW.og.logGym(today(), n); return say(`💪 Logged ${n} min of ${esc((LW.og.split()[LW.og.wd(today())] || 'training'))}.`); }
  if ((m = s.match(/^(?:drop|note|idea)\s+([\s\S]+)/i))) { X().drops[O.uid()] = { text: m[1], k: 'idea', ctx: Object.assign({ doing: 'talking to Cerberus · ' + ctxLine(ctx) }, { side: ctx.side, t: Date.now() }), t: Date.now() }; LW.save(); return say('◆ Dropped.'); }
  if (/^(sprint|write sprint|write)$/.test(low)) { close(); LW.ogx.sprint(); return; }
  if (/^(status|what'?s left|left|today|report)/.test(low)) return status();
  if ((m = low.match(/^(?:open|go to|goto|show me)\s+(.+)/)) && PAGES[m[1].trim()]) { const pg = PAGES[m[1].trim()]; if (!['radio'].includes(pg) && LW.og.side() !== 'og' && /^og|plan|body|novel|shop|drop/.test(pg)) LW.og.setSide('og', false); close(); O.open(pg); return; }
  // anything else: queued for the laptop core (phase 2), with the context
  const id = O.uid(); X().cq[id] = { text: s, ctx, world: world(), st: 'queued', t: Date.now() }; LW.save();
  say(`⏳ Queued for my core on your laptop: I'll do it there when it's online (phase 2). <span class="mut">For now I handle: design, parts, task, tick, gym, drop, status, open.</span>`, 'cw');
}
function status() {
  const T = today(), og = LW.og, hs = og.habitsFor(T, 'og').filter(h => og.hState(h, T).sched && !og.hState(h, T).excused), left = hs.filter(h => !og.hState(h, T).done), ts = og.tasksOn(T, 'og').filter(t => !og.isDone(t, T)), tu = og.tasksOn(T, 'uni').filter(t => !og.isDone(t, T));
  say(`<b>${og.nice(T)}</b> · integrity <b>${og.integrity()}%</b><br>${left.length ? `⏳ ${left.length} habits left: ${left.map(h => esc(h.name)).join(', ')}` : '✓ every habit ticked'}<br>${ts.length ? `☣ ${ts.length} OFF-GRID tasks: ${ts.slice(0, 4).map(t => esc(t.title)).join(' · ')}` : '☣ no OFF-GRID tasks left'}${tu.length ? `<br>🟣 ${tu.length} UNI tasks: ${tu.slice(0, 3).map(t => esc(t.title)).join(' · ')}` : ''}`);
}

// ---------------------------------------------------------------- circuits
let CUR = null, HIST = [];  // the design on screen (a single circuit, or a wireless system {car, remote})
const partsLine = d => d.parts.filter(p => !['board', 'breadboard'].includes(p.type)).map(p => esc(p.name)).join(', ');
function editCmd(s) {
  const sys = CUR.system ? CUR : null, low = s.toLowerCase();
  // which half of a wireless system? said explicitly, else the one on screen, else whichever the change fits
  let order = ['car'];
  if (sys) { const said = /\b(remote|controller|transmitter)\b/.test(low) ? 'remote' : /\b(car|receiver)\b/.test(low) ? 'car' : null; const open = $('.cview') ? SUB : 'car'; order = said ? [said] : [open, open === 'car' ? 'remote' : 'car']; }
  let which = null, base = null, e = null;
  for (const w of order) { const b = sys ? sys[w] : CUR, r = LW.circuit.edit(b, s); if (r) { which = w; base = b; e = r; break; } }
  if (!e) {
    const rm = low.match(/\b(remove|delete|drop|without|get rid of|take out|take off)\b(.*)/);
    if (rm) { const named = Object.keys(LW.circuit.parse(rm[2]).items).filter(k => LW.circuit.allParts()[k]); if (named.length) { say(`There's no ${named.map(k => esc(LW.circuit.allParts()[k].name)).join(' or ')} in ${sys ? 'the car or the remote' : 'this design'}, so nothing changed.`, 'cw'); return true; } }
    return false;
  }
  HIST.push(CUR); if (HIST.length > 20) HIST.shift();
  const nd = LW.circuit.redesign(e.q); nd.name = base.name; nd.role = base.role;
  if (nd.role === 'remote') LW.circuit.dressRemote(nd); else if (nd.role === 'car') LW.circuit.dressCar(nd);
  if (sys) { const ns = Object.assign({}, sys); if (which === 'car' && e.q.board !== sys.car.q.board) { const r = LW.circuit.rc(e.q, sys.joy); Object.assign(ns, r); } else ns[which] = nd; ns.id = sys.id; ns.name = sys.name; ns.joy = sys.joy; ns.build = sys.build; CUR = ns; }
  else { nd.id = CUR.id; nd.name = CUR.name; nd.build = CUR.build; CUR = nd; }
  const d = sys ? CUR[which] : CUR, dw = d.wires.length - base.wires.length;
  say(`✓ Updated${sys ? ' the ' + which : ''}: ${e.said.map(esc).join(' · ')}<br><span class="mut">${partsLine(d)} · ${d.wires.length} wires (${dw >= 0 ? '+' : ''}${dw})${d.warns.length ? ` · <span class="cbwarn">${d.warns.length} warnings</span>` : ''}. Say <span class="cbk">undo</span> to go back.</span> <button class="btn sm go" data-cbview>▶ Open in 3D</button>`);
  if (CUR.id) saveDesign(CUR); linkBuild(CUR); if ($('.cview')) view(CUR, which); return true;
}
function rcCmd(s, ctx) {
  const low = s.toLowerCase(), joy = /joystick|thumbstick/.test(low);
  let carQ = CUR ? (CUR.system ? CUR.car.q : CUR.q) : null;
  if (!carQ) { const b = LW.circuit.parse(s); carQ = { board: b.board || 'esp8266', bread: b.bread, items: Object.assign({ dcmotor: { n: 2 } }, b.items), text: s }; }
  if (/esp32/.test(low)) carQ = Object.assign({}, carQ, { board: 'esp32' });
  if (CUR) HIST.push(CUR);
  const was = CUR, sys = LW.circuit.rc(carQ, joy); sys.name = was && was.name ? was.name.replace(/( \(wireless\))?$/, ' (wireless)') : (ctx.build ? ctx.build.name : 'Wireless RC car'); sys.joy = joy; sys.id = was && was.id; sys.build = (was && was.build) || (ctx.build && ctx.build.id); CUR = sys; if (sys.build) { saveDesign(sys); linkBuild(sys); }
  say(`📡 Made it wireless: <b>${esc(sys.car.name)}</b> (${partsLine(sys.car)}) + <b>${esc(sys.remote.name)}</b> (${partsLine(sys.remote)}). They talk over ESP-NOW, no router needed. Both sketches are in the Code tab.${joy && sys.board !== 'esp32' ? '<br><span class="cbwarn">ESP8266 has one analog pin, so the joystick became 4 buttons + a speed knob. Say "use esp32" for a joystick.</span>' : ''} <button class="btn sm go" data-cbview>▶ Open in 3D</button>`);
  view(sys, 'car');
}
function designCmd(s, ctx) {
  if (CUR) HIST.push(CUR);
  const d = LW.circuit.build(s.replace(/^(design|circuit|wire|build|connect|make|draw|show)( me)?( an?(?=\s))?\s*/i, ''), { board: local.get('lw-cb-board') || undefined });
  const nParts = d.parts.length - 2;
  if (!nParts) return say('Tell me what to connect, e.g. <span class="cbk">design esp8266 + led + button</span>. Parts I know: ' + Object.values(LW.circuit.allParts()).map(p => esc(p.name)).join(', ') + '. Missing one? <span class="cbk">add part</span> …', 'cw');
  if (ctx.build) { d.build = ctx.build.id; d.name = projName(d.build); saveDesign(d); linkBuild(d); }
  CUR = d; say(`⚡ Designed${d.build ? ` for <b>${esc(projName(d.build))}</b>` : ''}: <b>${esc(LW.circuit.BOARDS[d.board].short)}</b> + ${d.parts.filter(p => !['board', 'breadboard'].includes(p.type)).map(p => esc(p.name)).join(', ')} · ${d.wires.length} wires${d.warns.length ? ` · <span class="cbwarn">${d.warns.length} warning${d.warns.length > 1 ? 's' : ''}</span>` : ''} <button class="btn sm go" data-cbview>▶ Open in 3D</button>`);
  view(d);
}
function saveDesign(d, name) { const id = d.id || O.uid(); d.id = id; if (name) d.name = name; const base = d.system ? d.car : d; X().circuits[id] = { name: d.name || clip(base.text || d.text || 'Circuit', 60), text: base.q ? base.q.text : d.text, q: base.q, system: d.system ? 1 : 0, joy: d.joy ? 1 : 0, remoteQ: d.system ? d.remote.q : null, board: base.board, bread: base.bread, power: base.power, build: d.build || null, world: (X().circuits[id] && X().circuits[id].world) || world(), t: Date.now() }; LW.save(); return id; }
function rebuild(c) {
  if (c.system && c.q) { const sys = LW.circuit.rc(c.q, c.joy); if (c.remoteQ) { const r = LW.circuit.redesign(c.remoteQ); r.role = 'remote'; r.name = sys.remote.name; sys.remote = LW.circuit.dressRemote(r); } sys.id = c.id; sys.name = c.name; sys.build = c.build; sys.joy = c.joy; return sys; }
  const d = c.q ? LW.circuit.redesign(c.q) : LW.circuit.build(c.text, { board: c.board, bread: c.bread, power: c.power }); d.id = c.id; d.name = c.name; d.build = c.build; return d; }
// the circuit viewer: 3D + panels (parts · wiring · best way · code)
let V = null, VT = 'wiring', SUB = 'car', BUILD = -1;
// the circuit viewer: 3D + panels. x = one circuit, or a wireless system {car, remote}
async function view(x, sub) {
  closeView(); CUR = x; const sys = x.system ? x : null; if (sub) SUB = sub; if (sys && !sys[SUB]) SUB = 'car';
  const d = sys ? sys[SUB] : x, B = LW.circuit.BOARDS[d.board], el = document.createElement('div'); el.className = 'cview'; BUILD = -1;
  const doneKey = 'lw-cvw-' + (x.id || 'tmp') + (sys ? '-' + SUB : '');
  el.innerHTML = `<div class="cvh"><button class="btn sm" id="cvX">✕</button><b>⚡ ${esc(x.name || clip(d.q ? d.q.text : d.text || 'Circuit', 50))}</b>${sys ? `<div class="chips cvsub" style="margin:0">${[['car', '🚗 ' + sys.car.name], ['remote', '🎮 ' + sys.remote.name]].map(([k, l]) => `<button class="chip${SUB === k ? ' on' : ''}" data-cvsub="${k}">${esc(l)}</button>`).join('')}</div>` : ''}<span class="mut">${esc(B.name)} · ${esc(LW.circuit.BREAD[d.bread].name)} · power: ${d.power === 'usb' ? 'USB' : d.power === 'battery' ? 'battery only' : 'USB + battery'}</span><span class="sp"></span>
      <div class="chips cvopts" style="margin:0"><select class="sel" id="cvBoard">${Object.entries(LW.circuit.BOARDS).map(([k, b]) => `<option value="${k}"${k === d.board ? ' selected' : ''}>${esc(b.short)}</option>`).join('')}</select><select class="sel" id="cvBread">${Object.entries(LW.circuit.BREAD).map(([k, b]) => `<option value="${k}"${k === d.bread ? ' selected' : ''}>${esc(b.name.replace(/ breadboard/, ''))}</option>`).join('')}</select><select class="sel" id="cvPow"><option value="usb"${d.power === 'usb' ? ' selected' : ''}>USB</option><option value="usb+bat"${d.power === 'usb+bat' ? ' selected' : ''}>USB + battery</option><option value="battery"${d.power === 'battery' ? ' selected' : ''}>Battery only</option></select></div>
      <button class="btn sm go" id="cvSave">${x.id ? '✓ Saved' : '💾 Save'}</button></div>
    <div class="cvb"><div class="cv3" id="cv3"><div class="cvload">Building the 3D view…</div>
      <div class="cvtools"><button class="chip" data-cvm="build">🔧 Build along</button><button class="chip" data-cvm="sim">▶ Simulate</button><button class="chip" data-cvm="flow">⚡ Current</button><button class="chip" data-cvm="bp">Blueprint</button><button class="chip" data-cvm="ex">Explode</button><button class="chip on" data-cvm="lb">Labels</button><button class="chip" data-cvv="iso">3D</button><button class="chip" data-cvv="top">Top</button><button class="chip" data-cvv="front">Front</button><button class="chip" data-cvv="reset" title="Put moved parts back">↺ Layout</button></div>
      <div class="cvpick" id="cvPick" hidden></div><div class="cvstep" id="cvStep" hidden></div>
      <p class="cvhint">Drag empty space to orbit · drag a module to move it · scroll/pinch to zoom · tap a part or wire${'ontouchstart' in window ? '' : ' · ←/→ build steps'}</p></div>
      <div class="cvside"><div class="cvask"><span class="cbp">cerby&gt;</span><input id="cvAsk" autocomplete="off" spellcheck="false" placeholder="change it: battery powers the board · add a relay · make it wireless · undo"></div><div class="chips" id="cvTabs" style="margin:0 0 8px">${[['wiring', 'Wiring'], ['best', 'Best way'], ['code', 'Code'], ['bom', 'Parts']].map(([k, l]) => `<button class="chip${VT === k ? ' on' : ''}" data-cvt="${k}">${l}${k === 'best' && d.warns.length ? ` <b class="cbwarn">${d.warns.length}</b>` : ''}</button>`).join('')}</div><div id="cvPanel"></div></div></div>`;
  document.body.append(el); sfx('deploy');
  const done = () => (local.get(doneKey) || '').split(',').filter(Boolean);
  const paint = () => { const P = el.querySelector('#cvPanel');
    if (VT === 'wiring') { const dn = done(); P.innerHTML = `<p class="mut">${dn.length}/${d.wires.length} placed. Tick each wire as you go, tap a row to see it, or use 🔧 Build along.</p><div class="cvwl">${d.wires.map((w, i) => `<label class="cvw${dn.includes(String(i)) ? ' ok' : ''}${i === BUILD ? ' now' : ''}" data-cvwi="${i}"><input type="checkbox" ${dn.includes(String(i)) ? 'checked' : ''} data-cvwc="${i}"><i style="background:${w.color}"></i><span>${esc(w.label)}</span><small>${w.kind === 'lead' ? 'lead' : w.kind === 'cable' ? 'cable' : w.kind}</small></label>`).join('')}</div>
        <h4>PINS USED</h4><div class="cvpins">${d.req.filter(r => r.pin).map(r => `<div><b>${esc(r.pin)}</b><span>${esc(r.label)}</span><small>${r.role}</small></div>`).join('')}</div>`; }
    if (VT === 'best') P.innerHTML = `${d.warns.length ? `<h4>⚠ CHECK THESE</h4>${d.warns.map(w => `<p class="cvwarn">${esc(w)}</p>`).join('')}` : '<p class="cvok">✓ No electrical problems found.</p>'}<h4>💡 BEST WAY TO BUILD IT</h4>${d.notes.map(n => `<p class="cvnote">${esc(n)}</p>`).join('')}<h4>🔧 BUILD ORDER</h4><ol class="cvsteps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
    if (VT === 'code') { const c = sys ? LW.circuit.rcCode(sys, SUB) : LW.circuit.code(d), fn = (x.name || 'cerberus_circuit').replace(/[^\w-]+/g, '_') + (sys ? '_' + SUB : '') + '.ino';
      P.innerHTML = `${sys ? `<p class="mut">${SUB === 'car' ? 'Flash this first. Open Serial Monitor (115200) and copy the "CAR MAC" line.' : 'Paste the car\'s MAC into CAR_MAC, then flash.'}</p>` : ''}<div class="row2"><button class="btn sm go" id="cvCp">📋 Copy sketch</button><button class="btn sm" id="cvDl">⬇ ${esc(fn)}</button></div><pre class="cvcode">${esc(c)}</pre>`;
      P.querySelector('#cvCp').onclick = () => navigator.clipboard.writeText(c).then(() => LW.toast('Sketch copied. Paste it into Arduino IDE')); P.querySelector('#cvDl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([c], { type: 'text/plain' })); a.download = fn; a.click(); }; }
    if (VT === 'bom') { const bom = sys ? Object.entries([sys.car.bom, sys.remote.bom].reduce((a, b) => { Object.entries(b).forEach(([k, n]) => { a[k] = (a[k] || 0) + n; }); return a; }, {})) : Object.entries(d.bom);
      P.innerHTML = `<h4>WHAT YOU NEED${sys ? ' (car + remote)' : ''}</h4><div class="cvbom">${bom.map(([k, n]) => `<div><span>${esc(k)}</span><b>× ${n}</b></div>`).join('')}</div><h4>WHAT EACH PART DOES${sys ? ' · ' + (SUB === 'car' ? 'CAR' : 'REMOTE') : ''}</h4><div class="cvpurl">${d.parts.filter(p => p.purpose).map(p => `<button data-cvpp="${p.id}"><b>${esc(p.name)}</b><span>${esc(p.purpose)}</span></button>`).join('')}</div>${LW.shop ? `<h4>WORKSHOP</h4><select class="sel" id="cvBuild"><option value="">Attach to a build…</option>${LW.shop.builds().map(b => `<option value="${b.id}"${b.id === x.build ? ' selected' : ''}>${esc(b.name)}</option>`).join('')}<option value="+">＋ New build from this circuit</option></select>` : ''}`;
      const sb = P.querySelector('#cvBuild'); if (sb) sb.onchange = () => { let bid = sb.value; if (!bid) return; if (bid === '+') { bid = O.uid(); X().shop[bid] = { name: x.name || clip(d.q ? d.q.text : '', 50), stage: 'idea', next: 'Wire it up (circuit ready in Cerberus)', ms: [], days: {}, t: Date.now(), u: Date.now() }; } x.build = bid; saveDesign(x); LW.toast('Circuit attached to the build'); paint(); }; }
  };
  paint();
  el.querySelector('#cvTabs').onclick = e => { const b = e.target.closest('[data-cvt]'); if (!b) return; VT = b.dataset.cvt; el.querySelectorAll('#cvTabs .chip').forEach(c => c.classList.toggle('on', c === b)); paint(); };
  const tick = (i, on) => { const s2 = new Set(done()); on ? s2.add(String(i)) : s2.delete(String(i)); local.set(doneKey, [...s2].join(',')); };
  el.querySelector('#cvPanel').addEventListener('change', e => { const c = e.target.closest('[data-cvwc]'); if (!c) return; tick(c.dataset.cvwc, c.checked); c.closest('.cvw').classList.toggle('ok', c.checked); });
  el.querySelector('#cvPanel').addEventListener('click', e => { const pp = e.target.closest('[data-cvpp]'); if (pp && V) return V.focusPart(pp.dataset.cvpp); const r = e.target.closest('[data-cvwi]'); if (r && !e.target.matches('input') && V) V.focusWire(+r.dataset.cvwi, true); });
  el.querySelector('#cvX').onclick = closeView;
  const sw = el.querySelector('.cvsub'); if (sw) sw.onclick = e => { const b = e.target.closest('[data-cvsub]'); if (b && b.dataset.cvsub !== SUB) view(x, b.dataset.cvsub); };
  el.querySelector('#cvSave').onclick = async () => { const n = await askName(x.name || clip(d.q ? d.q.text : d.text || 'Circuit', 50)); if (n == null) return; x.name = n.trim() || x.name; saveDesign(x, x.name); linkBuild(x, true); saveDesign(x); el.querySelector('#cvSave').textContent = '✓ Saved'; LW.toast('Saved · in Workshop: ' + projName(x.build)); if (TAB === 'designs') paintFull(); };
  // the dropdowns edit the circuit (and keep the history for undo)
  const redo = () => { const q = JSON.parse(JSON.stringify(d.q)); q.board = el.querySelector('#cvBoard').value; q.bread = el.querySelector('#cvBread').value; q.items.power = el.querySelector('#cvPow').value; HIST.push(x);
    if (sys) { const ns = SUB === 'car' ? LW.circuit.rc(q, sys.joy) : Object.assign({}, sys, { remote: Object.assign(LW.circuit.redesign(q), { role: 'remote', name: sys.remote.name }) }); ns.id = sys.id; ns.name = sys.name; ns.joy = sys.joy; if (SUB === 'remote') ns.remote.req.forEach((r, i) => { const o = sys.remote.req[i]; if (o) r.label = o.label; }); if (ns.id) saveDesign(ns); view(ns, SUB); }
    else { const nd = LW.circuit.redesign(q); nd.id = x.id; nd.name = x.name; nd.build = x.build; if (nd.id) saveDesign(nd); view(nd); } };
  ['#cvBoard', '#cvBread', '#cvPow'].forEach(q => el.querySelector(q).onchange = redo);
  // talk to it right here
  const ask = el.querySelector('#cvAsk'); ask.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && ask.value.trim()) { const v = ask.value; ask.value = ''; run(v, 'view'); const last = LG()[LG().length - 1]; if (last && !$('.cview .cvask')) return; if (last) LW.toast(last.html.replace(/<[^>]+>/g, '').slice(0, 140)); } };
  // build-along: one wire at a time, camera follows
  const stepBox = el.querySelector('#cvStep');
  const step = i => { BUILD = Math.max(0, Math.min(d.wires.length - 1, i)); const w = d.wires[BUILD]; V && V.focusWire(BUILD, true); stepBox.hidden = false;
    stepBox.innerHTML = `<small>WIRE ${BUILD + 1} / ${d.wires.length}</small><b><i style="background:${w.color}"></i>${esc(w.label)}</b><span class="mut">${w.kind === 'MF' ? 'male–female jumper' : w.kind === 'FF' ? 'female–female jumper' : w.kind === 'MM' ? 'male–male jumper' : w.kind === 'lead' ? 'the part\'s own leads' : 'plug the cable in'}</span><div class="row2"><button class="btn sm" data-bs="-1">◂ Back</button><button class="btn sm go" data-bs="ok">✓ Placed · next</button><button class="btn sm" data-bs="1">Skip ▸</button><button class="btn sm" data-bs="x">✕</button></div>`;
    if (VT === 'wiring') paint(); };
  stepBox.onclick = e => { const b = e.target.closest('[data-bs]'); if (!b) return; const k = b.dataset.bs; if (k === 'x') { stepBox.hidden = true; BUILD = -1; el.querySelector('[data-cvm=build]').classList.remove('on'); V && V.clear(); paint(); return; } if (k === 'ok') { tick(BUILD, true); if (BUILD >= d.wires.length - 1) { stepBox.innerHTML = '<b>✓ Every wire placed.</b><span class="mut">Plug in USB and upload the sketch (Code tab).</span>'; sfx('rankup'); V && V.clear(); paint(); setTimeout(() => { stepBox.hidden = true; }, 3500); return; } step(BUILD + 1); sfx('tick'); return; } step(BUILD + +k); };
  el.addEventListener('keydown', e => { if (BUILD < 0 || e.target.matches('input')) return; if (e.key === 'ArrowRight') step(BUILD + 1); if (e.key === 'ArrowLeft') step(BUILD - 1); });
  el.tabIndex = -1;
  // 3D (loaded only now)
  try {
    const mod = await import('./wizard/circuit3d.js'); if (!el.isConnected) return;
    el.querySelector('.cvload').remove();
    const pick = el.querySelector('#cvPick');
    V = mod.mount(el.querySelector('#cv3'), d, info => {
      if (!info) { pick.hidden = true; return; } pick.hidden = false;
      if (info.kind === 'part') { const p = info.part; pick.innerHTML = `<b>${esc(p.name)}</b>${p.purpose ? `<p class="cvpur"><span>PURPOSE</span>${esc(p.purpose)}</p>` : ''}${info.state ? `<small class="cvst">${esc(info.state)}</small>` : ''}${info.wires.map(w => `<div><i style="background:${w.color}"></i>${esc(w.label)}</div>`).join('') || '<small>No wires.</small>'}`; }
      else pick.innerHTML = `<b>Wire</b><div><i style="background:${info.wire.color}"></i>${esc(info.wire.label)}</div><small>${info.wire.kind === 'MF' ? 'male–female jumper' : info.wire.kind === 'FF' ? 'female–female jumper' : info.wire.kind === 'MM' ? 'male–male jumper' : info.wire.kind}</small>`;
    });
    el.querySelector('.cvtools').onclick = e => { const m = e.target.closest('[data-cvm]'), v2 = e.target.closest('[data-cvv]'); if (v2) return v2.dataset.cvv === 'reset' ? V.resetLayout() : V.view(v2.dataset.cvv); if (!m) return; const on = !m.classList.contains('on'); m.classList.toggle('on', on);
      if (m.dataset.cvm === 'build') { if (on) { const dn = done(); step(d.wires.findIndex((_, i) => !dn.includes(String(i))) >= 0 ? d.wires.findIndex((_, i) => !dn.includes(String(i))) : 0); el.focus(); } else { stepBox.hidden = true; BUILD = -1; V.clear(); paint(); } return; }
      ({ bp: V.blueprint, ex: V.explode, sim: V.simulate, lb: V.labels, flow: V.flow })[m.dataset.cvm](on); };
  } catch (e) { console.error('3D view', e); const h = el.querySelector('#cv3'); if (h) h.insertAdjacentHTML('beforeend', `<div class="cvload">3D failed to load: ${esc(e.message || String(e))}. The wiring list still works.</div>`); }
}
function askName(v) { return new Promise(res => { const m = document.createElement('div'); m.className = 'lkmodal'; m.style.zIndex = 140; m.innerHTML = `<div class="lkbox" style="max-width:420px;width:100%"><h3>NAME THIS CIRCUIT</h3><input class="inp" id="anN" value="${esc(v)}"><div class="row2"><span class="sp"></span><button class="btn" id="anNo">Cancel</button><button class="btn go" id="anOk">Save</button></div></div>`; document.body.append(m); const i = m.querySelector('#anN'); setTimeout(() => { i.focus(); i.select(); }, 30); const done = x => { m.remove(); res(x); }; m.querySelector('#anNo').onclick = () => done(null); m.querySelector('#anOk').onclick = () => done(i.value); i.onkeydown = e => { if (e.key === 'Enter') done(i.value); if (e.key === 'Escape') done(null); }; }); }
function closeView() { if (V) { try { V.dispose(); } catch (e) {} V = null; } const el = $('.cview'); if (el) el.remove(); }
document.addEventListener('click', e => { const pj = e.target.closest('[data-cbproj]'); if (pj) { project(pj.dataset.cbproj, !O.onOp('cerberus')); if (O.onOp('cerberus')) paintFull(); } if (e.target.closest('[data-cbview]') && CUR) view(CUR); const o = e.target.closest('[data-cbopen]'); if (o) { const c = X().circuits[o.dataset.cbopen]; if (c) { const r = rebuild(Object.assign({ id: o.dataset.cbopen }, c)); HIST = []; view(r, 'car'); } } });

// ---------------------------------------------------------------- parts bay: your parts, editable any time (synced)
const ROLES = { vcc: 'power +', gnd: 'ground', out: 'digital out', in: 'digital in', pwm: 'PWM', ana: 'analog in', sda: 'I2C SDA', scl: 'I2C SCL', nc: 'not connected' };
function partEdit(id, name) {
  const p = id ? X().cparts[id] : { name: name || '', aliases: '', where: 'bot', v: 5, pins: [{ n: 'VCC', r: 'vcc' }, { n: 'GND', r: 'gnd' }, { n: 'OUT', r: 'in' }] };
  const m = document.createElement('div'); m.className = 'lkmodal cbpart';
  const rowH = (x, i) => `<div class="pprow"><input class="inp" data-pn="${i}" value="${esc(x.n)}" placeholder="pin name"><select class="sel" data-pr="${i}">${Object.entries(ROLES).map(([k, l]) => `<option value="${k}"${x.r === k ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn sm" data-pd="${i}">✕</button></div>`;
  const paint = () => { m.querySelector('#ppRows').innerHTML = p.pins.map(rowH).join(''); };
  m.innerHTML = `<div class="lkbox" style="max-width:560px;width:100%;text-align:left"><h3>${id ? 'EDIT PART' : 'NEW PART'}</h3>
    <input class="inp" id="ppN" value="${esc(p.name)}" placeholder="Name, e.g. HC-SR501 PIR sensor">
    <input class="inp" id="ppA" value="${esc(Array.isArray(p.aliases) ? p.aliases.join(', ') : p.aliases || '')}" placeholder="Other names you'll type, comma separated: pir, motion sensor">
    <input class="inp" id="ppU" value="${esc(p.purpose || '')}" placeholder="What it does (shown as its purpose), e.g. detects people moving within 7 m">
    <div class="row2"><label class="mut">Powered by <select class="sel" id="ppV"><option value="5"${p.v === 5 ? ' selected' : ''}>5V</option><option value="3"${p.v !== 5 ? ' selected' : ''}>3.3V</option></select></label><label class="mut">Sits <select class="sel" id="ppW"><option value="top"${p.where === 'top' ? ' selected' : ''}>near 3.3V side</option><option value="bot"${p.where !== 'top' ? ' selected' : ''}>near 5V side</option></select></label></div>
    <h4>PINS (in header order)</h4><div id="ppRows"></div><button class="btn sm" id="ppAdd">＋ Pin</button>
    <div class="row2" style="margin-top:12px">${id ? '<button class="btn red sm" id="ppDel">Delete</button>' : ''}<span class="sp"></span><button class="btn" id="ppNo">Cancel</button><button class="btn go" id="ppOk">Save part</button></div></div>`;
  document.body.append(m); paint();
  m.querySelector('#ppRows').addEventListener('input', e => { const i = e.target.dataset.pn; if (i != null) p.pins[+i].n = e.target.value.trim(); });
  m.querySelector('#ppRows').addEventListener('change', e => { const i = e.target.dataset.pr; if (i != null) p.pins[+i].r = e.target.value; });
  m.querySelector('#ppRows').addEventListener('click', e => { const i = e.target.dataset.pd; if (i != null) { p.pins.splice(+i, 1); paint(); } });
  m.querySelector('#ppAdd').onclick = () => { p.pins.push({ n: '', r: 'in' }); paint(); };
  m.querySelector('#ppNo').onclick = () => m.remove();
  m.querySelector('#ppOk').onclick = () => { const n = m.querySelector('#ppN').value.trim(); if (!n) return m.querySelector('#ppN').focus();
    const aliases = [n.toLowerCase(), ...m.querySelector('#ppA').value.split(',').map(s => s.trim().toLowerCase()).filter(Boolean)];
    X().cparts[id || O.uid()] = { name: n, aliases, v: +m.querySelector('#ppV').value === 5 ? 5 : 3, where: m.querySelector('#ppW').value, pins: p.pins.filter(x => x.n), purpose: m.querySelector('#ppU').value.trim(), w: Math.max(18, p.pins.length * 2.54 + 8), l: 18, t: Date.now() }; LW.save(); m.remove(); sfx('granted'); LW.toast('Part saved: type its name in any design'); if (TAB === 'parts') paintFull(); };
  const dl = m.querySelector('#ppDel'); if (dl) dl.onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure?'; return; } X().cparts[id] = { del: 1, t: Date.now() }; LW.save(); m.remove(); if (TAB === 'parts') paintFull(); };
  setTimeout(() => m.querySelector('#ppN').focus(), 40);
}

// ---------------------------------------------------------------- QUICK console (over any page) + FULL page
let MODE = null, TAB = 'console';
function open(mode = 'quick') {
  if (document.documentElement.classList.contains('wiz')) { if (LW.wiz) return LW.wiz.toHack(() => open(mode)); }
  if (mode === 'full') { close(); MODE = 'full'; O.open('cerberus'); return; }
  if ($('.cbquick')) { $('.cbquick input').focus(); return; }
  MODE = 'quick'; const ctx = context(), el = document.createElement('div'); el.className = 'cbquick';
  el.innerHTML = `<div class="cbqb"><div class="cbqh"><b>🐺 CERBERUS</b><small class="cbctx">${esc(ctxLine(ctx))}</small><span class="sp"></span><button class="btn sm" id="cbFull" title="Full page">⤢</button><button class="btn sm" id="cbX">✕</button></div>
    <div class="cblog"></div><form class="cbin"><span class="cbp">cerby&gt;</span><input autocomplete="off" spellcheck="false" placeholder="${ctx.side === 'og' ? 'design esp8266 + l298n + 2 dc motors' : 'task ' + (ctx.module ? ctx.module.code + ' ' : '') + 'revision tomorrow'} · help" enterkeyhint="send"></form>
    <div class="cbsug">${(ctx.side === 'og' ? ['status', 'design esp8266 + led + button', 'parts', 'designs'] : ['status', 'task revise ' + (ctx.module ? ctx.module.code : 'notes') + ' tomorrow', 'help']).map(s => `<button class="chip" data-cbs="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
  document.body.append(el); paintLog(); sfx('popup');
  const inp = el.querySelector('input'); setTimeout(() => inp.focus(), 40);
  hist(inp);
  el.querySelector('form').onsubmit = e => { e.preventDefault(); const v = inp.value; inp.value = ''; run(v, 'quick'); };
  el.querySelector('#cbX').onclick = close; el.querySelector('#cbFull').onclick = () => open('full');
  el.onclick = e => { if (e.target === el) close(); const s = e.target.closest('[data-cbs]'); if (s) { run(s.dataset.cbs, 'quick'); } };
  if (!LG().length) say(`Online. ${esc(ctxLine(ctx))}. Type <span class="cbk">help</span> for what I can do.`);
}
function close() { const el = $('.cbquick'); if (el) el.remove(); }
function hist(inp) { let i = -1; inp.addEventListener('keydown', e => { const H = LG().filter(l => l.cls === 'cu').map(l => l.html.replace(/<[^>]+>/g, '').replace(/^cerby&gt;\s*|^cerby>\s*/, '').replace(/&gt;/g, '>').replace(/&lt;/g, '<').replace(/&amp;/g, '&').trim()).reverse();
  if (e.key === 'ArrowUp') { i = Math.min(H.length - 1, i + 1); if (H[i] != null) { inp.value = H[i]; e.preventDefault(); } } if (e.key === 'ArrowDown') { i = Math.max(-1, i - 1); inp.value = i < 0 ? '' : H[i]; e.preventDefault(); } if (e.key === 'Escape') close(); }); }
// the full page
O.page('cerberus', 'CERBERUS', 'Your own assistant. Typed, not spoken. It designs circuits, manages your day, and (next phase) drives your laptop with a model that runs on your own machine.', body => paintFull(body));
function paintFull(body) {
  body = body || (O.onOp('cerberus') ? $('#opBody') : null); if (!body) return;
  const ctx = context(), designs = live('circuits').filter(inWorld).sort((a, b) => b.t - a.t), parts = live('cparts').sort((a, b) => a.name.localeCompare(b.name)), q = live('cq').filter(x => x.st === 'queued' && (x.world || (x.ctx && x.ctx.side) || 'og') === world()), og = world() === 'og', builds = og && LW.shop ? LW.shop.builds().sort((a, b) => (b.u || b.t) - (a.u || a.t)) : [];
  if (!og && TAB === 'projects') TAB = 'console';
  body.innerHTML = `<div class="cbhead"><canvas id="cbWolf"></canvas><div><small class="cbctx">${esc(ctxLine(ctx))}</small><h2>CERBERUS</h2><p class="mut">Head 1 · circuits &amp; your day: <b class="cbon">ONLINE</b> (in this app)<br>Head 2 · laptop core (local model + Word, apps, Spotify, WhatsApp): <b class="cboff">PHASE 2</b>${q.length ? ` · ${q.length} queued` : ''}</p></div></div>
    <div class="chips cbtabs">${[['console', '⌨ Console'], ...(og ? [['projects', `🔧 Projects · ${builds.length}`]] : []), ['designs', `⚡ Circuits · ${designs.length}`], ['parts', `🧩 Parts bay · ${Object.keys(LW.circuit.PARTS).length + parts.length}`]].concat(q.length ? [['queue', `⏳ Queue · ${q.length}`]] : []).map(([k, l]) => `<button class="chip${TAB === k ? ' on' : ''}" data-cbt="${k}">${l}</button>`).join('')}</div><div id="cbBody"></div>`;
  setTimeout(() => { const c = $('#cbWolf'); if (c && LW.og) LW.og.binaryWolf(c, { scale: .8, traces: 6 }); }, 30);
  const B = $('#cbBody');
  if (TAB === 'console') { B.innerHTML = `<div class="cbfull"><div class="cblog"></div><form class="cbin"><span class="cbp">cerby&gt;</span><input autocomplete="off" spellcheck="false" placeholder="design nodemcu + 4 channel relay + 2 leds · help" enterkeyhint="send"></form><div class="cbsug">${['help', 'status', 'design esp8266 + 2 dc motors + l298n + battery', 'design esp8266 + stepper + oled', 'design esp8266 + 4 channel relay + led + button', 'parts'].map(s => `<button class="chip" data-cbs="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>`;
    paintLog(); const inp = B.querySelector('input'); hist(inp); B.querySelector('form').onsubmit = e => { e.preventDefault(); const v = inp.value; inp.value = ''; run(v, 'full'); }; B.onclick = e => { const s = e.target.closest('[data-cbs]'); if (s) run(s.dataset.cbs, 'full'); }; if (!LG().length) say('Online. Type <span class="cbk">help</span>.'); setTimeout(() => inp.focus(), 40); }
  if (TAB === 'projects') { const pid = projId(), cof = id => designs.filter(c => c.build === id);
    B.innerHTML = `<p class="mut">Your Workshop builds. The active one gets everything you design. ${pid ? `Active: <b>${esc(projName(pid))}</b> · <button class="btn sm" data-cbs="stop project">stop project</button>` : 'None active.'}</p><div class="cbprojs">${builds.map(b => { const cs = cof(b.id), rp = LW.wiz && LW.wiz.recipeOf ? LW.wiz.recipeOf(b.id) : null; return `<div class="cbproj${b.id === pid ? ' on' : ''}"><div><b>${esc(b.name)}</b> <small>${esc(b.stage || '')}${b.next ? ' · next: ' + esc(b.next) : ''}${rp ? ' · 🜍 ' + esc(rp.name) : ''}</small><div class="chips">${cs.map(c => `<button class="chip" data-cbopen="${c.id}">⚡ ${esc(c.name)}</button>`).join('') || '<span class="mut">no circuit yet</span>'}</div></div><div class="row2"><button class="btn sm${b.id === pid ? '' : ' go'}" data-cbproj="${b.id}">${b.id === pid ? '● active' : 'work on'}</button><button class="btn sm" data-cbbuild="${b.id}">open build</button></div></div>`; }).join('') || '<p class="mut">No builds yet. Say <span class="cbk">work on</span> name.</p>'}</div>`;
    B.onclick = e => { const s2 = e.target.closest('[data-cbs]'); if (s2) { run(s2.dataset.cbs, 'full'); paintFull(); return; } const ob = e.target.closest('[data-cbbuild]'); if (ob) LW.shop.open(ob.dataset.cbbuild); }; }
  if (TAB === 'designs') B.innerHTML = `<div class="cbdesigns">${designs.map(d => `<button class="cbd" data-cbopen="${d.id}"><b>${esc(d.name)}</b><small>${esc(LW.circuit.BOARDS[d.board] ? LW.circuit.BOARDS[d.board].short : d.board)} · ${LW.og ? LW.og.nice(O.dkey(new Date(d.t))) : ''}${d.build && X().shop[d.build] ? ' · 🔧 ' + esc(X().shop[d.build].name) : ''}</small><p>${esc(clip(d.text, 120))}</p></button>`).join('') || '<p class="mut">No saved circuits in this world yet. Design one in the console, then 💾 Save.</p>'}</div>`;
  if (TAB === 'parts') { const BP = LW.circuit.PARTS;
    B.innerHTML = `<div class="row2" style="margin-bottom:10px"><button class="btn go" id="cbNewPart">＋ New part</button><span class="mut">Your parts sync to every device. Type their name in any design.</span></div>
      <h4 class="cbh4">YOUR PARTS</h4><div class="cbparts">${parts.map(p => `<button class="cbpc own" data-cbpe="${p.id}"><b>${esc(p.name)}</b><small>${p.v === 5 ? '5V' : '3.3V'} · ${(p.pins || []).map(x => esc(x.n)).join(' · ')}</small><em>aka ${esc((p.aliases || []).slice(1).join(', ') || '…')}</em></button>`).join('') || '<p class="mut">None yet.</p>'}</div>
      <h4 class="cbh4">BOARDS</h4><div class="cbparts">${Object.values(LW.circuit.BOARDS).map(b => `<div class="cbpc"><b>${esc(b.name)}</b><small>${b.logic}V logic · safe pins ${b.good.join(' ')}</small><em>aka ${esc(b.aliases.slice(0, 4).join(', '))}</em></div>`).join('')}</div>
      <h4 class="cbh4">BUILT-IN PARTS</h4><div class="cbparts">${Object.values(BP).map(p => `<div class="cbpc"><b>${esc(p.name)}</b><em>aka ${esc(p.aliases.slice(0, 4).join(', '))}</em></div>`).join('')}${Object.values(LW.circuit.BREAD).map(b => `<div class="cbpc"><b>${esc(b.name)}</b><em>aka ${esc(b.aliases.slice(0, 3).join(', '))}</em></div>`).join('')}</div>`;
    B.querySelector('#cbNewPart').onclick = () => partEdit(null); B.onclick = e => { const p = e.target.closest('[data-cbpe]'); if (p) partEdit(p.dataset.cbpe); }; }
  if (TAB === 'queue') B.innerHTML = `<p class="mut">These wait for the laptop core (phase 2). It reads them with your context and does them there.</p>${q.map(x => `<div class="cbq"><b>${esc(x.text)}</b><small>${LW.og.nice(O.dkey(new Date(x.t)))} · ${esc(ctxLine(x.ctx || {}))}</small><button class="btn sm" data-cbqdel="${x.id}">✕</button></div>`).join('')}`;
}
document.addEventListener('click', e => { const t = e.target.closest('[data-cbt]'); if (t) { TAB = t.dataset.cbt; paintFull(); } const d = e.target.closest('[data-cbqdel]'); if (d) { X().cq[d.dataset.cbqdel] = { del: 1, t: Date.now() }; LW.save(); paintFull(); } });

// ---------------------------------------------------------------- the 🐺 button (beside UNI / OFF-GRID) + Ctrl+Space
function paintBtn() {
  if ($('#cbBtn')) return; const sw = $('#sideBtn'); if (!sw) return;
  sw.insertAdjacentHTML('afterend', '<button class="cbbtn" id="cbBtn" aria-label="Cerberus (Ctrl+Space)" title="Cerberus · tap: quick · double-tap: full page · Ctrl+Space"><svg viewBox="0 0 24 24"><use href="#wolf"/></svg><b>CERBERUS</b></button>');
  const b = $('#cbBtn'); let t = 0;
  b.onclick = () => { const now = Date.now(); if (now - t < 350) { open('full'); t = 0; return; } t = now; setTimeout(() => { if (t && Date.now() - t >= 340) { t = 0; $('.cbquick') ? close() : open('quick'); } }, 360); };
}
setInterval(paintBtn, 1500); LW.on('ready', () => setTimeout(paintBtn, 300));
// a Cerberus tab in both menus (UNI rail and OFF-GRID rail); its content follows the world you're in
const WOLF_ICO = '<svg viewBox="0 0 200 200" style="stroke-width:12"><use href="#wolf"/></svg>';
function tabs() { const r = $('.rail'); if (!r) return; const anchor = r.querySelector('.tab[data-v="rig"]'); if (!anchor) return;
  if (!r.querySelector('.cbtab.u')) anchor.insertAdjacentHTML('beforebegin', `<button class="tab cbtab u" data-cbpage>${WOLF_ICO}<span>Cerberus<small>console · circuits</small></span></button>`);
  if (!r.querySelector('.cbtab.o') && r.querySelector('.ogt')) { const last = [...r.querySelectorAll('.ogt')].pop(); last.insertAdjacentHTML('afterend', `<button class="tab ogt cbtab o" data-cbpage>${WOLF_ICO}<span>Cerberus<small>console · circuits · projects</small></span></button>`); }
  const on = O.onOp('cerberus'); r.querySelectorAll('.cbtab').forEach(b => b.classList.toggle('on', on)); }
setInterval(tabs, 1500); LW.on('ready', () => setTimeout(tabs, 400));
document.addEventListener('click', e => { if (e.target.closest('[data-cbpage]')) { close(); O.open('cerberus'); sfx('click'); setTimeout(tabs, 40); } });
LW.on('ready', () => { const ob = $('#opBody'); if (ob) new MutationObserver(() => setTimeout(tabs, 30)).observe(ob, { childList: true }); });
// when you switch worlds, the quick console closes and the page (if open) repaints for the new world
let lastWorld = null; setInterval(() => { const w = world(); if (lastWorld && w !== lastWorld) { close(); CUR = null; HIST = []; if (O.onOp('cerberus')) paintFull(); paintHead(); } lastWorld = w; }, 800);
addEventListener('keydown', e => { if (e.ctrlKey && e.code === 'Space') { e.preventDefault(); if (document.documentElement.classList.contains('wiz')) { if (LW.wiz) LW.wiz.flora(); return; } $('.cbquick') ? close() : open('quick'); } if (e.key === 'Escape' && $('.cview') && !$('.cbquick')) closeView(); });

LW.cerberus = { open, close, run, view, closeView, partEdit, context, log: () => LG(), project, world,
  openCircuit: id => { const c = X().circuits[id]; if (!c) return false; const r = rebuild(Object.assign({ id }, c)); HIST = []; view(r, 'car'); return true; },
  viewCurrent: () => { if (CUR) view(CUR); } };
}

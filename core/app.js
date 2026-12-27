// LONEWOLF OS core: vault storage, modules, Intel, Burner, Blackbook, Terminal, Breach log, Ask AI.
// Other files (uni/forge.js, core/rig.js) talk to this one through window.LW.
{
// ============ helpers ============
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lkey = (d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); // local date (Mauritius days, not UTC)
const today = () => lkey(new Date());
const MIN = 60e3, DAY = 864e5;
const BOX_WAIT = [0, 0, 10 * MIN, DAY, 3 * DAY, 7 * DAY];
const RANKS = [
  [0, 'Script Kiddie'], [150, 'Packet Sniffer'], [400, 'Code Breaker'],
  [800, 'Ghost Operator'], [1400, 'Black Hat'], [2200, 'Root'], [3200, 'Lone Wolf']
];
const APP_VERSION = '7.0.0';
// this device's id (shared by the browser and the installed app on the same device)
const DEV = (() => { try { let d = localStorage.getItem('lw-dev'); if (!d) { d = 'd' + Math.random().toString(36).slice(2, 10); localStorage.setItem('lw-dev', d); } return d; } catch (e) { return 'dx'; } })();

// ============ vault: IndexedDB key-value storage ============
const Vault = (() => {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = indexedDB.open('lonewolf', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction('kv', mode), st = t.objectStore('kv');
      const out = fn(st);
      t.oncomplete = () => res(out && out.result);
      t.onerror = () => rej(t.error);
    });
  };
  return {
    get: k => tx('readonly', st => st.get(k)),
    set: (k, v) => tx('readwrite', st => st.put(v, k)),
    del: k => tx('readwrite', st => st.delete(k))
  };
})();

// ============ state ============
function blank() {
  return { v: 2, xp: 0, updated: 0, days: {}, mods: {}, drafts: {}, exams: {}, contract: { cards: 20, drills: 1, missions: 1 }, contractPaid: {}, deletedMods: {} };
}
let S = blank();
let VAULT = {};             // forged modules: id -> module
let MOD = null, MODS = [];  // current module, registry
let ready = false;
const listeners = { save: [], ready: [], module: [] };
const emit = (k, ...a) => listeners[k].forEach(f => { try { f(...a); } catch (e) { console.error(e); } });
const M = () => (S.mods[MOD.id] ||= { nodes: {}, cards: {}, drills: {}, chal: {} });

let saveT = 0;
function save(silent) {
  S.updated = Date.now();
  clearTimeout(saveT);
  saveT = setTimeout(() => Vault.set('state', S).catch(() => {}), 120);
  topbar();
  if (!silent) emit('save');
}
function dayRec() { return (S.days[today()] ||= { n: 0, cards: 0, drills: 0, missions: 0 }); }
function bump(kind) {
  const d = dayRec();
  d.n++;
  if (kind === 'card') d.cards = (d.cards || 0) + 1;
  if (kind === 'drill') d.drills = (d.drills || 0) + 1;
  if (kind === 'mission') d.missions = (d.missions || 0) + 1;
  checkContract();
  if (window.LW && LW.onBump) LW.onBump(kind);
}
function checkContract() {
  const d = dayRec(), c = S.contract || {};
  const done = (d.cards || 0) >= (c.cards || 0) && (d.drills || 0) >= (c.drills || 0) && (d.missions || 0) >= (c.missions || 0);
  if (done && !S.contractPaid[today()] && ((c.cards || 0) + (c.drills || 0) + (c.missions || 0)) > 0) {
    S.contractPaid[today()] = 1;
    setTimeout(() => addXP(50, 'CONTRACT COMPLETE'), 900);
  }
}
// XP is kept per device ({device: {g: gained, l: lost}}) and added up, so several devices can earn at the same time
function normXP(st) {
  if (!st.xpd) st.xpd = { base: { g: st.xpGain != null ? st.xpGain : (st.xp || 0), l: st.xpLoss || 0 } };
  let g = 0, l = 0; Object.values(st.xpd).forEach(v => { g += (v && v.g) || 0; l += (v && v.l) || 0; });
  st.xpGain = g; st.xpLoss = l; st.xp = Math.max(0, g - l); return st;
}
function addXP(n, msg, bad) {
  const before = rankOf(S.xp)[1];
  normXP(S);
  const me = (S.xpd[DEV] ||= { g: 0, l: 0 });
  if (n > 0) me.g += n; else me.l += -n;
  normXP(S);
  if (window.LW && LW.onXP) LW.onXP(n);
  const after = rankOf(S.xp)[1];
  if (msg) toast(msg + (n ? ` ${n > 0 ? '+' : ''}${n} XP` : ''), bad);
  if (after !== before && n > 0) setTimeout(() => { toast('RANK UP // ' + after); window.SFX && SFX.play('rankup'); }, 1600);
}
function rankOf(xp) { let r = RANKS[0], next = null; for (let i = 0; i < RANKS.length; i++) { if (xp >= RANKS[i][0]) { r = RANKS[i]; next = RANKS[i + 1] || null; } } return [r[0], r[1], next]; }

// ============ UI chrome ============
let toastT = 0;
function toast(msg, bad) {
  const t = $('#toast'); t.textContent = msg; t.classList.toggle('bad', !!bad); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400);
}
function topbar() {
  let hooked = false; try { hooked = !!(window.LW && LW.topbarHook && LW.topbarHook()); } catch (e) {}
  if (!hooked) {
    const [base, name, next] = rankOf(S.xp);
    $('#rankName').textContent = name;
    $('#xpTxt').textContent = S.xp + ' XP';
    $('#xpBar').style.width = next ? Math.min(100, (S.xp - base) / (next[0] - base) * 100) + '%' : '100%';
  }
  const chip = $('#examChip');
  const nx = MOD && nextExam(MOD.id), ex = MOD && examList(MOD.id).length;
  if (ex) {
    const days = examDays(MOD.id), more = MOD ? examLeft(MOD.id) : 0;
    const label = nx && nx.n ? nx.n : 'exam';
    chip.hidden = false;
    chip.querySelector('.lng').textContent = days > 0 ? `${MOD.code} ${label} in ${days}d${more > 1 ? ` · ${more} to go` : ''}`
      : days === 0 ? `${MOD.code} ${label} TODAY` : `${MOD.code} all exams done`;
    chip.querySelector('.sht').textContent = days > 0 ? `⏱ ${days}d` : days === 0 ? '⏱ TODAY' : '✓';
    chip.className = 'pill' + (days <= 7 && days >= 0 ? ' red' : '');
  } else chip.hidden = true;
}

// boot sequence: glitch + satellite uplink (plays on every fresh launch)
(() => {
  const boot = $('#boot');
  if (document.documentElement.classList.contains('rm')) { boot.remove(); return; }
  const lines = [
    ['> relay satellite', 'LW-SAT/7 FOUND'],
    ['> handshake 2400 baud', 'LOCKED'],
    ['> operator HADES', 'VERIFIED'],
    ['> mounting vault', 'DECRYPTED'],
    ['> forge · burner · blackbook', 'online'],
    ['> access granted.', 'welcome back, Sir.']
  ];
  const glyph = '#$%&*+<>/\\|=?01';
  const scramble = (el, txt, done) => {
    let i = 0; const t = setInterval(() => {
      i += 2; el.textContent = txt.slice(0, i) + Array.from({ length: Math.max(0, Math.min(8, txt.length - i)) }, () => glyph[Math.random() * glyph.length | 0]).join('');
      if (i % 4 === 0) window.SFX && SFX.play('type');
      if (i >= txt.length) { clearInterval(t); el.textContent = txt; done && done(); }
    }, 22);
  };
  const zapB = () => ['#bootWolf', '#bootTitle'].forEach(s => { const el = $(s); if (!el) return; el.classList.remove('zap'); void el.offsetWidth; el.classList.add('zap'); });
  let closed = false, k = 0;
  const log = $('#bootLog');
  // sound: plays if the browser allows it (installed apps usually do); otherwise silent
  try { window.SFX && SFX.ac(); } catch (e) {}
  setTimeout(() => { if (window.SFX && SFX.unlocked()) SFX.play('uplink'); }, 120);
  setTimeout(zapB, 250);
  function next() {
    if (closed) return;
    if (k >= lines.length) { setTimeout(close, 650); return; }
    const pct = Math.round((k + 1) / lines.length * 100);
    $('#upBar').style.width = pct + '%'; $('#upTxt').textContent = 'UPLINK ' + pct + '%';
    const row = document.createElement('div'); log.append(row);
    const [a, b] = lines[k];
    const isLast = k === lines.length - 1;
    scramble(row, a + '  ', () => { const sp = document.createElement('span'); sp.className = 'g'; row.append(sp); scramble(sp, b, () => { k++; if (Math.random() < .5) { zapB(); boot.classList.remove('flick'); void boot.offsetWidth; boot.classList.add('flick'); } setTimeout(next, isLast ? 150 : 90); }); });
  }
  setTimeout(next, 350);
  function close() {
    if (closed) return; closed = true;
    zapB(); window.SFX && SFX.play('glitch');
    boot.style.transition = 'opacity .35s'; boot.style.opacity = 0; setTimeout(() => boot.remove(), 360);
  }
  boot.addEventListener('click', () => { if (window.SFX && !SFX.unlocked()) { SFX.ac(); } close(); });
})();

// tabs + hash routing
const VIEWS = ['home', 'net', 'op', 'intel', 'burner', 'blackbook', 'terminal', 'log', 'forge', 'rig'];
let VIEW = 'intel', VIEW_PREV = null;
const viewHooks = {};
function go(v) {
  if (!VIEWS.includes(v)) v = 'home';
  VIEW = v;
  if (ready && v !== VIEW_PREV) window.SFX && SFX.play('nav');
  VIEW_PREV = v;
  if (!['home', 'net', 'op', 'forge', 'rig'].includes(v) && MOD) { try { localStorage.setItem('lw-last', JSON.stringify({ mod: MOD.id, view: v })); } catch (e) {} }
  Home.active(v === 'home');
  $$('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.v === v));
  $$('.view').forEach(s => s.classList.toggle('on', s.id === 'v-' + v));
  if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  if (viewHooks[v]) viewHooks[v]();
  if (window.LWNAV && v !== 'op') setTimeout(window.LWNAV, 0);
  if (v === 'home') { renderHome(); return; }
  if (!MOD) return;
  if (v === 'blackbook' && dEd) setTimeout(() => dEd.refresh(), 30);
  if (v === 'terminal' && tEd) setTimeout(() => tEd.refresh(), 30);
  if (v === 'log') renderLog();
  if (v === 'burner') renderBurner();
}
$$('.tab').forEach(t => t.addEventListener('click', () => go(t.dataset.v)));
addEventListener('hashchange', () => { if (Date.now() - (window.LWBACKING || 0) < 600) return; if (!location.hash.startsWith('#link-')) go(location.hash.slice(1)); });

// ============ code rendering ============
const CM_MODES = { php: 'application/x-httpd-php', sql: 'text/x-sql', python: 'text/x-python', java: 'text/x-java', csharp: 'text/x-csharp', javascript: 'text/javascript', js: 'text/javascript', html: 'text/html', css: 'text/css', c: 'text/x-csrc', cpp: 'text/x-c++src' };
function modeFor(lang, code) {
  lang = (lang || '').toLowerCase();
  if (lang === 'php') return /<\?php|^\s*</.test(code || '') ? 'application/x-httpd-php' : 'text/x-php';
  return CM_MODES[lang] || 'text/plain';
}
function paint(el, code, lang) {
  el.textContent = '';
  try { CodeMirror.runMode(code, modeFor(lang, code), el); } catch (e) { el.textContent = code; }
}

// ============ INTEL ============
let NODE = null, CODES = [];
const renderer = new marked.Renderer();
renderer.html = h => esc(typeof h === 'string' ? h : (h && h.text) || '');
renderer.table = (header, body) => `<div class="tw"><table><thead>${header}</thead><tbody>${body}</tbody></table></div>`;
renderer.code = (code, lang) => {
  const i = CODES.push({ code, lang: (lang || '').trim() }) - 1;
  const L = CODES[i].lang;
  const runnable = RUNTIMES[L];
  return `<div class="cb"><div class="bar"><span>${esc(L || 'code')}</span>` +
    `<button class="btn sm" data-copy="${i}">Copy</button>` +
    (runnable ? `<button class="btn sm" data-term="${i}">Open in Terminal</button>` : '') +
    `<button class="btn sm" data-drill="${i}">Drill blind</button></div><pre class="cm-s-lw" data-i="${i}"></pre></div>`;
};
marked.use({ renderer, gfm: true });

function nodeState(id) { return M().nodes[id] || {}; }
function renderNodes() {
  const q = ($('#nSearch').value || '').toLowerCase();
  $('#nodes').innerHTML = MOD.nodes.filter(n => !q || (n.name + ' ' + n.md).toLowerCase().includes(q)).map(n => {
    const st = nodeState(n.id);
    return `<button class="node${NODE === n.id ? ' on' : ''}" data-node="${esc(n.id)}"><span class="c">${esc(n.code)}</span><span class="n">${esc(n.name)}</span><span class="s ${st.hacked ? 'hacked' : st.read ? 'read' : ''}"></span></button>`;
  }).join('') || '<div class="empty">No intel here yet.</div>';
}
function openNode(id) {
  if (!MOD.nodes.length) { $('#nodeCard').innerHTML = '<div class="empty">This module has no intel yet. Add some in the Forge.</div>'; renderNodes(); return; }
  const n = MOD.nodes.find(x => x.id === id) || MOD.nodes[0];
  NODE = n.id;
  const st = (M().nodes[n.id] ||= {});
  try { localStorage.setItem('lw-lastnode', JSON.stringify({ mod: MOD.id, id: n.id })); } catch (e) {}
  (S.x ||= {}).lastnode = { mod: MOD.id, id: n.id, code: n.code, name: n.name, mc: MOD.code, t: Date.now() };   // synced: "last note" is the same on every device
  CODES = [];
  const body = marked.parse(n.md || '');
  const cardCount = MOD.cards.filter(c => c.node === n.id).length;
  $('#nodeCard').innerHTML =
    `<div class="chead"><div><div class="code">${esc(n.code)}</div><h1>${esc(n.name)}</h1></div>` +
    `<div class="row">${st.read ? '<button class="btn go" id="unreadBtn" title="Tap to mark as unread (−10 XP)">✓ Read · undo</button>' : '<button class="btn" id="readBtn" title="+10 XP">📖 Mark read</button>'}<button class="btn${st.hacked ? ' go' : ''}" id="hackBtn">${st.hacked ? '✓ Node hacked' : 'Mark node hacked'}</button>` +
    (cardCount ? `<button class="btn" id="burnBtn">Burn ${cardCount} cards</button>` : '') +
    `<button class="btn" id="askNode">Ask AI</button><span id="nodeOff"></span></div></div><div class="md">${body}<div id="readEnd" style="height:1px"></div></div>`;
  $$('#nodeCard pre[data-i]').forEach(p => { const c = CODES[+p.dataset.i]; paint(p, c.code, c.lang); });
  $$('#nodeCard .md input[type=checkbox]').forEach(c => c.disabled = true);
  $('#nodeCard').scrollTop = 0;
  renderNodes();
  if (LW.onNodeOpen) try { LW.onNodeOpen(n, MOD); } catch (e) {}
}
$('#nodes').addEventListener('click', e => { const b = e.target.closest('[data-node]'); if (b) openNode(b.dataset.node); });
$('#nSearch').addEventListener('input', renderNodes);
$('#nodeCard').addEventListener('click', async e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'readBtn') {
    const st = M().nodes[NODE]; st.read = 1; st.t = Date.now();
    addXP(10, 'INTEL READ'); bump('read'); window.SFX && SFX.play('granted'); save(); openNode(NODE); return;
  }
  if (t.id === 'unreadBtn') {
    const st = M().nodes[NODE]; st.read = 0; st.t = Date.now();
    addXP(-10, 'Marked unread', true); save(); openNode(NODE); return;
  }
  if (t.id === 'hackBtn') {
    const st = M().nodes[NODE];
    st.hacked = !st.hacked; st.t = Date.now();
    if (st.hacked) window.SFX && SFX.play('granted');
    if (st.hacked && !st.hackedOnce) { st.hackedOnce = 1; addXP(25, 'NODE HACKED'); bump('hack'); } else toast(st.hacked ? 'Node hacked' : 'Node unmarked');
    save(); openNode(NODE);
  } else if (t.id === 'burnBtn') { cardFilter = NODE; $('#cardFilter').value = NODE; go('burner'); }
  else if (t.id === 'askNode') openHandler('Summarise the key exam points of this node, then give me one likely exam question.');
  else if (t.dataset.copy) { copyText(CODES[+t.dataset.copy].code, 'Copied to clipboard'); }
  else if (t.dataset.term) { const c = CODES[+t.dataset.term]; openScratch(c.code, c.lang); go('terminal'); }
  else if (t.dataset.drill) {
    const c = CODES[+t.dataset.drill];
    const d = MOD.drills.find(x => x.code.trim() === c.code.trim());
    if (d) openDrill(d.id); else openDrill(null, { id: 'adhoc', node: NODE, title: 'Ad-hoc drill', lang: c.lang || MOD.lang, code: c.code });
    go('blackbook');
  }
});
async function copyText(text, msg) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {}
  if (!ok) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (e) {} t.remove(); }
  toast(ok ? msg : 'Copy blocked here', !ok);
  return ok;
}

// ============ BURNER ============
let cardFilter = 'due', curCard = null, flipped = false;
function cardPool() {
  const now = Date.now(), cs = M().cards;
  let pool = MOD.cards;
  if (cardFilter !== 'due' && cardFilter !== 'all') pool = pool.filter(c => c.node === cardFilter);
  if (cardFilter === 'due') pool = pool.filter(c => !cs[c.id] || cs[c.id].d <= now);
  return pool;
}
function pickCard() {
  const cs = M().cards; let pool = cardPool();
  if (curCard && pool.length > 1) pool = pool.filter(c => c.id !== curCard.id);
  if (!pool.length) return null;
  pool = [...pool].sort((a, b) => ((cs[a.id] || {}).d || 0) - ((cs[b.id] || {}).d || 0));
  const top = pool.slice(0, Math.min(6, pool.length));
  return top[Math.floor(Math.random() * top.length)];
}
function renderBurner(next) {
  const cs = M().cards, now = Date.now();
  if (next || !curCard || (!cardPool().some(c => c.id === curCard.id) && cardFilter === 'due')) curCard = pickCard();
  flipped = false; $('#flip').classList.remove('show');
  const nodeName = id => (MOD.nodes.find(n => n.id === id) || {}).code || '';
  if (curCard) {
    $('#cQ').textContent = curCard.q; $('#cA').textContent = curCard.a;
    $('#cNode').textContent = $('#cNode2').textContent = nodeName(curCard.node) + ' · box ' + ((cs[curCard.id] || {}).b || 1);
    $('#cFail').disabled = $('#cPass').disabled = false;
  } else {
    $('#cQ').textContent = MOD.cards.length ? 'All clear. No cards due, Sir.' : 'No cards in this module yet.';
    $('#cA').textContent = MOD.cards.length ? 'Switch the filter to "All cards" to keep training.' : 'Forge some from your notes.';
    $('#cNode').textContent = $('#cNode2').textContent = '';
    $('#cFail').disabled = $('#cPass').disabled = true;
  }
  const due = MOD.cards.filter(c => !cs[c.id] || cs[c.id].d <= now).length;
  const boxes = [0, 0, 0, 0, 0]; MOD.cards.forEach(c => boxes[((cs[c.id] || {}).b || 1) - 1]++);
  const mx = Math.max(1, ...boxes);
  $('#boxes').innerHTML = boxes.map(b => `<i style="height:${Math.max(4, b / mx * 100)}%" title="${b} cards"></i>`).join('');
  $('#sTotal').textContent = MOD.cards.length; $('#sDue').textContent = due;
  $('#sMast').textContent = boxes[4]; $('#sToday').textContent = (S.days[today()] || {}).cards || 0;
  $('#dueTxt').textContent = cardPool().length + ' in this deck';
}
function flip() { if (!curCard) return; flipped = !flipped; $('#flip').classList.toggle('show', flipped); window.SFX && SFX.play('flip'); }
function verdict(pass) {
  if (!curCard) return;
  const cs = M().cards, st = cs[curCard.id] || { b: 1, d: 0 };
  st.b = pass ? Math.min(5, st.b + 1) : 1;
  st.d = Date.now() + BOX_WAIT[st.b];
  st.t = Date.now();
  cs[curCard.id] = st;
  bump('card');
  window.SFX && SFX.play(pass ? 'granted' : 'denied');
  addXP(pass ? 5 : 1, pass ? 'ACCESS GRANTED' : 'TRACE DETECTED', !pass);
  save(); renderBurner(true);
}
$('#flip').addEventListener('click', flip);
$('#cFail').addEventListener('click', () => verdict(false));
$('#cPass').addEventListener('click', () => verdict(true));
$('#cardFilter').addEventListener('change', e => { cardFilter = e.target.value; curCard = null; renderBurner(true); });
addEventListener('keydown', e => {
  if (VIEW !== 'burner' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); flip(); }
  if (e.key === '1') verdict(false);
  if (e.key === '2') verdict(true);
});

// ============ BLACKBOOK ============
let dEd = null, DRILL = null, peekT = 0;
function cmOpts(mode, extra) {
  return Object.assign({ mode, theme: 'lw', lineNumbers: true, indentUnit: 4, tabSize: 4, matchBrackets: true, lineWrapping: false, viewportMargin: Infinity }, extra || {});
}
function renderDrills() {
  const best = M().drills;
  $('#drills').innerHTML = MOD.drills.map(d => {
    const b = best[d.id];
    const n = MOD.nodes.find(x => x.id === d.node);
    return `<button class="ditem${DRILL && DRILL.id === d.id ? ' on' : ''}" data-d="${esc(d.id)}"><span>${esc(d.title)}<small>${esc(n ? n.code : '')} · ${d.code.split('\n').length} lines</small></span>${b != null ? `<span class="pill${b >= 90 ? ' go' : ''}">${b}%</span>` : ''}</button>`;
  }).join('') || '<div class="empty">No drills in this module.</div>';
}
function openDrill(id, adhoc) {
  if (DRILL && dEd) { S.drafts[MOD.id + ':' + DRILL.id] = dEd.getValue(); save(true); }
  DRILL = adhoc || MOD.drills.find(d => d.id === id) || MOD.drills[0] || null;
  $('#dResult').innerHTML = '';
  if (!DRILL) { $('#dTitle').textContent = 'Blackbook'; $('#dSub').textContent = 'No drills yet. Forge a module with code or definitions to drill.'; $('#dTarget').textContent = ''; if (dEd) dEd.setValue(''); renderDrills(); return; }
  $('#dTitle').textContent = DRILL.title;
  $('#dSub').textContent = 'Write it from memory. Comments and spacing are ignored when comparing.';
  $('#dTarget').textContent = DRILL.code; $('#dLock').classList.remove('peek');
  const mode = modeFor(DRILL.lang, DRILL.code);
  if (!dEd) dEd = CodeMirror($('#dEd'), cmOpts(mode, { autoCloseBrackets: false }));
  dEd.setOption('mode', mode);
  dEd.setValue(S.drafts[MOD.id + ':' + DRILL.id] || '');
  setTimeout(() => dEd.refresh(), 20);
  renderDrills();
}
const stripLine = l => {
  let s = l.replace(/\s+\/\/.*$/, '').replace(/\s+--\s.*$/, '').replace(/\s+#\s.*$/, '');
  if (/^\s*(\/\/|--|#|\{\{--|\*|\/\*)/.test(s)) return '';
  return s.replace(/\s+/g, '');
};
function compare(target, attempt) {
  const T = target.split('\n').map(l => ({ raw: l, k: stripLine(l) })).filter(x => x.k);
  const U = attempt.split('\n').map(l => ({ raw: l, k: stripLine(l) })).filter(x => x.k);
  const n = T.length, m = U.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = T[i].k === U[j].k ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const rows = []; let i = 0, j = 0, extra = 0;
  while (i < n) {
    if (j < m && T[i].k === U[j].k) { rows.push({ ok: 1, t: T[i].raw }); i++; j++; }
    else if (j < m && L[i][j + 1] >= L[i + 1][j]) { extra++; j++; }
    else { rows.push({ ok: 0, t: T[i].raw, near: j < m ? U[j].raw : '' }); i++; }
  }
  extra += m - j;
  const hit = rows.filter(r => r.ok).length;
  return { rows, hit, total: n, extra, pct: n ? Math.round(hit / n * 100) : 0 };
}
$('#dCheck').addEventListener('click', () => {
  if (!DRILL) return;
  const r = compare(DRILL.code, dEd.getValue());
  const st = M().drills, prev = st[DRILL.id];
  let gain = 0;
  if (DRILL.id !== 'adhoc') {
    if (prev == null || r.pct > prev) { gain = Math.floor((r.pct - (prev || 0)) / 5); st[DRILL.id] = r.pct; }
    if (r.pct >= 90 && !(prev >= 90)) gain += 30;
  }
  bump('drill');
  window.SFX && SFX.play(r.pct >= 90 ? 'breach' : r.pct >= 60 ? 'granted' : 'denied');
  if (gain) addXP(gain, r.pct >= 90 ? 'BLACKBOOK CRACKED' : 'Progress logged'); else toast(r.pct >= 90 ? 'Clean run' : 'Trace detected: keep drilling', r.pct < 90);
  S.drafts[MOD.id + ':' + DRILL.id] = dEd.getValue(); save();
  $('#dResult').innerHTML =
    `<div class="row" style="justify-content:space-between;margin-bottom:10px"><div><span class="score" style="color:${r.pct >= 90 ? 'var(--go)' : r.pct >= 60 ? 'var(--amber)' : 'var(--red)'}">${r.pct}%</span> <span class="sub">${r.hit}/${r.total} lines matched${r.extra ? ` · ${r.extra} extra line${r.extra > 1 ? 's' : ''}` : ''}</span></div>` +
    `<div class="row"><button class="btn" id="dAsk">Ask AI to review</button><button class="btn" id="dClear">Clear &amp; retry</button></div></div>` +
    `<div class="diff">${r.rows.map((x, k) => `<div class="${x.ok ? 'ok' : 'bad'}" data-n="${k + 1}"><span>${esc(x.t)}${!x.ok && x.near ? `<em>you wrote: ${esc(x.near.trim())}</em>` : ''}</span></div>`).join('')}</div>`;
  renderDrills();
});
$('#dResult').addEventListener('click', e => {
  if (e.target.id === 'dClear') { dEd.setValue(''); $('#dResult').innerHTML = ''; dEd.focus(); }
  if (e.target.id === 'dAsk') openHandler('Compare my attempt with the target. List my mistakes as short bullets and the one thing to remember.');
});
$('#dPeek').addEventListener('click', () => {
  if (!DRILL) return;
  addXP(-5, 'Peek', true); save();
  $('#dLock').classList.add('peek');
  clearTimeout(peekT); peekT = setTimeout(() => $('#dLock').classList.remove('peek'), 5000);
});
$('#drills').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) openDrill(b.dataset.d); });

// ============ RUNTIMES (PHP via php-wasm, Python via Pyodide) ============
// save runtime files in the offline cache (in case the service worker wasn't active yet)
async function stash(paths) {
  try {
    const k = (await caches.keys()).find(x => x.startsWith('lonewolf-')); if (!k) return;
    const c = await caches.open(k);
    for (const p of paths) { if (!(await c.match(p))) await c.add(p); }
  } catch (e) {}
}
const loadScript = src => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
const RUNTIMES = {
  php: {
    label: 'PHP 8.2', size: '17 MB', inst: null, loading: null, out: '',
    load() {
      if (this.loading) return this.loading;
      this.loading = new Promise(async (res, rej) => {
        const to = setTimeout(() => rej(new Error('timeout')), 45000);
        try {
          const { PhpWeb } = await import('./libs/php/PhpWeb.mjs');
          const p = new PhpWeb();
          p.addEventListener('output', e => { this.out += e.detail.join(''); });
          p.addEventListener('error', e => { this.out += '\u0000' + e.detail.join(''); });
          p.addEventListener('ready', () => { clearTimeout(to); this.inst = p; res(p); stash(['libs/php/PhpWeb.mjs', 'libs/php/PhpBase.mjs', 'libs/php/php-web.mjs', 'libs/php/php-web.mjs.wasm']); });
        } catch (err) { clearTimeout(to); rej(err); }
      });
      this.loading.catch(() => { this.loading = null; });
      return this.loading;
    },
    async run(code) {
      const p = await this.load();
      this.out = '';
      await p.refresh();
      await p.run(code);
      p.flush();
      const stdout = this.out.replace(/\u0000[^\u0000]*/g, '');
      const errs = this.out.split('\u0000').slice(1).join('');
      return { stdout, errs };
    },
    fix: code => code.includes('<?php') ? code : '<?php\n' + code
  },
  python: {
    label: 'Python 3.12', size: '14 MB', inst: null, loading: null,
    load() {
      if (this.loading) return this.loading;
      this.loading = (async () => {
        if (!window.loadPyodide) await loadScript('libs/py/pyodide.js');
        this.inst = await loadPyodide({ indexURL: new URL('libs/py/', location.href).href });
        stash(['libs/py/pyodide.js', 'libs/py/pyodide.asm.js', 'libs/py/pyodide.asm.wasm', 'libs/py/python_stdlib.zip', 'libs/py/pyodide-lock.json']);
        return this.inst;
      })();
      this.loading.catch(() => { this.loading = null; });
      return this.loading;
    },
    async run(code) {
      const py = await this.load();
      let out = '', errs = '';
      py.setStdout({ batched: s => { out += s + '\n'; } });
      py.setStderr({ batched: s => { errs += s + '\n'; } });
      try { await py.runPythonAsync(code); }
      catch (e) { errs += String(e.message || e).split('\n').slice(-3).join('\n'); }
      return { stdout: out, errs };
    },
    fix: code => code
  }
};
RUNTIMES.py = RUNTIMES.python;

// ============ TERMINAL ============
let tEd = null, CH = null, scratchLang = 'php';
const chLang = c => (c && (c.lang || (c.id === 'scratch' ? scratchLang : MOD.lang))) || 'none';
function renderChals() {
  const done = M().chal;
  $('#chals').innerHTML = `<button class="ditem${CH && CH.id === 'scratch' ? ' on' : ''}" data-c="scratch"><span>Scratchpad<small>free mode</small></span></button>` +
    MOD.challenges.map(c => {
      const n = MOD.nodes.find(x => x.id === c.node);
      return `<button class="ditem${CH && CH.id === c.id ? ' on' : ''}" data-c="${esc(c.id)}"><span>${esc(c.title)}<small>${esc(n ? n.code : '')}</small></span>${done[c.id] ? '<span class="pill go">✓</span>' : ''}</button>`;
    }).join('');
}
function ensureEditor() {
  if (!tEd) {
    tEd = CodeMirror($('#tEd'), cmOpts('application/x-httpd-php', { autoCloseBrackets: true, extraKeys: { 'Ctrl-Enter': run, 'Cmd-Enter': run } }));
    tEd.on('change', () => { if (CH && MOD) S.drafts['t:' + MOD.id + ':' + CH.id] = tEd.getValue(); });
  }
}
function runtimeNote(lang) {
  const rt = RUNTIMES[lang];
  return rt ? `Real ${rt.label} in your browser. First run downloads ${rt.size}, then it works offline.` : `No in-browser runtime for ${lang === 'none' ? 'this module' : lang}. Write it here, then run it in your IDE; use Solution and expected output to check.`;
}
function openChal(id) {
  ensureEditor();
  if (id === 'scratch' || !MOD.challenges.length) return openScratch(S.drafts['t:' + MOD.id + ':scratch'] || null);
  CH = MOD.challenges.find(c => c.id === id) || MOD.challenges[0];
  const lang = chLang(CH);
  $('#tTitle').textContent = CH.title;
  $('#tSub').textContent = M().chal[CH.id] ? 'Cleared. Run it again any time.' : runtimeNote(lang);
  $('#tTask').innerHTML = `<b>MISSION · ${esc((MOD.nodes.find(n => n.id === CH.node) || {}).code || '')} · ${esc(lang.toUpperCase())}</b>${esc(CH.task)}`;
  $('#tTask').style.display = '';
  tEd.setOption('mode', modeFor(lang, CH.starter || '<?php'));
  tEd.setValue(S.drafts['t:' + MOD.id + ':' + CH.id] || CH.starter || '');
  $('#tOut').innerHTML = '<span class="m">// Ctrl+Enter to run.</span>';
  $('#tSol').style.display = CH.solution ? '' : 'none'; $('#tReset').style.display = '';
  $('#tRun').disabled = false;
  setTimeout(() => tEd.refresh(), 20);
  renderChals();
}
function openScratch(code, lang) {
  ensureEditor();
  scratchLang = RUNTIMES[lang] ? lang : RUNTIMES[MOD.lang] ? MOD.lang : 'php';
  if (scratchLang === 'py') scratchLang = 'python';
  CH = { id: 'scratch' };
  $('#tTitle').textContent = 'Scratchpad';
  $('#tSub').innerHTML = `<select class="mod" id="tLang" aria-label="Language"><option value="php">PHP</option><option value="python">Python</option></select> ${esc(scratchLang === 'php' ? 'No MySQL, sessions or forms in the browser; use XAMPP for those.' : 'Standard library only.')}`;
  $('#tLang').value = scratchLang;
  $('#tTask').style.display = 'none';
  const def = scratchLang === 'php' ? '<?php\n// scratchpad: anything goes\necho "access granted";\n' : '# scratchpad: anything goes\nprint("access granted")\n';
  const src = code == null ? def : (scratchLang === 'php' ? RUNTIMES.php.fix(code) : code);
  tEd.setOption('mode', modeFor(scratchLang, src));
  tEd.setValue(src);
  $('#tSol').style.display = 'none'; $('#tReset').style.display = 'none';
  $('#tOut').innerHTML = '<span class="m">// Ctrl+Enter to run.</span>';
  $('#tRun').disabled = false;
  setTimeout(() => tEd.refresh(), 20);
  renderChals();
}
$('#tSub').addEventListener('change', e => { if (e.target.id === 'tLang') { scratchLang = e.target.value; openScratch(null, scratchLang); } });
const norm = s => String(s).replace(/\r/g, '').split('\n').map(l => l.replace(/\s+$/, '')).join('\n').trim();
async function run() {
  ensureEditor();
  const lang = chLang(CH), rt = RUNTIMES[lang];
  const out = $('#tOut');
  if (!rt) { out.innerHTML = `<span class="m">// ${esc(runtimeNote(lang))}</span>`; if (CH && CH.expect) { const ex = document.createElement('span'); ex.className = 'm'; ex.textContent = '\nexpected output:\n' + CH.expect; out.append(ex); } return; }
  const code = tEd.getValue();
  $('#tRun').disabled = true;
  window.SFX && SFX.play('run');
  if (window.LW && LW.onBump) LW.onBump('run');
  try {
    if (!rt.inst) out.innerHTML = `<span class="m">// loading ${rt.label} runtime (${rt.size}, first run only)…</span>`;
    await rt.load();
    out.innerHTML = '<span class="m">// running…</span>';
    const { stdout, errs } = await rt.run(code);
    out.innerHTML = '';
    const pre = document.createElement('span'); pre.textContent = stdout || (errs ? '' : '(no output)'); out.append(pre);
    if (errs.trim()) { const e = document.createElement('span'); e.className = 'e'; e.textContent = '\n' + errs.trim(); out.append(e); }
    bump('run');
    if (CH && CH.id !== 'scratch') {
      let expect = CH.expect;
      if ((expect == null || expect === '') && CH.solution) { const r = await rt.run(CH.solution); expect = CH.expect = r.stdout; }
      if (expect != null && expect !== '') {
        const okRun = norm(stdout) === norm(expect);
        const v = document.createElement('div'); v.style.marginTop = '10px';
        if (okRun) {
          v.innerHTML = '<span class="p">> ACCESS GRANTED · output matches</span>';
          window.SFX && SFX.play('breach');
          if (!M().chal[CH.id]) { M().chal[CH.id] = 1; bump('mission'); addXP(40, 'NODE BREACHED'); } else toast('Clean run');
        } else {
          v.innerHTML = '<span class="e">> TRACE DETECTED · output differs</span>\n<span class="m">expected:</span>\n';
          window.SFX && SFX.play('denied');
          const ex = document.createElement('span'); ex.className = 'm'; ex.textContent = expect; v.append(ex);
        }
        out.append(v);
        renderChals();
      }
    }
    save();
  } catch (err) {
    out.innerHTML = `<span class="e">// ${esc(rt.label)} could not start here.</span>\n<span class="m">Connect once to download it, or run the code in your IDE.</span>`;
  }
  $('#tRun').disabled = false;
}
$('#tRun').addEventListener('click', run);
$('#tReset').addEventListener('click', () => { if (CH && CH.starter != null) { tEd.setValue(CH.starter); toast('Starter restored'); } });
$('#tSol').addEventListener('click', () => {
  if (!CH || !CH.solution) return;
  tEd.setValue(CH.solution); toast('Solution loaded. Study it, then rewrite it blind.');
});
$('#chals').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) openChal(b.dataset.c); });

// ============ BREACH LOG ============
function streak() {
  let n = 0; const d = new Date();
  if (!S.days[today()]) d.setDate(d.getDate() - 1);
  while (S.days[lkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function renderContract() {
  const d = S.days[today()] || {}, c = S.contract || {};
  const rows = [['Cards', d.cards || 0, c.cards || 0], ['Drills', d.drills || 0, c.drills || 0], ['Missions', d.missions || 0, c.missions || 0]].filter(r => r[2] > 0);
  $('#contract').innerHTML = rows.length ? rows.map(([k, v, t]) => `<div class="crow"><span>${k}</span><div class="meter"><i style="width:${Math.min(100, v / t * 100)}%"></i></div><span style="text-align:right">${Math.min(v, t)}/${t}</span></div>`).join('') +
    `<p class="hint2" style="margin-top:8px">${S.contractPaid[today()] ? '✓ Contract complete today. +50 XP paid.' : 'Complete all targets today for +50 XP. Change targets in Rig.'}</p>` : '<p class="hint2">No contract set. Add targets in Rig.</p>';
}
function renderLog() {
  const m = M(), cs = m.cards;
  const hacked = MOD.nodes.filter(n => (m.nodes[n.id] || {}).hacked).length;
  const mastered = MOD.cards.filter(c => (cs[c.id] || {}).b === 5).length;
  const cleared = MOD.challenges.filter(c => m.chal[c.id]).length;
  const drillsDone = MOD.drills.filter(d => (m.drills[d.id] || 0) >= 90).length;
  const [, rname, next] = rankOf(S.xp);
  $('#logSub').textContent = `${MOD.code} · ${rname}${next ? ` · ${next[0] - S.xp} XP to ${next[1]}` : ' · top of the ladder'}`;
  $('#bigStats').innerHTML = [
    ['XP', S.xp], ['Streak', streak() + 'd'], ['Nodes hacked', `${hacked}/${MOD.nodes.length}`],
    ['Cards mastered', `${mastered}/${MOD.cards.length}`], ['Drills ≥90%', `${drillsDone}/${MOD.drills.length}`], ['Missions', `${cleared}/${MOD.challenges.length}`]
  ].map(([k, v]) => `<div class="panel"><span>${k}</span><b>${esc(v)}</b></div>`).join('');
  $('#nodeGrid').innerHTML = `<table><thead><tr><th>Node</th><th>Status</th><th>Cards</th><th>Drill best</th><th>Missions</th></tr></thead><tbody>` +
    MOD.nodes.map(n => {
      const st = m.nodes[n.id] || {};
      const cards = MOD.cards.filter(c => c.node === n.id);
      const cm = cards.length ? Math.round(cards.reduce((a, c) => a + ((cs[c.id] || {}).b || 1) - 1, 0) / (cards.length * 4) * 100) : null;
      const ds = MOD.drills.filter(d => d.node === n.id).map(d => m.drills[d.id]).filter(x => x != null);
      const ch = MOD.challenges.filter(c => c.node === n.id);
      return `<tr><td><b style="font-weight:500">${esc(n.code)}</b> <span style="color:var(--dim)">${esc(n.name.split(':')[0])}</span></td>` +
        `<td>${st.hacked ? '<span class="pill go">hacked</span>' : st.read ? '<span class="pill">read</span>' : '<span class="pill" style="opacity:.5">dark</span>'}</td>` +
        `<td>${cm == null ? '—' : `<div class="meter" title="${cm}%"><i style="width:${cm}%"></i></div>`}</td>` +
        `<td>${ds.length ? Math.max(...ds) + '%' : '—'}</td><td>${ch.length ? ch.filter(c => m.chal[c.id]).length + '/' + ch.length : '—'}</td></tr>`;
    }).join('') + '</tbody></table>';
  const wolf = '<svg viewBox="0 0 200 200"><use href="#wolf"/></svg>';
  const dot = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  $('#ladder').innerHTML = RANKS.map((r, i) => {
    const got = S.xp >= r[0], now = rname === r[1];
    return `<div class="rung${got ? ' got' : ''}${now ? ' now' : ''}">${i === RANKS.length - 1 ? wolf : dot}<span>${r[1]}</span><span>${r[0]} XP</span></div>`;
  }).join('');
  const cells = []; const d = new Date(); d.setDate(d.getDate() - 27);
  const max = Math.max(1, ...Object.values(S.days).map(x => x.n || 0));
  for (let k = 0; k < 28; k++) {
    const key = lkey(d), v = (S.days[key] || {}).n || 0;
    cells.push(`<i title="${key}: ${v} actions" style="${v ? `background:color-mix(in srgb,var(--go) ${25 + v / max * 75}%,var(--line))` : ''}"></i>`);
    d.setDate(d.getDate() + 1);
  }
  $('#heat').innerHTML = cells.join('');
  renderContract();
}
$('#wipe').insertAdjacentHTML('beforebegin', '<button class="btn" id="resetReads" style="margin-right:8px">Reset read marks</button>');
let rrArm = 0;
$('#resetReads').addEventListener('click', e => {
  const m = M(), ids = MOD.nodes.filter(n => (m.nodes[n.id] || {}).read).map(n => n.id);
  if (!ids.length) return toast('No read marks in this module');
  if (!rrArm) { rrArm = 1; e.target.textContent = `Click again: unread ${ids.length} notes (−${ids.length * 10} XP)`; setTimeout(() => { rrArm = 0; e.target.textContent = 'Reset read marks'; }, 4000); return; }
  rrArm = 0; e.target.textContent = 'Reset read marks';
  ids.forEach(id => { m.nodes[id].read = 0; m.nodes[id].t = Date.now(); });
  addXP(-10 * ids.length, 'Read marks reset', true); save(); renderAll();
});
let wipeArm = 0;
$('#wipe').addEventListener('click', e => {
  if (!wipeArm) { wipeArm = 1; e.target.textContent = 'Click again to confirm wipe'; setTimeout(() => { wipeArm = 0; e.target.textContent = 'Wipe module progress'; }, 3500); return; }
  S.mods[MOD.id] = { nodes: {}, cards: {}, drills: {}, chal: {} }; wipeArm = 0;
  e.target.textContent = 'Wipe module progress'; save(); renderAll(); toast('Trail wiped');
});

// ============ ASK AI ============
const AIS = [
  { id: 'claude', name: 'Claude', url: 'https://claude.ai/new' },
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/' },
  { id: 'copilot', name: 'Copilot', url: 'https://copilot.microsoft.com/' }
];
function context() {
  if (!MOD) return '';
  if (VIEW === 'blackbook' && DRILL) return `I'm drilling "${DRILL.title}" from memory.\nTARGET:\n${DRILL.code}\n\nMY ATTEMPT:\n${dEd ? dEd.getValue() : ''}`;
  if (VIEW === 'terminal' && CH) return `I'm in my ${chLang(CH)} terminal. ${CH.task ? 'MISSION: ' + CH.task + '\nEXPECTED OUTPUT:\n' + (CH.expect || '') : 'Scratchpad.'}\nMY CODE:\n${tEd ? tEd.getValue() : ''}\nLAST OUTPUT:\n${$('#tOut').textContent.slice(0, 1500)}`;
  if (VIEW === 'burner' && curCard) return `Flashcard. Q: ${curCard.q}\nA: ${curCard.a}`;
  const n = MOD.nodes.find(x => x.id === NODE);
  return n ? `I'm studying ${n.code}: ${n.name}.\nMY NOTES:\n${(n.md || '').slice(0, 6000)}` : '';
}
function buildPrompt(q) {
  return `You are my exam coach for ${MOD ? MOD.name + ' (' + MOD.code + ')' : 'my university module'} at Université des Mascareignes. Call me "Sir". Be concise: short bullets, small code snippets only when useful, under 200 words unless I ask for more.\n\nMY QUESTION: ${q}\n\n--- CONTEXT ---\n${context()}`;
}
const getAI = () => { try { return localStorage.getItem('lw-ai') || 'claude'; } catch (e) { return 'claude'; } };
const setAI = v => { try { localStorage.setItem('lw-ai', v); } catch (e) {} };
const aiOptions = (withGem) => AIS.map(a => `<option value="${a.id}">${a.name}</option>`).join('') + (withGem ? '<option value="gemini-app">Gemini in-app ✦</option>' : '');
function refreshAsk() {
  const hasKey = !!(window.LW && LW.gemini && LW.gemini.key());
  const sel = $('#aiSel'), cur = getAI();
  sel.innerHTML = aiOptions(hasKey);
  sel.value = [...sel.options].some(o => o.value === cur) ? cur : 'claude';
  $('#ctxPrev').textContent = context() || '(nothing open yet)';
  $('#aiGo').textContent = sel.value === 'gemini-app' ? 'Ask in-app' : 'Copy & open ' + (AIS.find(a => a.id === sel.value) || AIS[0]).name;
}
$('#aiSel').addEventListener('change', e => { setAI(e.target.value); refreshAsk(); });
function bubble(text, who) {
  const d = document.createElement('div'); d.className = 'msg ' + (who === 'u' ? 'u' : 'h');
  if (who !== 'u') { const b = document.createElement('b'); b.className = 'who'; b.textContent = 'GEMINI'; d.append(b); }
  const s = document.createElement('span'); s.textContent = text; d.append(s);
  $('#msgs').append(d); $('#msgs').scrollTop = 1e9; return s;
}
async function ask(q) {
  if (window.LW && LW.onBump) LW.onBump('ask');
  q = (q || '').trim() || 'Explain this clearly and give me one likely exam question.';
  const choice = $('#aiSel').value;
  if (choice === 'gemini-app') {
    $('#hIn').value = '';
    bubble(q, 'u');
    const out = bubble('Decrypting…');
    try { out.textContent = await LW.gemini.ask(buildPrompt(q)); }
    catch (e) { out.textContent = 'Gemini error: ' + (e.message || e) + '. Check the key in Rig, or that you are online.'; }
    bump('ask'); save(); return;
  }
  const ai = AIS.find(a => a.id === choice) || AIS[0];
  const ok = await copyText(buildPrompt(q), `Copied. Paste into ${ai.name} with Ctrl+V`);
  window.open(ai.url, '_blank', 'noopener');
  if (!ok) toast('Copy failed: select the context box and copy it', true);
  bump('ask'); save();
}
function openHandler(prefill) {
  $('#hand').classList.add('on');
  refreshAsk();
  if (prefill) $('#hIn').value = prefill;
  setTimeout(() => $('#hIn').focus(), 300);
}
const QUICK = ['Explain like I\'m 10', 'Quiz me: 3 questions', 'Exam answer for this', 'What traps lose marks here?'];
$('#quick').innerHTML = QUICK.map(q => `<button class="btn sm" data-q="${esc(q)}">${esc(q)}</button>`).join('');
$('#quick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) ask(b.dataset.q); });
$('#handBtn').addEventListener('click', () => $('#hand').classList.contains('on') ? $('#hand').classList.remove('on') : openHandler());
$('#handX').addEventListener('click', () => $('#hand').classList.remove('on'));
$('#hForm').addEventListener('submit', e => { e.preventDefault(); ask($('#hIn').value); });
$('#hIn').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('#hForm').requestSubmit(); } });

// ============ modules ============
function normModule(m) {
  m.nodes = m.nodes || []; m.cards = m.cards || []; m.drills = m.drills || []; m.challenges = m.challenges || [];
  m.lang = (m.lang || 'none').toLowerCase();
  return m;
}
let BUILTIN = [];
function registry() {
  const list = BUILTIN.filter(b => !VAULT[b.id]).map(b => ({ id: b.id, code: b.code, name: b.name, src: 'built-in' }));
  Object.values(VAULT).forEach(m => list.push({ id: m.id, code: m.code, name: m.name, src: 'vault' }));
  return list.sort((a, b) => a.code.localeCompare(b.code));
}
// exam tiers: 'up' (dated, not over) · 'none' (no date yet) · 'done' (exam over). Exam day itself still counts as 'up'.
// A module holds a LIST of exams: [{n:'Final', d:'2027-01-15'}, ...].
// A plain date string from an older save still reads as a single unnamed exam, so nothing is lost.
function examList(id) {
  const e = (S.exams || {})[id]; if (!e) return [];
  const a = typeof e === 'string' ? [{ n: '', d: e }] : Array.isArray(e) ? e : [];
  return a.filter(x => x && x.d).slice().sort((p, q) => p.d < q.d ? -1 : 1);
}
const TODAY = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
// the next one you have NOT sat yet
function nextExam(id) { return examList(id).find(x => x.d >= TODAY()) || null; }
// days to that next exam. Negative only once every exam on the module is behind you.
function examDays(id) {
  const L = examList(id); if (!L.length) return null;
  const nx = L.find(x => x.d >= TODAY()) || L[L.length - 1];
  return Math.ceil((new Date(nx.d + 'T09:00') - new Date()) / DAY);
}
function examLeft(id) { const t = TODAY(); return examList(id).filter(x => x.d >= t).length; }
function modsByExam(list) {
  const cur = MOD ? MOD.id : null;
  const rows = (list || registry()).map(m => { const d = examDays(m.id); return { m, d, tier: d == null ? 'none' : d >= 0 ? 'up' : 'done' }; });
  const by = t => rows.filter(r => r.tier === t);
  return {
    up: by('up').sort((a, b) => a.d - b.d),
    none: by('none').sort((a, b) => (b.m.id === cur) - (a.m.id === cur) || a.m.code.localeCompare(b.m.code)),
    done: by('done').sort((a, b) => b.d - a.d)
  };
}
function fillModSel() {
  MODS = registry();
  const cur = MOD ? MOD.id : null, g = modsByExam(MODS);
  const opt = (r, tag) => `<option value="${esc(r.m.id)}">${esc(r.m.code)}${tag ? ' · ' + tag : ''}</option>`;
  const grp = (label, rows, tag) => rows.length ? `<optgroup label="${label}">${rows.map(r => opt(r, tag(r))).join('')}</optgroup>` : '';
  const any = g.up.length || g.done.length;
  $('#modSel').innerHTML = !any ? g.none.map(r => opt(r, '')).join('') :
    grp('▲ UPCOMING EXAMS', g.up, r => r.d === 0 ? 'TODAY' : r.d + 'd') + grp('◇ NO DATE YET', g.none, () => '') + grp('✓ EXAM DONE', g.done, () => 'done');
  if (cur && MODS.some(m => m.id === cur)) $('#modSel').value = cur;
}
async function getModule(id) {
  if (VAULT[id]) return normModule(JSON.parse(JSON.stringify(VAULT[id])));
  const b = BUILTIN.find(x => x.id === id);
  if (!b) return null;
  return normModule(await (await fetch(b.file)).json());
}
function renderAll() {
  topbar();
  $('#cardFilter').innerHTML = `<option value="due">Due now</option><option value="all">All cards</option>` +
    MOD.nodes.filter(n => MOD.cards.some(c => c.node === n.id)).map(n => `<option value="${esc(n.id)}">${esc(n.code)} · ${esc(n.name.split(':')[0])}</option>`).join('');
  if (![...$('#cardFilter').options].some(o => o.value === cardFilter)) cardFilter = 'due';
  $('#cardFilter').value = cardFilter;
  openNode(NODE || (MOD.nodes[0] || {}).id);
  renderBurner(true);
  openDrill(DRILL && DRILL.id !== 'adhoc' ? DRILL.id : (MOD.drills[0] || {}).id);
  openChal(CH && CH.id !== 'scratch' ? CH.id : (MOD.challenges[0] || {}).id || 'scratch');
  if (VIEW === 'log') renderLog();
  emit('module', MOD);
}
async function loadModule(id) {
  const entry = MODS.find(m => m.id === id) || MODS[0];
  if (!entry) return;
  MOD = await getModule(entry.id);
  NODE = null; DRILL = null; CH = null; curCard = null; cardFilter = 'due';
  try { localStorage.setItem('lw-mod', MOD.id); } catch (e) {}
  $('#modSel').value = MOD.id;
  renderAll();
}
$('#modSel').addEventListener('change', e => loadModule(e.target.value));

// ============ HOME ============
const TAGS = [
  'silence is the strongest firewall.',
  'study in the dark. strike in the exam.',
  'every node is a door. find the key.',
  'no trace. no panic. full marks.',
  'the pack sleeps. the wolf revises.',
  'root access is earned, not given.',
  'one more card. one more node. one more rank.'
];
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'still online, Sir?' : h < 12 ? 'good morning, Sir.' : h < 18 ? 'good afternoon, Sir.' : 'good evening, Sir.'; };
const Home = (() => {
  let on = false, raf = 0, zapT = 0, tagT = 0, traces = [], packets = [], W = 0, H = 0, ctx = null;
  const reduce = document.documentElement.classList.contains('rm');
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let GO = '61,255,154';
  function layout() {
    GO = (getComputedStyle(document.documentElement).getPropertyValue('--goRGB') || '').trim() || '61,255,154';
    const c = $('#hNet'); if (!c) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    W = c.clientWidth; H = c.clientHeight;
    c.width = W * dpr; c.height = H * dpr;
    ctx = c.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 7; traces = []; packets = [];
    const n = Math.max(8, Math.round(H / 46));
    for (let i = 0; i < n; i++) {
      let x = -20, y = rnd() * H; const pts = [[x, y]];
      while (x < W + 20) {
        x += 40 + rnd() * 140; pts.push([x, y]);
        if (rnd() < .55) { const d = (rnd() < .5 ? -1 : 1) * (14 + rnd() * 30); x += Math.abs(d); y += d; pts.push([x, y]); }
      }
      const segs = []; let len = 0;
      for (let k = 1; k < pts.length; k++) { const l = Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); segs.push(l); len += l; }
      traces.push({ pts, segs, len });
      if (rnd() < .7) packets.push({ t: i, d: rnd() * len, v: 40 + rnd() * 90 });
    }
  }
  function at(tr, d) {
    for (let k = 0; k < tr.segs.length; k++) {
      if (d <= tr.segs[k]) { const a = tr.pts[k], b = tr.pts[k + 1], f = d / tr.segs[k]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; }
      d -= tr.segs[k];
    }
    return tr.pts[tr.pts.length - 1];
  }
  let last = 0;
  function frame(ts) {
    if (!on || !ctx) return;
    const dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(138,151,159,.16)';
    traces.forEach(tr => { ctx.beginPath(); tr.pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke(); });
    ctx.fillStyle = 'rgba(138,151,159,.3)';
    traces.forEach(tr => { const e = tr.pts[tr.pts.length - 1]; ctx.beginPath(); ctx.arc(tr.pts[1][0], tr.pts[1][1], 2, 0, 7); ctx.fill(); });
    packets.forEach(pk => {
      const tr = traces[pk.t]; pk.d = (pk.d + pk.v * dt) % tr.len;
      const [x, y] = at(tr, pk.d), [x2, y2] = at(tr, Math.max(0, pk.d - 26));
      const g = ctx.createLinearGradient(x2, y2, x, y); g.addColorStop(0, `rgba(${GO},0)`); g.addColorStop(1, `rgba(${GO},.9)`);
      ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = `rgb(${GO})`; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
    });
    raf = requestAnimationFrame(frame);
  }
  function zap() {
    if (!on || reduce) return;
    if (window.SFX && SFX.unlocked() && Math.random() < .6) SFX.play('glitch');
    ['#v-home .hwolf', '#v-home .glitch'].forEach(sel => { const el = $(sel); if (!el) return; el.classList.remove('zap'); void el.offsetWidth; el.classList.add('zap'); });
    zapT = setTimeout(zap, 2600 + Math.random() * 4200);
  }
  function typeTag() {
    const el = $('#hTag'); if (!el) return;
    const lines = ['> ' + greet(), ...TAGS.map(t => '> ' + t)];
    let li = 0, ci = 0, del = false;
    const step = () => {
      if (!on) return;
      const txt = lines[li];
      if (!del) { ci++; el.textContent = txt.slice(0, ci); if (ci >= txt.length) { del = true; tagT = setTimeout(step, 2600); return; } }
      else { ci -= 2; el.textContent = txt.slice(0, Math.max(2, ci)); if (ci <= 2) { del = false; li = li === 0 ? 1 + Math.floor(Math.random() * TAGS.length) : 1 + (li % TAGS.length); } }
      tagT = setTimeout(step, del ? 18 : 42);
    };
    if (reduce) { el.textContent = lines[0]; return; }
    step();
  }
  addEventListener('resize', () => { if (on) layout(); });
  document.addEventListener('visibilitychange', () => { if (!on) return; if (document.hidden) cancelAnimationFrame(raf); else { last = performance.now(); raf = requestAnimationFrame(frame); } });
  return {
    active(v) {
      if (v === on) return;
      on = v;
      clearTimeout(zapT); clearTimeout(tagT); cancelAnimationFrame(raf);
      if (on) {
        requestAnimationFrame(() => { layout(); last = performance.now(); if (!reduce) raf = requestAnimationFrame(frame); else frame(last); });
        zapT = setTimeout(zap, 900); typeTag();
      }
    }
  };
})();

async function renderHome() {
  const [base, rname, next] = rankOf(S.xp);
  const pct = next ? Math.min(100, (S.xp - base) / (next[0] - base) * 100) : 100;
  const d = S.days[today()] || {}, c = S.contract || {};
  const ctTotal = (c.cards || 0) + (c.drills || 0) + (c.missions || 0);
  const ctDone = Math.min(d.cards || 0, c.cards || 0) + Math.min(d.drills || 0, c.drills || 0) + Math.min(d.missions || 0, c.missions || 0);
  let lastSync = 0; try { lastSync = +localStorage.getItem('lw-lastsync') || 0; } catch (e) {}
  $('#hStat').innerHTML =
    `<span>operator <b>HADES</b></span><span>rank <b>${esc(rname)}</b></span>` +
    `<span><span class="xb"><i style="width:${pct}%"></i></span> <b>${S.xp}</b> XP</span>` +
    `<span>streak <b>${streak()}d</b></span>` +
    (ctTotal ? `<span>contract <b>${ctDone}/${ctTotal}</b>${S.contractPaid[today()] ? ' ✓' : ''}</span>` : '') +
    `<span>${navigator.onLine ? (lastSync ? 'synced <b>' + new Date(lastSync).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + '</b>' : 'online') : '<b>offline mode</b>'}</span>`;
  let last = null; try { last = JSON.parse(localStorage.getItem('lw-last') || 'null'); } catch (e) {}
  let lastMod = last && MODS.find(m => m.id === last.mod), moved = false;
  // every exam on that module is behind you — point at the nearest one still ahead instead
  if (lastMod) { const d = examDays(lastMod.id);
    if (d != null && d < 0) {
      const up = MODS.map(m => ({ m, d: examDays(m.id) })).filter(r => r.d != null && r.d >= 0).sort((a, b) => a.d - b.d)[0];
      lastMod = up ? up.m : null; if (lastMod) { last = { mod: lastMod.id, view: 'intel' }; moved = true; }
    } }
  const VNAME = { intel: 'Intel', burner: 'Burner', blackbook: 'Blackbook', terminal: 'Terminal', log: 'Breach log', forge: 'Forge', rig: 'Rig' };
  $('#hActs').innerHTML =
    (lastMod ? `<button class="btn go" data-act="resume" data-mod="${esc(lastMod.id)}" data-view="${esc(last.view)}">▶ ${moved ? 'Next up' : 'Resume'} · ${esc(lastMod.code)} ${esc(VNAME[last.view] || '')}</button>` : '') +
    `<button class="btn" data-act="burn">Burn due cards</button><button class="btn" data-act="log">Daily contract</button><button class="btn" data-act="forge">Forge</button><button class="btn ghostbtn" data-act="ghost" data-t="GHOST MODE">GHOST MODE</button>`;
  // module targets
  const box = $('#hTargets');
  const mods = registry();
  const cards = await Promise.all(mods.map(async m => {
    let mod; try { mod = await getModule(m.id); } catch (e) { return ''; }
    const st = S.mods[m.id] || { nodes: {}, cards: {} };
    const hacked = mod.nodes.filter(n => (st.nodes[n.id] || {}).hacked).length;
    const due = mod.cards.filter(k => !(st.cards || {})[k.id] || st.cards[k.id].d <= Date.now()).length;
    const days = examDays(m.id);
    const prog = mod.nodes.length ? Math.round(hacked / mod.nodes.length * 100) : 0;
    return `<button class="tgt" data-mod="${esc(m.id)}"><div class="tc"><b>${esc(m.code)}</b>${days != null ? `<span class="pill${days <= 7 && days >= 0 ? ' red' : ''}">${days > 0 ? 'exam ' + days + 'd' : days === 0 ? 'exam TODAY' : 'done'}</span>` : ''}</div>` +
      `<span class="tn">${esc(m.name)}</span><div class="meter" title="${prog}% hacked"><i style="width:${prog}%"></i></div>` +
      `<div class="tm"><span>${hacked}/${mod.nodes.length} nodes</span><span>${due} cards due</span></div></button>`;
  }));
  box.innerHTML = cards.join('') + '<button class="tgt add" data-act="forge">＋ Forge a new module</button>';
}
$('#hActs').addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'ghost') { setTimeout(() => LW.ghost && LW.ghost.on(), 150); return; }
  if (a === 'resume') {
    // the button carries its own target, so a redirected one does not drop you back on a finished module
    let l = b.dataset.mod ? { mod: b.dataset.mod, view: b.dataset.view || 'intel' } : null;
    if (!l) { try { l = JSON.parse(localStorage.getItem('lw-last')); } catch (er) {} }
    if (l) { if (!MOD || MOD.id !== l.mod) await loadModule(l.mod); go(l.view); }
  }
  if (a === 'burn') { cardFilter = 'due'; go('burner'); }
  if (a === 'log') go('log');
  if (a === 'forge') go('forge');
});
$('#hTargets').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act === 'forge') return go('forge');
  if (b.dataset.mod) { if (!MOD || MOD.id !== b.dataset.mod) await loadModule(b.dataset.mod); go('intel'); }
});
$('#brandBtn').addEventListener('click', () => go('home'));
$('#brandBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go('home'); } });

// ============ public API for uni/forge.js / core/rig.js ============
window.LW = {
  version: APP_VERSION,
  dev: DEV,
  esc, toast, copyText, addXP, save, go,
  get S() { return S; },
  get MOD() { return MOD; },
  get VAULT() { return VAULT; },
  AIS, aiOptions, getAI,
  RUNTIMES,
  modules: () => registry(),
  getModule,
  on: (k, f) => listeners[k].push(f),
  onView: (v, f) => { viewHooks[v] = f; },
  async putModule(mod) {
    mod = normModule(mod); mod.updated = Date.now(); if (S.deletedMods) delete S.deletedMods[mod.id];
    VAULT[mod.id] = mod;
    await Vault.set('vault', VAULT);
    fillModSel(); await loadModule(mod.id);
    save();
  },
  async deleteModule(id) {
    delete VAULT[id]; delete S.mods[id]; (S.deletedMods ||= {})[id] = Date.now();
    await Vault.set('vault', VAULT); save();
    fillModSel(); await loadModule(($('#modSel').value) || (MODS[0] || {}).id);
  },
  // replace everything (restore / sync): keeps the current view
  async replaceAll(state, vault, silent) {
    S = normXP(Object.assign(blank(), state || {}));
    VAULT = vault || {};
    await Vault.set('state', S); await Vault.set('vault', VAULT);
    fillModSel();
    const keep = MOD && MODS.some(m => m.id === MOD.id) ? MOD.id : (MODS[0] || {}).id;
    await loadModule(keep);
    if (!silent) emit('save');
  },
  async wipeAll() { await Vault.del('state'); await Vault.del('vault'); try { localStorage.removeItem('lonewolf-v1'); } catch (e) {} location.reload(); },
  refreshAsk,
  renderLog: () => MOD && renderLog(),
  topbar,
  // used by core/ops.js (Network update)
  bump: k => { bump(k); save(); },
  rankOf, RANKS, today, streak, compare, DAY,
  loadModule,
  openNode: id => { go('intel'); openNode(id); },
  get CH() { return CH; },
  openChal: id => { go('terminal'); openChal(id); },
  openScratch: () => { go('terminal'); openScratch(S.drafts['t:' + MOD.id + ':scratch'] || null); },
  lastNote() {   // which note "Mark last note read" will hit, for display
    let l = (S.x && S.x.lastnode) || null; if (!l) { try { l = JSON.parse(localStorage.getItem('lw-lastnode') || 'null'); } catch (e) {} }
    if (!l || !MODS.some(m => m.id === l.mod)) return null;
    let code = l.code, name = l.name, mc = l.mc;
    if ((!code || !name) && MOD && MOD.id === l.mod) { const n = MOD.nodes.find(x => x.id === l.id); if (n) { code = n.code; name = n.name; } }
    if (!mc) { const m = MODS.find(m => m.id === l.mod); mc = m && (m.code || m.id); }
    const st = ((S.mods[l.mod] || {}).nodes || {})[l.id] || {};
    return { code: code || l.id, name: name || '', mc: mc || '', t: l.t || 0, read: !!st.read };
  },
  examDays, examList, nextExam, examLeft, modsByExam, fillModSel: () => fillModSel(),
  get NODE() { return NODE; },
  // mark any module's node read / hacked from anywhere (Official notes, Radio). Same XP rules as the buttons.
  async markNode(modId, nodeId, kind) {
    const st = ((S.mods[modId] ||= { nodes: {}, cards: {}, drills: {}, chal: {} }).nodes[nodeId] ||= {});
    let changed = false;
    if (!st.read) { st.read = 1; st.t = Date.now(); addXP(10, 'INTEL READ'); bump('read'); changed = true; }
    if (kind === 'hacked' && !st.hacked) { st.hacked = 1; st.t = Date.now(); if (!st.hackedOnce) { st.hackedOnce = 1; addXP(25, 'NODE HACKED'); bump('hack'); } changed = true; }
    if (changed) { save(); if (MOD && MOD.id === modId && VIEW === 'intel') { if (NODE === nodeId) openNode(nodeId); else renderNodes(); } }
    return st;
  },
  nodeState: (modId, nodeId) => ((S.mods[modId] || {}).nodes || {})[nodeId] || {},
  async markLastRead() {
    let l = (S.x && S.x.lastnode) || null; if (!l) { try { l = JSON.parse(localStorage.getItem('lw-lastnode') || 'null'); } catch (e) {} }
    if (!l || !MODS.some(m => m.id === l.mod)) return null;
    if (!MOD || MOD.id !== l.mod) await loadModule(l.mod);
    const n = MOD.nodes.find(x => x.id === l.id); if (!n) return null;
    const st = (M().nodes[n.id] ||= {});
    if (st.read) return { n, already: true };
    st.read = 1; st.t = Date.now(); addXP(10, n.code + ' marked read'); bump('read'); save();
    if (NODE === n.id && VIEW === 'intel') openNode(n.id);
    return { n };
  },
  burn: async id => { if (id && (!MOD || MOD.id !== id)) await loadModule(id); cardFilter = 'due'; go('burner'); }
};

// ============ start ============
(async () => {
  topbar();
  try {
    const st = await Vault.get('state');
    if (st) S = normXP(Object.assign(blank(), st));
    else {
      // migrate v1 (localStorage) progress if present
      try { const raw = localStorage.getItem('lonewolf-v1'); if (raw) { S = Object.assign(blank(), JSON.parse(raw)); await Vault.set('state', S); } } catch (e) {}
    }
    VAULT = (await Vault.get('vault')) || {};
  } catch (e) { toast('Vault unavailable: progress will not persist', true); }
  try { BUILTIN = await (await fetch('modules/index.json')).json(); } catch (e) { BUILTIN = []; }
  fillModSel();
  let last = null; try { last = localStorage.getItem('lw-mod'); } catch (e) {}
  if (last && MODS.some(m => m.id === last)) $('#modSel').value = last;
  if (MODS.length) await loadModule($('#modSel').value);
  else $('#nodeCard').innerHTML = '<div class="empty">No modules yet. Open the Forge to build your first one.</div>';
  ready = true;
  if (!location.hash.startsWith('#link-')) go('home'); // every fresh launch opens on Home
  emit('ready');
})();
}

// LONEWOLF OS · INTEL TABS (v3.3): 📇 Intel cards · 📘 Official notes (lecturer + Ultimate docs, cross-linked to cards) · 🎧 Audio.
// Reading or hearing 80% of a linked section marks its card read, then a blocking prompt asks: hacked or not yet.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, esc = s => LW.esc(s), X = () => O.X(), sfx = n => O.sfx(n), R = () => LW.radio;
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const TABS = [['cards', '📇', 'Intel', 'Mission cards · mark read & hacked'], ['off', '📘', 'Official notes', 'Lecturer + Ultimate docs · cross-checked'], ['aud', '🎧', 'Audio', 'Pick any note · it reads aloud'], ['code', '💻', 'Code', 'Your project · every line explained']];
let TAB = local.get('lw-itab') || 'cards';
const MODID = () => LW.MOD && LW.MOD.id;
const offDocs = mod => O.live(X().rdocs || {}).filter(([id, d]) => d.mod === mod && !id.startsWith('in~')).map(([id, d]) => Object.assign({ id }, d)).sort((a, b) => (b.role === 'ultimate') - (a.role === 'ultimate') || (a.added || 0) - (b.added || 0));
const roleOf = name => /ultimate|exam[\s_-]*notes|cheat|summary|revision/i.test(name) ? 'ultimate' : 'lecturer';
const ROLE = { ultimate: 'ULTIMATE', lecturer: 'LECTURER' };

// ================= tabs =================
function tabs() {
  const host = $('#iTabs'); if (!host) return;
  host.innerHTML = TABS.map(([k, ic, t, d]) => `<button class="fmode${TAB === k ? ' on' : ''}" data-itab="${k}" role="tab" aria-selected="${TAB === k}"><i>${ic}</i><b>${t}</b><small>${d}</small></button>`).join('');
  $('#iCards').hidden = TAB !== 'cards'; $('#iOff').hidden = TAB !== 'off'; $('#iAud').hidden = TAB !== 'aud'; if ($('#iCode')) $('#iCode').hidden = TAB !== 'code';
  if (TAB === 'off') renderOff(); if (TAB === 'aud') renderAud(); if (TAB === 'code' && LW.code) LW.code.render();
  document.body.classList.toggle('cx-on', TAB === 'code');
}
function setTab(k) { TAB = k; local.set('lw-itab', k); sfx('tick'); tabs(); }
document.addEventListener('click', e => { const b = e.target.closest('[data-itab]'); if (b) setTab(b.dataset.itab); });
LW.onView && LW.onView('intel', () => tabs());
LW.on('module', () => { if ($('#v-intel.on')) tabs(); });
LW.on('ready', tabs);

// ================= matching sections ↔ Intel cards =================
const STOP = new Set('the a an and or of to in on for with without how what why when is are be by from at as its it this that your you using use into vs versus part section lecture chapter notes note intro introduction overview basics basic key main more about all every glance must write able'.split(' '));
const GENERIC0 = (['algorithm', 'java', 'exam', 'question', 'program', 'code', 'example', 'rule', 'time', 'operation', 'quick', 'reference', 'summary', 'recipe', 'second', 'efficient', 'which', 'predict', 'output']);
const stem = w => { w = w.replace(/ies$/, 'y').replace(/([^s])s$/, '$1'); if (w.length > 6) w = w.replace(/ing$/, ''); return w.length > 7 ? w.slice(0, 7) : w; };
const GENERIC = new Set(GENERIC0.map(stem));
const toks = s => new Set(s.toLowerCase().replace(/big[\s-]*o\b/g, 'bigo').replace(/^\s*((part|lecture|week|chapter|unit|section)\s*[\w.]+|[a-z]?\d+(\.\d+)*|[a-z](\.\d+)+|[a-z]|last page)\s*[|:.)\-–]?\s+/i, '').split(/[^a-z0-9+#]+/).filter(w => w.length >= 2 && !STOP.has(w)).map(stem));
// section title ↔ card name: shared meaningful words; a word only one card uses is strong evidence. Vague titles fall back to their chapter heading.
function matchLinks(S, nodes) {
  const links = {}, lt = {}, NT = nodes.map(n => ({ n, t: toks(n.name) })), df = {};
  NT.forEach(({ t }) => t.forEach(w => { df[w] = (df[w] || 0) + 1; }));
  const best = title => {
    let b = null, bs = 0; const a = toks(title);
    NT.forEach(({ n, t }) => {
      if (n.code && title.toUpperCase().includes(n.code.toUpperCase())) { if (bs < 9) { b = n; bs = 9; } return; }
      let sh = 0, strong = 0, uniq = 0; a.forEach(w => { if (!t.has(w) || GENERIC.has(w)) return; sh++; if (w.length >= 4) strong++; if (df[w] === 1 && w.length >= 4) uniq++; });
      if (!sh || !strong) return;
      const sc = sh / Math.max(1, Math.min([...a].filter(w => !GENERIC.has(w)).length, [...t].filter(w => !GENERIC.has(w)).length)) + uniq * 0.3;
      if ((sc >= 0.5 || uniq) && sc > bs) { b = n; bs = sc; }
    });
    return b;
  };
  const parents = [];
  S.list.forEach(s => {
    if (s.key < 0) return;
    while (parents.length && parents[parents.length - 1].lvl >= s.lvl) parents.pop();
    let hit = best(s.title);
    if (!hit) for (let i = parents.length - 1; i >= 0 && !hit; i--) hit = best(parents[i].title);
    parents.push(s);
    if (hit && s.track) { links[s.key] = hit.id; lt[s.key] = s.title; }
  });
  return { links, lt };
}

// ================= Official notes =================
let VIEWDOC = null, VIEW = null;   // VIEW = { id, blocks, S, acc:{}, vis:Map, obs }
const curDocKey = () => 'lw-offdoc-' + MODID();
async function renderOff() {
  const host = $('#iOff'), mod = MODID(); if (!host || !mod) return;
  const ds = offDocs(mod); let pick = local.get(curDocKey()); if (!ds.some(d => d.id === pick)) pick = ds[0] && ds[0].id;
  host.innerHTML = `<div class="offwrap"><aside class="offlist">
    <div class="offadd" id="offDrop"><label class="btn go" style="width:100%">＋ Add document<input type="file" id="offFile" accept=".docx,.pdf,.txt,.md" multiple hidden></label><small class="mut">Lecturer slides / notes or your Ultimate notes for <b>${esc(LW.MOD.code)}</b>. Drop files here. The file name decides Lecturer vs Ultimate.</small><p class="mut" id="offStat"></p></div>
    ${['ultimate', 'lecturer'].map(r => { const g = ds.filter(d => (d.role || 'lecturer') === r); return g.length ? `<h4 class="offg">${ROLE[r]}</h4>` + g.map(d => docCard(d, d.id === pick)).join('') : ''; }).join('')}
    ${ds.length ? '' : '<p class="mut" style="margin-top:12px">No official notes for this module yet. Add the lecturer\'s PDFs / slides and your Ultimate Exam Notes .docx.</p>'}
  </aside><section class="offview" id="offView">${pick ? '<p class="mut">Opening…</p>' : '<div class="empty">Add a document to read it here, cross-linked to your Intel cards.</div>'}</section></div>`;
  const fi = $('#offFile'); fi.onchange = () => importFiles([...fi.files]);
  const dz = $('#offDrop'); dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); importFiles([...e.dataTransfer.files]); };
  if (pick) openViewer(pick);
}
function docCard(d, on) {
  const done = Object.keys(d.done || {}).length, linked = new Set(Object.values(d.links || {}).filter(Boolean)).size, secN = Object.values(d.links || {}).filter(Boolean).length;
  return `<div class="offdoc${on ? ' on' : ''}" data-odoc="${d.id}"><div><b>${esc(d.title)}</b><small>${secN ? `${done}/${secN} linked sections cleared · ${linked} card${linked === 1 ? '' : 's'}` : 'no sections linked yet'} · ${(d.kind || '').toUpperCase()}${d.cloud ? '' : ' · <span style="color:var(--amber)">this device</span>'}</small><i class="rdpr"><i style="width:${secN ? done / secN * 100 : 0}%"></i></i></div>
    <div class="offdocb"><button class="chip sm" data-orole="${d.id}" title="Switch Lecturer / Ultimate">${ROLE[d.role || 'lecturer']}</button><button class="btn sm" data-odel="${d.id}" aria-label="Delete">✕</button></div></div>`;
}
async function importFiles(files) {
  const st = $('#offStat'), say = m => { if (st) st.textContent = m; }, mod = MODID(), nodes = LW.MOD.nodes;
  let last = null;
  for (const f of files) {
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    try {
      say(`Reading ${f.name}…`);
      const parsed = ext === 'docx' ? await R().parseDocx(await f.arrayBuffer(), f.name) : ext === 'pdf' ? await R().parsePdf(await f.arrayBuffer(), f.name, (i, n) => say(`${f.name}: page ${i}/${n}…`)) : ['txt', 'md'].includes(ext) ? R().parseMd(await f.text(), f.name.replace(/\.[^.]+$/, '')) : null;
      if (!parsed) throw new Error(ext === 'doc' ? 'Old .doc: save it as .docx first' : 'Use .docx, .pdf, .txt or .md');
      const role = roleOf(f.name);
      let m = null;
      last = await R().addDoc(parsed, { kind: ext, tr: 'uni', extra: { mod, role }, link: (blocks, S) => (m = matchLinks(S, nodes)).links });
      if (m) { X().rdocs[last].lt = m.lt; LW.save(); }
      sfx('granted'); LW.toast(`📘 ${ROLE[role]} · ${Object.keys(m ? m.links : {}).length} sections linked to cards`);
    } catch (e) { LW.toast(`${f.name}: ${e.message || 'could not read it'}`, true); sfx('denied'); }
  }
  say(''); if (last) local.set(curDocKey(), last); renderOff();
}
async function openViewer(id) {
  const v = $('#offView'); if (!v) return;
  local.set(curDocKey(), id); $$('.offdoc').forEach(c => c.classList.toggle('on', c.dataset.odoc === id));
  const d = X().rdocs[id], t = await R().getText(id);
  if (!t) { v.innerHTML = `<div class="empty">This document's text hasn't reached this device yet.<br><small class="mut">It syncs once the device that added it is online (and the one-time Radio SQL is set up).</small></div>`; return; }
  if (VIEW && VIEW.obs) VIEW.obs.disconnect();
  const items = R().itemize(t.blocks), S = R().sections(t.blocks, items);
  VIEW = { id, blocks: t.blocks, S, acc: {}, vis: new Map(), hits: [], hi: 0 };
  const toc = S.list.filter(s => s.key >= 0 && s.lvl <= 2);
  v.innerHTML = `<div class="offbar"><div class="offt"><button class="chip sm" data-orole="${id}">${ROLE[d.role || 'lecturer']}</button><b>${esc(d.title)}</b><small id="offProg"></small></div>
    <div class="offtools"><select class="sel" id="offToc" aria-label="Contents"><option value="">Contents…</option>${toc.map(s => `<option value="${s.key}">${s.lvl === 2 ? '  ' : ''}${esc(clip(s.title, 60))}</option>`).join('')}</select>
    <input class="inp" id="offFind" type="search" placeholder="Search…" aria-label="Search this document"><small class="mut" id="offHits"></small><button class="btn sm go" id="offListen">🎧 Listen from here</button></div>
    <div class="offnow" id="offNow" hidden></div></div>
    <div class="offdocv" id="offDoc">${renderDoc(t.blocks, S, d)}</div>`;
  paintProg();
  $('#offToc').onchange = e => { if (e.target.value !== '') jump(+e.target.value); e.target.value = ''; };
  const fd = $('#offFind'); fd.oninput = () => find(fd.value); fd.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); nextHit(); } };
  $('#offListen').onclick = () => { const key = topSection(); sfx('uplink'); R().playSection(id, key); setTimeout(nowStrip, 300); };
  observe(); nowStrip();
  if (d.rsec != null && $('#os-' + d.rsec)) setTimeout(() => jump(d.rsec, true), 60);
}
function renderDoc(blocks, S, d) {
  let h = '', front = [], open = false, ul = false;
  const flushFront = () => { if (front.length) { h += `<details class="offfront"><summary>Cover &amp; contents · not read aloud</summary>${front.map(b => `<p>${esc(b.t)}</p>`).join('')}</details>`; front = []; } };
  const closeUl = () => { if (ul) { h += '</ul>'; ul = false; } };
  blocks.forEach((b, i) => {
    if (b.k === 'cover' || b.k === 'toc') { closeUl(); front.push(b); return; }
    flushFront();
    if (/^h[123]$/.test(b.k)) { closeUl(); if (open) h += '</div>'; open = true; const sec = S.map[i]; h += `<div class="osec${(d.done || {})[i] ? ' done' : ''}" data-sec="${i}" id="os-${i}"><${b.k === 'h1' ? 'h2' : b.k === 'h2' ? 'h3' : 'h4'} class="osh">${esc(b.t)}${sec && sec.track ? `<span class="olink" data-olk="${i}">${linkChip(d, i)}</span>` : ''}</${b.k === 'h1' ? 'h2' : b.k === 'h2' ? 'h3' : 'h4'}>`; return; }
    if (!open) { open = true; h += `<div class="osec" data-sec="-1" id="os--1">`; }
    if (b.k === 'li') { if (!ul) { h += '<ul>'; ul = true; } h += `<li>${esc(b.t)}</li>`; return; }
    closeUl();
    if (b.k === 'code') h += `<pre class="ocode">${esc(b.t)}</pre>`;
    else if (b.k === 'row') { const c = b.t.split('. — '); h += `<div class="orow" style="grid-template-columns:${c.length > 1 ? `minmax(120px,${c.length > 2 ? 1 : 0.6}fr) repeat(${c.length - 1},minmax(0,1fr))` : '1fr'}">${c.map(x => `<span>${esc(x)}</span>`).join('')}</div>`; }
    else h += `<p>${esc(b.t)}</p>`;
  });
  closeUl(); flushFront(); if (open) h += '</div>';
  return h;
}
function linkChip(d, key) {
  const node = (d.links || {})[key];
  if (!node) return `<button class="ochip add" data-orel="${key}">＋ link card</button>`;
  const n = LW.MOD.nodes.find(x => x.id === node); if (!n) return `<button class="ochip add" data-orel="${key}">＋ link card</button>`;
  const st = LW.nodeState(d.mod, node);
  return `<button class="ochip ${st.hacked ? 'hk' : st.read ? 'rd' : ''}" data-ojump="${node}" title="Open this card">${st.hacked ? '★' : st.read ? '✓' : '○'} ${esc(n.code)}</button><button class="ochip edl" data-orel="${key}" title="Change link" aria-label="Change link">✎</button>${(d.done || {})[key] ? '<span class="odone">CLEARED</span>' : ''}`;
}
function refreshChips() {
  if (!VIEW) return; const d = X().rdocs[VIEW.id]; if (!d) return;
  $$('#offDoc [data-olk]').forEach(el => { const k = +el.dataset.olk; el.innerHTML = linkChip(d, k); el.closest('.osec').classList.toggle('done', !!(d.done || {})[k]); });
  paintProg();
}
function paintProg() { const p = $('#offProg'); if (!p || !VIEW) return; const d = X().rdocs[VIEW.id], L = Object.values(d.links || {}).filter(Boolean).length, D = Object.keys(d.done || {}).length; p.textContent = `${D}/${L} linked sections cleared · ${VIEW.S.list.length} sections · ~${Math.round((d.words || 0) / 230)} min read`; }
function jump(key, quiet) { const el = $('#os-' + key); if (!el) return; const host = $('#v-intel'), r = el.getBoundingClientRect(), bar = $('.offbar'); host.scrollTop += r.top - (bar ? bar.getBoundingClientRect().bottom : 120) - 8; if (!quiet) { el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1400); } }
function topSection() { const bar = $('.offbar'), y = bar ? bar.getBoundingClientRect().bottom + 20 : 160; let key = -1; $$('#offDoc .osec').forEach(s => { if (s.getBoundingClientRect().top <= y) key = +s.dataset.sec; }); return key; }
function find(q) {
  $$('#offDoc .hit').forEach(e => e.classList.remove('hit')); VIEW.hits = []; VIEW.hi = 0; const h = $('#offHits');
  q = q.trim().toLowerCase(); if (q.length < 2) { h.textContent = ''; return; }
  $$('#offDoc p, #offDoc li, #offDoc .orow, #offDoc .osh, #offDoc pre').forEach(e => { if (e.textContent.toLowerCase().includes(q)) { e.classList.add('hit'); VIEW.hits.push(e); } });
  h.textContent = VIEW.hits.length ? `1/${VIEW.hits.length}` : 'no hits'; if (VIEW.hits.length) scrollTo(VIEW.hits[0]);
}
function nextHit() { if (!VIEW.hits.length) return; VIEW.hi = (VIEW.hi + 1) % VIEW.hits.length; $('#offHits').textContent = `${VIEW.hi + 1}/${VIEW.hits.length}`; scrollTo(VIEW.hits[VIEW.hi]); }
function scrollTo(el) { const host = $('#v-intel'), r = el.getBoundingClientRect(); host.scrollTop += r.top - innerHeight * 0.35; }

// reading tracker: time a linked section actually spends on screen (tab visible, app in front)
function observe() {
  VIEW.obs = new IntersectionObserver(es => es.forEach(e => { const k = +e.target.dataset.sec; if (e.isIntersecting && e.intersectionRect.height > Math.min(innerHeight * 0.35, e.boundingClientRect.height * 0.5)) VIEW.vis.set(k, 1); else VIEW.vis.delete(k); }), { threshold: [0, 0.1, 0.25, 0.5, 0.75, 1] });
  $$('#offDoc .osec').forEach(s => VIEW.obs.observe(s));
}
let lastRsec = null;
setInterval(() => {
  if (!VIEW || TAB !== 'off' || document.hidden || !$('#v-intel.on') || $('#iOff').hidden || $('#hackQ')) return;
  const d = X().rdocs[VIEW.id]; if (!d) return;
  const top = topSection(); if (top !== lastRsec) { lastRsec = top; d.rsec = top; LW.save(); }
  const vis = [...VIEW.vis.keys()]; if (!vis.length) return;
  vis.forEach(k => {
    const sec = VIEW.S.map[k], node = (d.links || {})[k]; if (!sec || !sec.track || !node || (d.done || {})[k]) return;
    VIEW.acc[k] = (VIEW.acc[k] || 0) + 1 / vis.length;
    if (VIEW.acc[k] >= Math.max(8, sec.words / 230 * 60 * 0.45)) { (d.done ||= {})[k] = 1; d.t = Date.now(); LW.save(); cleared(VIEW.id, k, 'read'); }
  });
}, 1000);
function nowStrip() {
  const n = $('#offNow'); if (!n || !VIEW) return; const s = R().state;
  if (s.id !== VIEW.id || !s.playing) { n.hidden = true; return; }
  n.hidden = false; n.innerHTML = `<span>🎧</span><b>${esc(clip(s.line, 90))}</b><button class="btn sm" data-rx="pause">⏸</button>`;
}
addEventListener('lw-radio', () => { nowStrip(); if (TAB === 'aud' && !$('#iAud').hidden) paintAudNow(); });

// relink a section by hand
function relink(key) {
  const d = X().rdocs[VIEW.id], el = $(`[data-olk="${key}"]`); if (!el) return;
  el.innerHTML = `<select class="sel sm" data-orsel="${key}"><option value="">— no card —</option>${LW.MOD.nodes.map(n => `<option value="${n.id}"${(d.links || {})[key] === n.id ? ' selected' : ''}>${esc(n.code)} · ${esc(clip(n.name, 40))}</option>`).join('')}</select>`;
  const s = el.querySelector('select'); s.focus();
  s.onchange = () => { d.links ||= {}; d.lt ||= {}; if (s.value) { d.links[key] = s.value; d.lt[key] = VIEW.S.map[key].title; } else { d.links[key] = null; } d.t = Date.now(); LW.save(); refreshChips(); sfx('tick'); };
  s.onblur = () => setTimeout(refreshChips, 150);
}
document.addEventListener('click', e => {
  const t = e.target;
  const od = t.closest('[data-odoc]'); if (od && !t.closest('button')) { openViewer(od.dataset.odoc); return; }
  const ro = t.closest('[data-orole]'); if (ro) { const d = X().rdocs[ro.dataset.orole]; d.role = d.role === 'ultimate' ? 'lecturer' : 'ultimate'; d.t = Date.now(); LW.save(); renderOff(); return; }
  const dl = t.closest('[data-odel]'); if (dl) { if (dl.dataset.arm !== '1') { dl.dataset.arm = '1'; dl.textContent = 'delete?'; return; } const id = dl.dataset.odel; if (R().state.id === id) R().pause(true); X().rdocs[id] = { del: 1, t: Date.now() }; LW.save(); renderOff(); return; }
  const oj = t.closest('[data-ojump]'); if (oj) { setTab('cards'); LW.openNode(oj.dataset.ojump); return; }
  const rl = t.closest('[data-orel]'); if (rl) { relink(+rl.dataset.orel); return; }
  const rx = t.closest('[data-rx]'); if (rx) { const a = rx.dataset.rx; if (a === 'pause') R().pause(); else if (a === 'play') R().play(); else if (a === 'prev') R().step(-1); else if (a === 'next') R().step(1); else if (a === 'sec-') R().section(-1); else if (a === 'sec+') R().section(1); else if (a === 'full') O.open('radio', { doc: R().state.id }); return; }
});
addEventListener('lw-synced', () => { if (TAB === 'off' && VIEW && $('#v-intel.on')) refreshChips(); });

// ================= Intel card → official notes =================
LW.onNodeOpen = (n, mod) => {
  const host = $('#nodeOff'); if (!host) return;
  const refs = offDocs(mod.id).flatMap(d => Object.entries(d.links || {}).filter(([, v]) => v === n.id).map(([k]) => ({ d, k: +k, title: (d.lt || {})[k] || 'section' })));
  if (!refs.length) { host.innerHTML = ''; return; }
  host.innerHTML = `<span class="offref"><button class="btn" id="offRefBtn">📘 Official · ${refs.length}</button><span class="offmenu" id="offMenu" hidden>${refs.map((r, i) => `<button data-oref="${i}"><small>${ROLE[r.d.role || 'lecturer']}</small>${esc(clip(r.title, 48))}</button>`).join('')}</span></span>`;
  $('#offRefBtn').onclick = () => { if (refs.length === 1) return goOfficial(refs[0].d.id, refs[0].k); $('#offMenu').hidden = !$('#offMenu').hidden; };
  host.querySelectorAll('[data-oref]').forEach(b => b.onclick = () => { const r = refs[+b.dataset.oref]; goOfficial(r.d.id, r.k); });
};
async function goOfficial(docId, key) { local.set(curDocKey(), docId); TAB = 'off'; local.set('lw-itab', 'off'); tabs(); for (let i = 0; i < 40 && !(VIEW && VIEW.id === docId && $('#os-' + key)); i++) await new Promise(r => setTimeout(r, 50)); jump(key); }

// ================= Audio tab =================
function renderAud() {
  const host = $('#iAud'), mod = MODID(); if (!host || !mod) return;
  const ds = offDocs(mod), nodes = LW.MOD.nodes;
  host.innerHTML = `<div class="audnow" id="audNow"></div>
  <div class="opgrid" style="margin-top:14px">
    <div class="box"><h3>OFFICIAL NOTES</h3>${ds.map(d => { const pc = d.n ? Math.round((d.pos || 0) / Math.max(1, d.n - 1) * 100) : 0; return `<button class="audit" data-aplay="${d.id}"><span class="ap">▶</span><span><b>${esc(clip(d.title, 60))}</b><small>${ROLE[d.role || 'lecturer']} · ${pc}% · ~${Math.round((d.words || 0) / 150)} min</small></span></button>`; }).join('') || '<p class="mut">None yet: add them in 📘 Official notes.</p>'}</div>
    <div class="box"><h3>INTEL NOTES</h3><button class="audit all" data-aintel="all"><span class="ap">▶</span><span><b>Whole module · ${nodes.length} cards</b><small>every card, in order</small></span></button>
      <div class="audnodes">${nodes.map(n => { const st = LW.nodeState(mod, n.id); return `<button class="audit" data-aintel="${n.id}"><span class="ap">▶</span><span><b>${esc(n.code)} · ${esc(clip(n.name, 44))}</b><small>${st.hacked ? '★ hacked' : st.read ? '✓ read' : '○ not read'}</small></span></button>`; }).join('')}</div></div>
  </div><p class="mut" style="margin-top:10px">Hearing 80% of a note marks its card read, then asks if it's hacked. Keeps playing while you use the rest of the app.</p>`;
  paintAudNow();
}
function paintAudNow() {
  const n = $('#audNow'); if (!n) return; const s = R().state;
  if (!s.id) { n.innerHTML = '<div class="audidle">🎧 Pick a note below. It starts reading right away.</div>'; return; }
  const pc = s.n > 1 ? s.i / (s.n - 1) * 100 : 0, rate = R().rate;
  n.innerHTML = `<div class="audt"><small>${s.playing ? 'NOW READING' : 'PAUSED'}</small><b>${esc(clip(s.title, 70))}</b><p>${esc(s.line)}</p></div>
    <div class="rdctl"><button class="btn sm" data-rx="sec-">⏮</button><button class="btn sm" data-rx="prev">◀</button><button class="btn go rdplay${s.playing ? ' on' : ''}" data-rx="${s.playing ? 'pause' : 'play'}">${s.playing ? '⏸' : '▶'}</button><button class="btn sm" data-rx="next">▶</button><button class="btn sm" data-rx="sec+">⏭</button></div>
    <div class="rdprog"><i style="width:${pc}%"></i></div>
    <div class="row2" style="justify-content:space-between"><small class="mut">${s.i + 1} / ${s.n}</small><span class="row2"><select class="sel sm" id="audRate">${[0.75, 0.9, 1, 1.15, 1.25, 1.5, 1.75, 2].map(r => `<option value="${r}"${rate == r ? ' selected' : ''}>${r}×</option>`).join('')}</select><button class="btn sm" data-rx="full">Full player ↗</button></span></div>`;
  $('#audRate').onchange = e => R().setRate(+e.target.value);
  $$('[data-aplay],[data-aintel]').forEach(b => { const id = b.dataset.aplay || `in~${MODID()}~${b.dataset.aintel}`; b.classList.toggle('on', s.id === id); });
}
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-aplay],[data-aintel]'); if (!a) return;
  let id = a.dataset.aplay; if (!id) id = await R().ensureIntelDoc(MODID(), a.dataset.aintel); if (!id) return LW.toast('Nothing to read there', true);
  const s = R().state; if (s.id === id && s.playing) { R().pause(); return; }
  if (await R().load(id)) { sfx('uplink'); R().play(); }
});

// ================= section cleared → read + the hack question =================
const Q = (() => { try { return JSON.parse(local.get('lw-hackq') || '[]'); } catch (e) { return []; } })();
const saveQ = () => local.set('lw-hackq', JSON.stringify(Q));
async function cleared(docId, key, how) {
  const d = X().rdocs[docId]; if (!d) return; const node = (d.links || {})[key]; if (!node) return;
  await LW.markNode(d.mod, node, 'read');
  refreshChips(); if (TAB === 'aud' && !$('#iAud').hidden) renderAud();
  if (LW.nodeState(d.mod, node).hacked) { LW.toast('✓ Section cleared'); return; }
  if (Q.some(q => q.mod === d.mod && q.node === node)) return;
  Q.push({ mod: d.mod, node, how, doc: d.kind === 'intel' ? 'Intel note' : (d.role === 'ultimate' ? 'Ultimate · ' : d.role === 'lecturer' ? 'Lecturer · ' : '') + d.title, sec: d.kind === 'intel' ? '' : (d.lt || {})[key] || '', t: Date.now() }); saveQ(); showQ();
}
async function showQ() {
  while (Q.length && LW.nodeState(Q[0].mod, Q[0].node).hacked) Q.shift(); saveQ();
  let m = $('#hackQ'); if (!Q.length) { if (m) m.remove(); return; }
  const q = Q[0]; let n = null; try { n = (await LW.getModule(q.mod)).nodes.find(x => x.id === q.node); } catch (e) {}
  if (!n) { Q.shift(); saveQ(); return showQ(); }
  if (!m) { m = document.createElement('div'); m.id = 'hackQ'; m.className = 'hackq'; m.setAttribute('role', 'alertdialog'); m.setAttribute('aria-modal', 'true'); document.body.append(m); sfx('popup'); if (navigator.vibrate) try { navigator.vibrate(80); } catch (e) {} }
  m.innerHTML = `<div class="hqbox"><small class="hqk">SECTION CLEARED · ${q.how === 'heard' ? '🎧 HEARD' : '📘 READ'}</small>
    <div class="hqcode">${esc(n.code)}</div><h2>${esc(n.name)}</h2>
    <p class="mut">${esc(clip(q.doc, 50))}${q.sec ? ' › ' + esc(clip(q.sec, 60)) : ''}<br>Card marked <b style="color:var(--go)">read</b> (+10 XP).</p>
    <p class="hqq">Could you explain it right now, without the notes?</p>
    <div class="hqbtns"><button class="btn go" data-hq="1">★ HACKED <small>+25 XP</small></button><button class="btn" data-hq="0">Not yet <small>keep it as read</small></button></div>
    ${Q.length > 1 ? `<small class="mut">${Q.length - 1} more waiting</small>` : ''}</div>`;
  m.querySelector('[data-hq="1"]').focus();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-hq]'); if (!b || !Q.length) return;
  const q = Q.shift(); saveQ();
  if (b.dataset.hq === '1') { await LW.markNode(q.mod, q.node, 'hacked'); sfx('breach'); } else sfx('tick');
  refreshChips(); if (TAB === 'aud' && !$('#iAud').hidden) renderAud(); showQ();
}, true);
// nothing else in the app works until it's answered
['keydown', 'keyup'].forEach(ev => document.addEventListener(ev, e => { const m = $('#hackQ'); if (!m) return; if (m.contains(e.target) && ['Tab', 'Enter', ' '].includes(e.key)) return; if (e.key === 'Tab') { e.preventDefault(); const bs = [...m.querySelectorAll('button')]; const i = bs.indexOf(document.activeElement); bs[(i + 1) % bs.length].focus(); } e.stopPropagation(); if (e.key !== 'Tab') e.preventDefault(); }, true));
LW.on('ready', () => setTimeout(showQ, 1200));
addEventListener('lw-synced', () => { if (Q.length) showQ(); });

LW.official = { cleared, matchLinks, setTab, goOfficial, get tab() { return TAB; }, debug: { Q, showQ } };
}

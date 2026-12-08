// LONEWOLF OS · OFF-GRID tools (v4.1): Dead drop · Write · Workshop · Body · Week wrapped · Excel export · Write sprint · Notifications
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, X = () => O.X(), esc = s => LW.esc(s), sfx = n => O.sfx(n), OG = () => LW.og;
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const today = () => LW.today(), live = k => O.live(X()[k] || {}).map(([id, v]) => Object.assign({ id }, v));
const words = t => (String(t).match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
const when = ts => { const d = new Date(ts), h = d.getHours(); return { date: OG().nice(O.dkey(d)), time: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), part: h < 5 ? 'late night' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night' }; };
const IDB = (() => { let p; const db = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('lonewolf-og', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const op = async (m, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('f', m), q = fn(t.objectStore('f')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: k => op('readonly', s => s.get(k)), put: (k, v) => op('readwrite', s => s.put(v, k)), del: k => op('readwrite', s => s.delete(k)) }; })();

// =====================================================================
// DEAD DROP: notes that remember WHEN and WHAT you were doing
// =====================================================================
const KINDS = { idea: '💡 Idea', quote: '❝ Quote', story: '✍ Story', build: '🔧 Build', note: '◆ Note' };
function context() {
  const c = { side: OG().side(), t: Date.now() }, v = $('.view.on'), view = v ? v.id.slice(2) : '';
  if (LW.reader && LW.reader.state) { const r = LW.reader.state; c.book = { id: r.id, title: r.title, page: r.page }; c.doing = `reading “${r.title}”, page ${r.page}`; }
  else if (LW.lockin && LW.lockin.active) { const s = LW.lockin.state; c.doing = `in a lock-in (${(O.TRACKS[s.tr] || {}).name || s.tr})`; }
  else if (window.__sprint) c.doing = 'in a write sprint';
  else if (LW.radio && LW.radio.state.playing) { c.doing = `listening to “${clip(LW.radio.state.title, 40)}”`; c.radio = LW.radio.state.id; }
  else if (view === 'op' && O.CUR) { c.page = O.CUR.id; c.doing = `on ${($('#opTitle') || {}).textContent || O.CUR.id}`; }
  else if (view) { c.view = view; c.doing = `on ${view}${LW.MOD ? ' · ' + LW.MOD.code : ''}`; }
  const ts = OG().tasksOn(today()).filter(t => OG().isDone(t, today())).sort((a, b) => (b.done || 0) - (a.done || 0))[0]; if (ts) c.after = ts.title;
  const sp = OG().split()[OG().wd(today())]; if (sp && !/rest/i.test(sp)) c.gym = sp;
  return c;
}
function compose(pre = {}) {
  if ($('.ddsheet')) return; const ctx = context(); const el = document.createElement('div'); el.className = 'ddsheet';
  el.innerHTML = `<div class="ddbox"><div class="ddh"><b>◆ DEAD DROP</b><small>${esc(ctx.doing || 'quick note')}</small><button class="btn sm" id="ddX">✕</button></div>
    <textarea class="inp" id="ddT" rows="4" placeholder="${pre.kind === 'quote' ? 'Type the line from the book…' : 'Drop it here before it\'s gone…'}">${esc(pre.text || '')}</textarea>
    <div class="chips" id="ddK">${Object.entries(KINDS).map(([k, l]) => `<button class="chip${(pre.kind || (ctx.book ? 'quote' : 'idea')) === k ? ' on' : ''}" data-k="${k}">${l}</button>`).join('')}</div>
    <div class="row2">${('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) ? '<button class="btn sm" id="ddMic">🎤</button>' : ''}<button class="btn go" id="ddGo" style="flex:1">Drop it</button></div></div>`;
  document.body.append(el); const T = el.querySelector('#ddT'); setTimeout(() => T.focus(), 50); sfx('popup');
  el.querySelector('#ddK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; el.querySelectorAll('#ddK .chip').forEach(c => c.classList.toggle('on', c === b)); };
  el.querySelector('#ddX').onclick = () => el.remove(); el.onclick = e => { if (e.target === el) el.remove(); };
  const mic = el.querySelector('#ddMic'); if (mic) mic.onclick = () => { const SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = new SR(); r.lang = 'en-GB'; r.interimResults = true; mic.textContent = '● REC'; const base = T.value ? T.value + ' ' : ''; r.onresult = e => { T.value = base + [...e.results].map(x => x[0].transcript).join(' '); }; r.onend = () => { mic.textContent = '🎤'; }; r.start(); };
  el.querySelector('#ddGo').onclick = () => { const text = T.value.trim(); if (!text) return T.focus(); const k = (el.querySelector('#ddK .on') || {}).dataset?.k || 'idea';
    X().drops[O.uid()] = { text, k, ctx, t: Date.now() }; LW.save(); sfx('granted'); el.remove(); LW.toast('◆ Dropped'); if (O.onOp('drop')) O.PAGES.drop.r($('#opBody')); };
}
// the floating ◆ (always there) + Alt+D
function fab() { if ($('#ddFab')) return; document.body.insertAdjacentHTML('beforeend', '<button class="ddfab" id="ddFab" aria-label="Dead drop (Alt+D)" title="Dead drop · Alt+D">◆</button>'); $('#ddFab').onclick = () => compose(); }
addEventListener('keydown', e => { if (e.altKey && (e.key === 'd' || e.key === 'D')) { e.preventDefault(); compose(); } });
let DF = 'all', DQ = '';
O.page('drop', 'Dead drop', 'Ideas, quotes and lines, caught the moment they happen. Tap one to see when and what you were doing.', body => {
  const ds = live('drops').filter(d => DF === 'all' || d.k === DF).filter(d => !DQ || d.text.toLowerCase().includes(DQ)).sort((a, b) => b.t - a.t);
  body.innerHTML = `<div class="row2 ddbar"><button class="btn go" id="ddNew">◆ New drop</button><div class="chips" style="margin:0">${[['all', 'All'], ...Object.entries(KINDS)].map(([k, l]) => `<button class="chip${DF === k ? ' on' : ''}" data-df="${k}">${l}</button>`).join('')}</div><input class="inp" id="ddQ" type="search" placeholder="Search…" value="${esc(DQ)}" style="max-width:220px;margin:0"></div>
    <div class="ddgrid">${ds.map(d => { const w = when(d.t); return `<button class="ddcard k-${d.k}" data-dd="${d.id}"><small>${KINDS[d.k] || '◆'} · ${w.date} · ${w.time}</small><p>${esc(clip(d.text, 220))}</p>${d.ctx && d.ctx.doing ? `<em>${esc(clip(d.ctx.doing, 60))}</em>` : ''}</button>`; }).join('') || '<p class="mut">Nothing dropped yet. The ◆ button (bottom right) or Alt+D works anywhere in the app.</p>'}</div>`;
  $('#ddNew').onclick = () => compose(); const q = $('#ddQ'); q.oninput = () => { DQ = q.value.trim().toLowerCase(); clearTimeout(q._t); q._t = setTimeout(() => { O.PAGES.drop.r(body); const n = $('#ddQ'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
});
document.addEventListener('click', e => {
  const f = e.target.closest('[data-df]'); if (f) { DF = f.dataset.df; O.PAGES.drop.r($('#opBody')); return; }
  const c = e.target.closest('[data-dd]'); if (c) dropCard(c.dataset.dd);
});
function dropCard(id) {
  const d = X().drops[id]; if (!d) return; const w = when(d.t), c = d.ctx || {}, m = document.createElement('div'); m.className = 'lkmodal';
  m.innerHTML = `<div class="lkbox ddfull"><small class="ddk">${KINDS[d.k] || '◆'}</small><p class="ddtext">${esc(d.text).replace(/\n/g, '<br>')}</p>
    <div class="ddctx"><div>🕒 <b>${w.date}</b> at <b>${w.time}</b> · ${w.part}</div>${c.doing ? `<div>📍 You were <b>${esc(c.doing)}</b></div>` : ''}${c.after ? `<div>✓ Just after: ${esc(c.after)}</div>` : ''}${c.gym ? `<div>💪 It was ${esc(c.gym)} day</div>` : ''}<div>${c.side === 'uni' ? '🟣 in UNI mode' : '☣ in OFF-GRID mode'}</div></div>
    <div class="row2">${c.book ? `<button class="btn go sm" id="ddBack">↪ Back to page ${c.book.page}</button>` : c.page ? `<button class="btn sm" id="ddBack">↪ Take me back</button>` : ''}<button class="btn sm" id="ddTask">→ Make it a task</button><button class="btn sm" id="ddCodex">→ Writing note</button><button class="btn sm" id="ddShop">→ Workshop idea</button></div>
    <div class="row2" style="margin-top:10px"><button class="btn" id="ddClose" style="flex:1">Close</button><button class="btn red sm" id="ddDel">Delete</button></div></div>`;
  document.body.append(m); const close = () => m.remove(); m.querySelector('#ddClose').onclick = close;
  const bk = m.querySelector('#ddBack'); if (bk) bk.onclick = async () => { close(); if (c.book) { const b = X().books[c.book.id]; if (b) { b.page = c.book.page; LW.save(); } const btn = document.createElement('button'); btn.dataset.bread = c.book.id; btn.hidden = true; document.body.append(btn); btn.click(); btn.remove(); } else if (c.page) O.open(c.page); };
  m.querySelector('#ddTask').onclick = () => { OG().addTask({ title: clip(d.text.replace(/\s+/g, ' '), 140), side: 'og', tr: 'life', due: '' }); close(); LW.toast('Added to your backlog'); };
  m.querySelector('#ddCodex').onclick = () => { X().codex[O.uid()] = { type: 'idea', name: clip(d.text.split('\n')[0], 50), body: d.text, book: N().cur, t: Date.now() }; LW.save(); close(); LW.toast('Added to your writing notes'); };
  m.querySelector('#ddShop').onclick = () => { X().shop[O.uid()] = { name: clip(d.text.split('\n')[0], 60), stage: 'idea', notes: d.text, bom: [], pins: [], snips: [], log: [], t: Date.now() }; LW.save(); close(); LW.toast('New Workshop project (idea)'); };
  m.querySelector('#ddDel').onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure?'; return; } X().drops[id] = { del: 1, t: Date.now() }; LW.save(); close(); if (O.onOp('drop')) O.PAGES.drop.r($('#opBody')); };
}
LW.drop = { compose };

// =====================================================================
// WRITE: a place to pour your brain out. Drafts → copy → paste into your Word manuscript.
// =====================================================================
const N = () => { const n = (X().novel ||= { t: 0 }); if (!n.books) { const id = 'b1'; n.books = { [id]: { title: n.title || '', t: Date.now() } }; n.cur = id; } if (!n.books[n.cur] || n.books[n.cur].del) n.cur = Object.keys(n.books).find(k => !n.books[k].del) || n.cur; return n; };
const BK = () => N().cur;
const NT_TYPES = { character: '👤 Character', place: '🏛 Place', idea: '💡 Idea', research: '🔎 Research', scene: '🎬 Scene', note: '◆ Note' };
const drafts = () => live('chaps').filter(c => (c.book || 'b1') === BK()).sort((a, b) => (b.u || b.t) - (a.u || a.t));
const notes = () => live('codex').filter(c => (c.book || 'b1') === BK());
let NT = 'drafts', NQ = '';
O.page('novel', 'Write', 'Pour your brain out here: drafts, scenes, dialogue, notes. When a draft is ready, copy it into your Word document and keep going there.', body => {
  const n = N(), b = n.books[BK()], ds = drafts(), ns = notes().filter(c => !NQ || (c.name + ' ' + c.body).toLowerCase().includes(NQ)).sort((a, z) => a.name.localeCompare(z.name)), ids = Object.keys(n.books).filter(k => !n.books[k].del);
  body.innerHTML = `<div class="novhead"><input class="inp novtitle" id="nvT" value="${esc(b.title || '')}" placeholder="UNTITLED · tap to name it" maxlength="80"><div class="row2">${ids.length > 1 ? `<select class="sel" id="nvB">${ids.map(k => `<option value="${k}"${k === BK() ? ' selected' : ''}>${esc(n.books[k].title || 'UNTITLED')}</option>`).join('')}</select>` : ''}<button class="btn sm" id="nvNew">＋ New book</button>${ids.length > 1 ? '<button class="btn sm red" id="nvDel">🗑 Delete this book</button>' : '<button class="btn sm red" id="nvClr">Clear this book</button>'}</div></div>
    <div class="box leftoff"><h3>WHERE I LEFT OFF</h3><textarea class="inp" id="nvL" rows="2" placeholder="Last scene, what happens next, the line you were chasing…">${esc(b.left || '')}</textarea>${b.leftT ? `<small class="mut">saved ${when(b.leftT).date} ${when(b.leftT).time}</small>` : ''}</div>
    <div class="row2 wrtabs"><div class="chips" style="margin:0">${[['drafts', `✍ Drafts · ${ds.length}`], ['notes', `📝 Notes · ${notes().length}`]].map(([k, l]) => `<button class="chip${NT === k ? ' on' : ''}" data-nt="${k}">${l}</button>`).join('')}</div><span class="sp"></span>${NT === 'drafts' ? '<button class="btn go" id="dfNew">＋ New draft</button>' : '<button class="btn go" id="cxNew">＋ Note</button>'}</div><div id="nvBody"></div>`;
  const nb = $('#nvBody');
  if (NT === 'drafts') {
    nb.innerHTML = `<div class="dfgrid">${ds.map(d => { const w = words(d.text || d.sum || ''); return `<button class="dfcard${d.moved ? ' moved' : ''}" data-df="${d.id}"><b>${esc(d.name || 'Untitled draft')}</b><small>${w.toLocaleString()} words · ${when(d.u || d.t).date}${d.moved ? ' · ✓ in Word' : ''}</small><p>${esc(clip((d.text || d.sum || '').replace(/\s+/g, ' '), 160)) || '<i>empty</i>'}</p></button>`; }).join('') || '<p class="mut">No drafts yet. Tap <b>＋ New draft</b> and just write. Copy it into Word when it\'s ready.</p>'}</div>`;
  } else {
    nb.innerHTML = `<div class="row2"><input class="inp" id="cxQ" type="search" placeholder="Search notes…" value="${esc(NQ)}" style="margin:0;flex:1"><label class="btn sm">📄 Import from a document<input type="file" id="cxImp" accept=".docx,.md,.txt" hidden></label></div>
      <div class="cxgrid">${ns.map(c => `<button class="cxcard t-${c.type}" data-cxe="${c.id}"><small>${NT_TYPES[c.type] || '◆ Note'}</small><b>${esc(c.name)}</b><p>${esc(clip(c.body || '', 140))}</p></button>`).join('') || '<p class="mut">Characters, places, ideas, research: anything you want to look up while writing. You can also import a .docx: every heading becomes a note.</p>'}</div>`;
    const q = $('#cxQ'); q.oninput = () => { NQ = q.value.trim().toLowerCase(); clearTimeout(q._t); q._t = setTimeout(() => { O.PAGES.novel.r(body); const z = $('#cxQ'); z.focus(); z.setSelectionRange(z.value.length, z.value.length); }, 250); };
    $('#cxImp').onchange = e => e.target.files[0] && importNotes(e.target.files[0]);
  }
  const nn = $('#cxNew'); if (nn) nn.onclick = () => noteEdit(null);
  const dn = $('#dfNew'); if (dn) dn.onclick = () => editor(null);
  $('#nvT').onchange = e => { b.title = e.target.value.trim(); b.t = n.t = Date.now(); LW.save(); };
  $('#nvL').onchange = e => { b.left = e.target.value; b.leftT = b.t = n.t = Date.now(); LW.save(); };
  const sb = $('#nvB'); if (sb) sb.onchange = () => { n.cur = sb.value; n.t = Date.now(); LW.save(); O.PAGES.novel.r(body); };
  $('#nvNew').onclick = () => { const id = 'b' + O.uid(); n.books[id] = { title: '', t: Date.now() }; n.cur = id; n.t = Date.now(); LW.save(); O.PAGES.novel.r(body); setTimeout(() => $('#nvT').focus(), 50); };
  const dl = $('#nvDel'); if (dl) dl.onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = ds.length || notes().length ? `Delete it + ${ds.length} drafts + ${notes().length} notes?` : 'Sure? Tap again'; return; }
    const t = Date.now(); ds.forEach(d => { X().chaps[d.id] = { del: 1, t }; }); notes().forEach(c => { X().codex[c.id] = { del: 1, t }; }); n.books[BK()] = { del: 1, t }; n.cur = ids.find(k => k !== BK()); n.t = t; LW.save(); LW.toast('Book deleted'); O.PAGES.novel.r(body); };
  const cl = $('#nvClr'); if (cl) cl.onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = `Delete ${ds.length} drafts + ${notes().length} notes?`; return; }
    const t = Date.now(); ds.forEach(d => { X().chaps[d.id] = { del: 1, t }; }); notes().forEach(c => { X().codex[c.id] = { del: 1, t }; }); b.left = ''; b.title = ''; b.t = n.t = t; LW.save(); LW.toast('Cleared'); O.PAGES.novel.r(body); };
});
document.addEventListener('click', e => { const t = e.target.closest('[data-nt]'); if (t) { NT = t.dataset.nt; O.PAGES.novel.r($('#opBody')); return; } const d = e.target.closest('[data-df]'); if (d) { editor(d.dataset.df); return; } const x = e.target.closest('[data-cxe]'); if (x) noteEdit(x.dataset.cxe); });
// the draft editor: full screen, autosaves, counts your words, optional timer
function editor(id, timer) {
  if ($('.sprint')) return;
  if (!id) { id = O.uid(); X().chaps[id] = { name: '', text: '', book: BK(), u: Date.now(), t: Date.now() }; LW.save(); }
  const d = X().chaps[id], base = words(d.text || d.sum || ''), t0 = Date.now(); let end = 0, tk = 0, saveT = 0;
  const el = document.createElement('div'); el.className = 'sprint';
  el.innerHTML = `<div class="sph"><button class="btn sm" id="spX">◂ Done</button><input class="inp sptitle" id="spN" value="${esc(d.name || '')}" placeholder="Draft title (e.g. Ch 7 · the fire scene)"><span id="spW">${base.toLocaleString()} words</span><span id="spTime"></span>
      <div class="chips" id="spM" style="margin:0">${[15, 25, 45].map(v => `<button class="chip" data-m="${v}">⏱ ${v}</button>`).join('')}</div>
      <button class="btn sm go" id="spCopy">📋 Copy for Word</button><button class="btn sm" id="spMv">${d.moved ? '✓ In Word' : 'Mark as in Word'}</button><button class="btn sm red" id="spDel">Delete</button></div>
    ${(N().books[BK()] || {}).left ? `<div class="spleft">↪ ${esc(clip(N().books[BK()].left, 160))}</div>` : ''}<textarea id="spPad" placeholder="Write. Don't edit, don't stop. It saves itself and syncs.">${esc(d.text || d.sum || '')}</textarea>`;
  document.body.append(el); window.__sprint = 1; const P = el.querySelector('#spPad'); setTimeout(() => P.focus(), 60);
  const save = () => { d.text = P.value; d.name = el.querySelector('#spN').value.trim(); d.u = d.t = Date.now(); delete d.sum; LW.save(); };
  const paint = () => { el.querySelector('#spW').textContent = `${words(P.value).toLocaleString()} words${words(P.value) > base ? ` · +${words(P.value) - base}` : ''}`; if (end) { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); el.querySelector('#spTime').textContent = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; if (!s) { clearInterval(tk); end = 0; sfx('breach'); el.querySelector('#spTime').textContent = "⏱ time's up"; } } };
  P.oninput = () => { paint(); clearTimeout(saveT); saveT = setTimeout(save, 800); };
  el.querySelector('#spN').onchange = save;
  const start = m => { end = Date.now() + m * 60e3; clearInterval(tk); tk = setInterval(paint, 500); paint(); sfx('uplink'); P.focus(); };
  el.querySelector('#spM').onclick = e => { const b = e.target.closest('[data-m]'); if (b) start(+b.dataset.m); };
  if (timer) start(timer);
  el.querySelector('#spCopy').onclick = () => navigator.clipboard.writeText(P.value).then(() => LW.toast('Copied. Paste it into your Word document'));
  el.querySelector('#spMv').onclick = e => { d.moved = d.moved ? 0 : Date.now(); save(); e.target.textContent = d.moved ? '✓ In Word' : 'Mark as in Word'; };
  el.querySelector('#spDel').onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure?'; return; } clearInterval(tk); clearTimeout(saveT); X().chaps[id] = { del: 1, t: Date.now() }; LW.save(); el.remove(); window.__sprint = 0; if (O.onOp('novel')) O.PAGES.novel.r($('#opBody')); };
  el.querySelector('#spX').onclick = () => { clearInterval(tk); clearTimeout(saveT); save(); const w = words(P.value) - base, m = Math.max(1, Math.round((Date.now() - t0) / 60e3)); window.__sprint = 0;
    if (!P.value.trim() && !d.name) { X().chaps[id] = { del: 1, t: Date.now() }; LW.save(); }
    else if (w > 0) { O.addSession('write', m, Math.min(150, Math.round(w / 25)), 'sprint', { words: w }, `✍ +${w} words`); LW.og.evalAuto(today()); }
    el.remove(); if (O.onOp('novel')) O.PAGES.novel.r($('#opBody')); OG().refresh(); };
}
// home "Write sprint": continue your latest draft with a 25-minute timer
function sprint() { const d = drafts().find(x => !x.moved); editor(d ? d.id : null, 25); }
function noteEdit(id) {
  const c = id ? X().codex[id] : { type: 'character', name: '', body: '' }, m = document.createElement('div'); m.className = 'lkmodal';
  m.innerHTML = `<div class="lkbox" style="max-width:620px;width:100%;text-align:left"><h3>NOTE</h3><div class="row2"><select class="sel" id="ceT">${Object.entries(NT_TYPES).map(([k, l]) => `<option value="${k}"${c.type === k ? ' selected' : ''}>${l}</option>`).join('')}</select><input class="inp" id="ceN" value="${esc(c.name)}" placeholder="Name" style="margin:0;flex:1"></div><textarea class="inp" id="ceB" rows="12" placeholder="Anything you want to remember while writing…">${esc(c.body || '')}</textarea>
    <div class="row2">${id ? '<button class="btn red sm" id="ceDel">Delete</button>' : ''}<span class="sp"></span><button class="btn" id="ceNo">Cancel</button><button class="btn go" id="ceOk">Save</button></div></div>`;
  document.body.append(m); m.querySelector('#ceNo').onclick = () => m.remove();
  m.querySelector('#ceOk').onclick = () => { X().codex[id || O.uid()] = { type: m.querySelector('#ceT').value, name: m.querySelector('#ceN').value.trim() || 'Untitled', body: m.querySelector('#ceB').value, book: c.book || BK(), t: Date.now() }; LW.save(); m.remove(); O.PAGES.novel.r($('#opBody')); };
  const d = m.querySelector('#ceDel'); if (d) d.onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure?'; return; } X().codex[id] = { del: 1, t: Date.now() }; LW.save(); m.remove(); O.PAGES.novel.r($('#opBody')); };
}
// import notes from a document: every heading becomes a note
async function importNotes(f) {
  try {
    const ext = f.name.split('.').pop().toLowerCase(), p = ext === 'docx' ? await LW.radio.parseDocx(await f.arrayBuffer(), f.name) : LW.radio.parseMd(await f.text(), f.name);
    const guess = s => /charact|cast|people|who/i.test(s) ? 'character' : /place|location|setting|world|city|house/i.test(s) ? 'place' : /research|fact|source/i.test(s) ? 'research' : /scene|plot|outline|chapter/i.test(s) ? 'scene' : /idea/i.test(s) ? 'idea' : null;
    let sect = 'note', cur = null, n = 0; const out = [];
    p.blocks.forEach(b => { if (b.k === 'cover' || b.k === 'toc') return;
      if (/^h[123]$/.test(b.k)) { const g = guess(b.t); if (b.k === 'h1' && g) { sect = g; cur = null; return; } cur = { type: g || sect, name: clip(b.t.replace(/^[\d.\s|:-]+/, ''), 80), body: '' }; out.push(cur); return; }
      if (!cur) { cur = { type: sect, name: clip(f.name.replace(/\.[^.]+$/, ''), 60), body: '' }; out.push(cur); }
      cur.body += (cur.body ? '\n' : '') + (b.k === 'li' ? '• ' : '') + b.t; });
    out.forEach(e => { X().codex[O.uid()] = Object.assign(e, { book: BK(), t: Date.now() }); n++; });
    LW.save(); sfx('deploy'); LW.toast(`📝 ${n} notes imported`); O.PAGES.novel.r($('#opBody'));
  } catch (e) { LW.toast('Could not read that file: ' + (e.message || e), true); }
}

// =====================================================================
// WORKSHOP: builds · parts list · inventory · pin map · code · build log (+photos) · USB serial
// =====================================================================
const PSTAGE = ['idea', 'parts', 'prototype', 'working'];
let SHOP = null;
O.page('shop', 'Workshop', 'Microcontroller builds and code projects. Parts list, what you own, wiring, snippets, a build log with photos, and a USB serial monitor.', body => {
  const ps = live('shop').filter(p => !p.archived).sort((a, b) => PSTAGE.indexOf(a.stage) - PSTAGE.indexOf(b.stage) || (b.t || 0) - (a.t || 0));
  if (SHOP && !X().shop[SHOP]) SHOP = null;
  if (SHOP) return project(body, SHOP);
  const inv = X().parts;
  body.innerHTML = `<div class="opgrid"><div class="box"><h3>PROJECTS</h3>${ps.map(p => { const miss = (p.bom || []).filter(x => !x.have && !((inv[x.name.toLowerCase()] || {}).q >= (x.q || 1))).length; return `<button class="shopc" data-shop="${p.id}"><b>${esc(p.name)}</b><span class="stg s-${p.stage}">${p.stage}</span><small>${(p.bom || []).length} parts${miss ? ` · ${miss} missing` : ''} · ${(p.log || []).length} log entries${p.next ? ' · next: ' + esc(clip(p.next, 40)) : ''}</small></button>`; }).join('') || '<p class="mut">No builds yet.</p>'}
      <div class="row2"><input class="inp" id="shN" placeholder="e.g. ESP32 smart feeder v2" style="margin:0"><button class="btn go" id="shAdd">＋</button></div></div>
    <div class="box"><h3>PARTS I OWN</h3><div class="invl">${Object.entries(inv).filter(([, v]) => v && !v.del && v.q > 0).sort().map(([k, v]) => `<div class="inv"><span>${esc(v.name || k)}</span><b>× ${v.q}</b><button class="btn sm" data-inv="${esc(k)}" data-d="-1">−</button><button class="btn sm" data-inv="${esc(k)}" data-d="1">＋</button></div>`).join('') || '<p class="mut">Add what\'s in your drawer.</p>'}</div>
      <div class="row2"><input class="inp" id="ivN" placeholder="Part, e.g. ESP32 DevKit" style="margin:0"><input class="inp" id="ivQ" type="number" value="1" min="1" style="width:70px;margin:0"><button class="btn" id="ivAdd">＋</button></div></div>
    <div class="box"><h3>🔌 SERIAL MONITOR</h3><p class="mut">Plug your Arduino / ESP32 in by USB and read its output here (Chrome on a laptop).</p><button class="btn go" id="srOpen">Open serial monitor</button></div></div>`;
  $('#shAdd').onclick = () => { const v = $('#shN').value.trim(); if (!v) return; const id = O.uid(); X().shop[id] = { name: v, stage: 'idea', bom: [], pins: [], snips: [], log: [], notes: '', t: Date.now() }; LW.save(); SHOP = id; O.PAGES.shop.r(body); };
  $('#ivAdd').onclick = () => { const n = $('#ivN').value.trim(); if (!n) return; const k = n.toLowerCase(), cur = inv[k] || { name: n, q: 0 }; inv[k] = { name: n, q: (cur.q || 0) + (+$('#ivQ').value || 1), t: Date.now() }; LW.save(); O.PAGES.shop.r(body); };
  $('#srOpen').onclick = serial;
});
document.addEventListener('click', e => {
  const s = e.target.closest('[data-shop]'); if (s) { SHOP = s.dataset.shop; O.PAGES.shop.r($('#opBody')); return; }
  const i = e.target.closest('[data-inv]'); if (i) { const k = i.dataset.inv, v = X().parts[k]; if (!v) return; v.q = Math.max(0, (v.q || 0) + +i.dataset.d); v.t = Date.now(); LW.save(); O.PAGES.shop.r($('#opBody')); }
});
function project(body, id) {
  const p = X().shop[id], inv = X().parts, have = x => x.have || ((inv[x.name.toLowerCase()] || {}).q >= (x.q || 1)), miss = (p.bom || []).filter(x => !have(x));
  body.innerHTML = `<div class="row2"><button class="btn sm" id="pjBack">◂ All builds</button><input class="inp" id="pjN" value="${esc(p.name)}" style="margin:0;flex:1;font-size:18px"></div>
  <div class="chips stgline">${PSTAGE.map(s => `<button class="chip${p.stage === s ? ' on' : ''}" data-pst="${s}">${s === 'working' ? '✅ working' : s}</button>`).join('')}</div>
  <div class="opgrid">
    <div class="box"><h3>NEXT STEP</h3><input class="inp" id="pjNext" value="${esc(p.next || '')}" placeholder="e.g. Solder the header pins"><textarea class="inp" id="pjNotes" rows="4" placeholder="Notes, goal, links…">${esc(p.notes || '')}</textarea></div>
    <div class="box"><h3>PARTS LIST · ${miss.length ? `<span style="color:var(--red)">${miss.length} missing</span>` : '<span style="color:var(--go)">can build ✓</span>'}</h3>${(p.bom || []).map((x, i) => `<div class="bom${have(x) ? ' ok' : ''}"><button class="ogchk" data-bomhave="${i}">${have(x) ? '✓' : ''}</button><span>${esc(x.name)} × ${x.q || 1}</span>${x.cost ? `<small>Rs ${x.cost}</small>` : ''}<button class="btn sm" data-bomdel="${i}">✕</button></div>`).join('') || '<p class="mut">What does it need?</p>'}
      <div class="row2"><input class="inp" id="bmN" placeholder="e.g. HC-SR04 sensor" style="margin:0"><input class="inp" id="bmQ" type="number" value="1" min="1" style="width:64px;margin:0"><input class="inp" id="bmC" type="number" placeholder="Rs" style="width:80px;margin:0"><button class="btn" id="bmAdd">＋</button></div>${miss.length ? `<p class="mut">Shopping list: ${miss.map(x => esc(x.name)).join(', ')}</p>` : ''}</div>
    <div class="box"><h3>PIN MAP</h3><table class="pins"><tr><th>Pin</th><th>Goes to</th><th>Note</th><th></th></tr>${(p.pins || []).map((r, i) => `<tr><td>${esc(r.pin)}</td><td>${esc(r.to)}</td><td>${esc(r.note || '')}</td><td><button class="btn sm" data-pindel="${i}">✕</button></td></tr>`).join('')}</table>
      <div class="row2"><input class="inp" id="pnP" placeholder="GPIO 5" style="margin:0"><input class="inp" id="pnT" placeholder="Trig (HC-SR04)" style="margin:0"><input class="inp" id="pnN" placeholder="note" style="margin:0"><button class="btn" id="pnAdd">＋</button></div></div>
    <div class="box"><h3>CODE SNIPPETS</h3>${(p.snips || []).map((s, i) => `<details class="snip"><summary>${esc(s.name)}</summary><pre>${esc(s.code)}</pre><div class="row2"><button class="btn sm" data-snipcp="${i}">📋 Copy</button><button class="btn sm" data-snipdel="${i}">✕</button></div></details>`).join('') || '<p class="mut">Keep the sketch / script here.</p>'}
      <input class="inp" id="snN" placeholder="Name, e.g. main.ino"><textarea class="inp code" id="snC" rows="5" placeholder="Paste code…"></textarea><button class="btn" id="snAdd">＋ Save snippet</button></div>
    <div class="box" style="grid-column:1/-1"><h3>BUILD LOG</h3><div class="row2"><input class="inp" id="lgT" placeholder="What did you do / learn / break?" style="margin:0;flex:1"><label class="btn sm">📷<input type="file" id="lgP" accept="image/*" capture="environment" hidden></label><button class="btn go" id="lgAdd">Log it</button></div><small class="mut" id="lgPn"></small>
      <div class="blog">${(p.log || []).slice().reverse().map(l => `<div class="ble"><small>${when(l.t).date} · ${when(l.t).time}</small><p>${esc(l.text)}</p>${l.photo ? `<img data-photo="${l.photo}" alt="build photo">` : ''}</div>`).join('') || '<p class="mut">Every session, one line. Future you will thank you.</p>'}</div></div>
  </div><div class="row2"><button class="btn sm" id="pjArch">Archive project</button><button class="btn sm" id="pjSer">🔌 Serial monitor</button></div>`;
  const save = () => { p.t = Date.now(); LW.save(); }, re = () => project(body, id);
  $('#pjBack').onclick = () => { SHOP = null; O.PAGES.shop.r(body); };
  $('#pjN').onchange = e => { p.name = e.target.value.trim() || p.name; save(); }; $('#pjNext').onchange = e => { p.next = e.target.value; save(); }; $('#pjNotes').onchange = e => { p.notes = e.target.value; save(); };
  body.querySelector('.stgline').onclick = e => { const b = e.target.closest('[data-pst]'); if (!b) return; p.stage = b.dataset.pst; if (p.stage === 'working' && !p.doneAt) { p.doneAt = Date.now(); O.addT('life', 60, 'BUILD WORKING · ' + clip(p.name, 24)); sfx('rankup'); } save(); re(); };
  $('#bmAdd').onclick = () => { const n = $('#bmN').value.trim(); if (!n) return; (p.bom ||= []).push({ name: n, q: +$('#bmQ').value || 1, cost: +$('#bmC').value || 0 }); save(); re(); };
  $('#pnAdd').onclick = () => { const a = $('#pnP').value.trim(), b = $('#pnT').value.trim(); if (!a || !b) return; (p.pins ||= []).push({ pin: a, to: b, note: $('#pnN').value.trim() }); save(); re(); };
  $('#snAdd').onclick = () => { const c = $('#snC').value; if (!c.trim()) return; (p.snips ||= []).push({ name: $('#snN').value.trim() || 'snippet', code: c }); save(); re(); };
  let photo = null; $('#lgP').onchange = e => { photo = e.target.files[0] || null; $('#lgPn').textContent = photo ? '📷 ' + photo.name + ' (stays on this device)' : ''; };
  $('#lgAdd').onclick = async () => { const t = $('#lgT').value.trim(); if (!t && !photo) return; let key = null; if (photo) { key = 'ph-' + O.uid(); await IDB.put(key, await shrink(photo)); } (p.log ||= []).push({ t: Date.now(), text: t, photo: key }); O.addT('life', 5, 'Build log'); save(); re(); };
  body.onclick = async e => { const t = e.target;
    const hv = t.closest('[data-bomhave]'); if (hv) { const x = p.bom[+hv.dataset.bomhave]; x.have = !x.have; save(); re(); }
    const bd = t.closest('[data-bomdel]'); if (bd) { p.bom.splice(+bd.dataset.bomdel, 1); save(); re(); }
    const pd = t.closest('[data-pindel]'); if (pd) { p.pins.splice(+pd.dataset.pindel, 1); save(); re(); }
    const sc = t.closest('[data-snipcp]'); if (sc) navigator.clipboard.writeText(p.snips[+sc.dataset.snipcp].code).then(() => LW.toast('Copied'));
    const sd = t.closest('[data-snipdel]'); if (sd) { p.snips.splice(+sd.dataset.snipdel, 1); save(); re(); } };
  $('#pjArch').onclick = () => { p.archived = 1; save(); SHOP = null; O.PAGES.shop.r(body); };
  $('#pjSer').onclick = () => serial(id);
  body.querySelectorAll('[data-photo]').forEach(async img => { const b = await IDB.get(img.dataset.photo).catch(() => null); if (b) img.src = URL.createObjectURL(b); else img.replaceWith(Object.assign(document.createElement('small'), { className: 'mut', textContent: '📷 photo on another device' })); });
}
async function shrink(file) { try { const bmp = await createImageBitmap(file), sc = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = bmp.width * sc; c.height = bmp.height * sc; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); return await new Promise(r => c.toBlob(r, 'image/jpeg', 0.82)); } catch (e) { return file; } }
// Web Serial monitor
function serial(projId) {
  if (!('serial' in navigator)) return LW.toast('USB serial needs Chrome or Edge on a laptop/desktop', true);
  const el = document.createElement('div'); el.className = 'serial'; let port = null, reader = null, buf = '', lines = [];
  el.innerHTML = `<div class="srh"><b>🔌 SERIAL</b><select class="sel" id="srB">${[9600, 19200, 38400, 57600, 115200, 230400].map(b => `<option${b === 115200 ? ' selected' : ''}>${b}</option>`).join('')}</select><button class="btn go sm" id="srC">Connect</button><label class="row2"><input type="checkbox" id="srTs" checked> time</label><span class="sp"></span><button class="btn sm" id="srClr">Clear</button>${projId ? '<button class="btn sm" id="srLog">→ build log</button>' : ''}<button class="btn sm" id="srX">✕</button></div><pre id="srOut"></pre><div class="row2"><input class="inp" id="srIn" placeholder="Send a line…" style="margin:0;flex:1"><button class="btn" id="srSend">Send</button></div>`;
  document.body.append(el); const out = el.querySelector('#srOut');
  const add = t => { const s = (el.querySelector('#srTs').checked ? new Date().toLocaleTimeString() + '  ' : '') + t; lines.push(s); if (lines.length > 2000) lines.shift(); out.textContent = lines.join('\n'); out.scrollTop = out.scrollHeight; };
  el.querySelector('#srC').onclick = async () => {
    if (port) { try { await reader.cancel(); } catch (e) {} try { await port.close(); } catch (e) {} port = null; el.querySelector('#srC').textContent = 'Connect'; add('— disconnected —'); return; }
    try { port = await navigator.serial.requestPort(); await port.open({ baudRate: +el.querySelector('#srB').value }); el.querySelector('#srC').textContent = 'Disconnect'; add('— connected —');
      const dec = new TextDecoderStream(); port.readable.pipeTo(dec.writable).catch(() => {}); reader = dec.readable.getReader();
      while (port) { const { value, done } = await reader.read(); if (done) break; buf += value; const parts = buf.split(/\r?\n/); buf = parts.pop(); parts.forEach(add); } }
    catch (e) { add('⚠ ' + (e.message || e)); port = null; el.querySelector('#srC').textContent = 'Connect'; }
  };
  el.querySelector('#srSend').onclick = async () => { const v = el.querySelector('#srIn').value; if (!port || !port.writable) return; const w = port.writable.getWriter(); await w.write(new TextEncoder().encode(v + '\n')); w.releaseLock(); add('> ' + v); el.querySelector('#srIn').value = ''; };
  el.querySelector('#srClr').onclick = () => { lines = []; out.textContent = ''; };
  const lg = el.querySelector('#srLog'); if (lg) lg.onclick = () => { const p = X().shop[projId]; (p.log ||= []).push({ t: Date.now(), text: 'Serial output:\n' + lines.slice(-40).join('\n') }); p.t = Date.now(); LW.save(); LW.toast('Last 40 lines saved to the build log'); };
  el.querySelector('#srX').onclick = async () => { if (port) { try { await reader.cancel(); await port.close(); } catch (e) {} } el.remove(); if (O.onOp('shop')) O.PAGES.shop.r($('#opBody')); };
}

// =====================================================================
// GYM: one tap a day. Today's split → "done, 60 min". Weight and PRs are optional.
// =====================================================================
function spark(pts, w = 560, h = 140, col = 'var(--go)') {
  if (pts.length < 2) return '';
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys) * 0.98, y1 = Math.max(...ys) * 1.02, X_ = x => 30 + (x - x0) / Math.max(1, x1 - x0) * (w - 40), Y_ = y => h - 22 - (y - y0) / Math.max(0.01, y1 - y0) * (h - 34);
  return `<svg viewBox="0 0 ${w} ${h}" class="spk"><polyline fill="none" stroke="${col}" stroke-width="2" points="${pts.map(p => X_(p[0]) + ',' + Y_(p[1])).join(' ')}"/>${pts.map(p => `<circle cx="${X_(p[0])}" cy="${Y_(p[1])}" r="3" fill="${col}"/>`).join('')}<text x="4" y="14">${y1.toFixed(1)}</text><text x="4" y="${h - 24}">${y0.toFixed(1)}</text></svg>`;
}
const e1 = p => Math.round(+p.w * (1 + (+p.reps || 1) / 30));
function gymPage(body) {
  const T = today(), gH = OG().gymHabit(), ticked = !!(gH && OG().hState(gH, T).done), sp = OG().split(), s = sp[OG().wd(T)] || 'Rest Day', rest = /rest/i.test(s), mine = O.sessOn(T, x => x.tr === 'gym'), mins = mine.reduce((a, x) => a + (x.m || 0), 0);
  const gh = OG().habitsFor(T).find(h => h.src === 'gym'), since = (gh && gh.from) || T, mon = OG().addDays(T, -((OG().wd(T) + 6) % 7)), ws = live('weights').sort((a, b) => a.d < b.d ? -1 : 1), prs = live('prs'), best = {};
  prs.forEach(p => { if (!best[p.lift] || e1(p) > e1(best[p.lift])) best[p.lift] = p; });
  body.innerHTML = `<div class="gymtoday box"><small>TODAY · ${OG().DOWL[OG().wd(T)].toUpperCase()}</small><h2>💪 ${esc(s)}</h2>
      ${mins ? `<p class="gydone">✓ Trained · ${mins} min</p><button class="btn sm" id="gyUndo">Undo</button>` : ticked ? `<p class="gydone">✓ Ticked in Habits</p><p class="mut">How long was it? (optional)</p><div class="gymins">${[30, 45, 60, 75, 90].map(m => `<button class="btn" data-gym="${m}">${m} min</button>`).join('')}</div><button class="btn sm" id="gyUndo" style="margin-top:10px">Undo the tick</button>` : rest ? '<p class="mut">Rest day. Recover, eat, sleep. It doesn\'t count against you.</p>' : mins ? `<p class="gydone">✓ Trained · ${mins} min</p><button class="btn sm" id="gyUndo">Undo</button>` : `<p class="mut">Done? Tap how long it took. That's all.</p><div class="gymins">${[30, 45, 60, 75, 90].map(m => `<button class="btn go" data-gym="${m}">${m} min</button>`).join('')}</div>`}</div>
    <div class="box"><h3>THIS WEEK</h3><div class="gyweek">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = OG().addDays(mon, i), sd = sp[OG().wd(d)] || 'Rest Day', r = /rest/i.test(sd), did = OG().metric('gym', d) > 0 || !!(gH && OG().hState(gH, d).done); return `<div class="gyd${d === T ? ' now' : ''}${did ? ' did' : r ? ' rest' : d < T && d >= since ? ' miss' : ''}"><b>${OG().DOWL[OG().wd(d)].slice(0, 3)}</b><i>${did ? '✓' : r ? '–' : d < T && d >= since ? '✗' : '·'}</i><small>${esc(sd.replace(/\s*\+\s*/g, ' · '))}</small></div>`; }).join('')}</div><button class="btn sm" data-ogo="oghabits">✎ Change the weekly split</button></div>
    <div class="opgrid"><details class="box gyopt"><summary>⚖ Weight (optional)${ws.length ? ` · ${ws[ws.length - 1].kg} kg` : ''}</summary>${spark(ws.map(w => [new Date(w.d).getTime(), +w.kg]))}<div class="row2"><input class="inp" id="wtK" type="number" step="0.1" placeholder="kg" style="margin:0;max-width:120px"><button class="btn" id="wtAdd">Log</button></div></details>
    <details class="box gyopt"><summary>🏆 New PR? (optional)${Object.keys(best).length ? ` · ${Object.keys(best).length} lifts` : ''}</summary><div class="row2"><input class="inp" id="prL" list="prLs" placeholder="Lift, e.g. Bench press" style="margin:0;flex:1"><datalist id="prLs">${[...new Set(['Bench press', 'Squat', 'Deadlift', 'Overhead press', 'Barbell row', ...Object.keys(best)])].map(l => `<option value="${esc(l)}">`).join('')}</datalist><input class="inp" id="prW" type="number" placeholder="kg" style="margin:0;width:80px"><input class="inp" id="prR" type="number" placeholder="reps" style="margin:0;width:80px"><button class="btn" id="prGo">Save</button></div>
      ${Object.values(best).sort((a, b) => a.lift.localeCompare(b.lift)).map(p => `<div class="prrow"><span>${esc(p.lift)}</span><b>${p.w} kg × ${p.reps}</b><small>≈ ${e1(p)} kg 1RM · ${OG().nice(p.d)}</small></div>`).join('')}</details></div>`;
  body.querySelectorAll('[data-gym]').forEach(b => b.onclick = () => { OG().logGym(T, +b.dataset.gym); gymPage(body); });
  const u = $('#gyUndo'); if (u) u.onclick = () => { mine.forEach(x => O.delSession(x.id)); if (gH) { const L = X().hlog[T] || {}; if (L[gH.id] && L[gH.id].m) { delete L[gH.id]; O.addT(gH.tr || 'gym', -10, gH.name + ' ✗'); } } OG().evalAuto(T); LW.save(); OG().refresh(); gymPage(body); };
  $('#wtAdd').onclick = () => { const v = +$('#wtK').value; if (!(v > 20 && v < 400)) return LW.toast('Type your weight in kg', true); const ex = ws.find(w => w.d === T); X().weights[ex ? ex.id : O.uid()] = { d: T, kg: v, t: Date.now() }; LW.save(); sfx('tick'); gymPage(body); };
  $('#prGo').onclick = () => { const lift = $('#prL').value.trim(), w = +$('#prW').value, r = Math.round(+$('#prR').value); if (!lift || !(w > 0) || !(r > 0) || r > 30) return LW.toast('Lift, kg and reps (1–30)', true);
    const prev = best[lift] ? e1(best[lift]) : 0, v = e1({ w, reps: r }), xp = v > prev ? 20 : 0; X().prs[O.uid()] = { lift, w, reps: r, d: T, xp, t: Date.now() }; if (xp) { O.addT('gym', 20, `NEW PR · ${lift} ≈ ${v} kg`); sfx('rankup'); } else { LW.save(); LW.toast('Saved'); } gymPage(body); };
}
O.page('body', 'Gym', 'One tap a day: today\'s split, then how long. Weight and PRs are optional.', gymPage);
O.page('gymlab', 'Gym', 'One tap a day: today\'s split, then how long. Weight and PRs are optional.', gymPage);

// =====================================================================
// OFF-GRID WEEK WRAPPED
// =====================================================================
O.page('ogwrap', 'Week wrapped · OFF-GRID', 'Your last 7 days off the grid.', body => {
  const ds = O.daysBack(7), m = k => ds.reduce((a, d) => a + OG().metric(k, d), 0), gym = ds.filter(d => OG().metric('gym', d) > 0).length;
  const tasksDone = ds.reduce((a, d) => a + OG().tasksOn(d, 'og').filter(t => OG().isDone(t, d)).length, 0), logs = live('shop').reduce((a, p) => a + (p.log || []).filter(l => O.dkey(new Date(l.t)) >= ds[0]).length, 0), drops = live('drops').filter(d => O.dkey(new Date(d.t)) >= ds[0]).length;
  body.innerHTML = `<div class="ogwrap"><canvas id="wrWolf"></canvas><h2>THIS WEEK, OFF THE GRID</h2><div class="wrgrid">${[['💪', gym, 'gym sessions'], ['📗', m('read'), 'pages read'], ['✍', m('write').toLocaleString(), 'words written'], ['🔧', logs, 'build steps'], ['✓', tasksDone, 'tasks done'], ['◆', drops, 'dead drops'], ['☣', OG().integrity() + '%', 'integrity']].map(([i, v, l]) => `<div><i>${i}</i><b>${v}</b><small>${l}</small></div>`).join('')}</div></div>`;
  setTimeout(() => { const c = $('#wrWolf'); if (c) OG().binaryWolf(c, { scale: 0.9, traces: 8 }); }, 30);
});

// =====================================================================
// EXCEL EXPORT: your template's look, generated in the browser (no library)
// =====================================================================
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
function zip(files) {   // STORE-only zip, enough for .xlsx
  const enc = new TextEncoder(), parts = [], cd = []; let off = 0;
  files.forEach(([name, text]) => { const d = enc.encode(text), n = enc.encode(name), crc = CRC(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, n.length, true);
    parts.push(new Uint8Array(h.buffer), n, d); const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, n.length, true); c.setUint32(42, off, true); cd.push(new Uint8Array(c.buffer), n); off += 30 + n.length + d.length; });
  const cdl = cd.reduce((a, b) => a + b.length, 0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdl, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cd, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}
const xe = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const col = n => { let s = ''; n++; while (n) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = (n - 1) / 26 | 0; } return s; };
function excel(y, mth) {
  const og = OG(), n = new Date(y, mth + 1, 0).getDate(), days = Array.from({ length: n }, (_, i) => O.dkey(new Date(y, mth, i + 1, 12))), hs = og.habitsFor(days[n - 1]);
  // styles: 0 normal · 1 title · 2 header · 3 done ✓ · 4 missed ✗ · 5 excused · 6 off · 7 habit name · 8 percent · 9 progress % · 10 day task · 11 day header
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0%"/></numFmts>
  <fonts count="5"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="18"/><color rgb="FF39FF14"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF0B3D0B"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF7A0010"/><name val="Calibri"/></font></fonts>
  <fills count="8"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0A0F0A"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E3A1E"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFB6F5A6"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFC2C8"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE6E6E6"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7F7F7"/></patternFill></fill></fills>
  <borders count="2"><border/><border><left style="thin"><color rgb="FFBFBFBF"/></left><right style="thin"><color rgb="FFBFBFBF"/></right><top style="thin"><color rgb="FFBFBFBF"/></top><bottom style="thin"><color rgb="FFBFBFBF"/></bottom></border></borders>
  <cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="12"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
  <xf fontId="3" fillId="4" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf fontId="4" fillId="5" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf fillId="6" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf fillId="7" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf>
  <xf fontId="0" borderId="1" applyBorder="1"/><xf numFmtId="164" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf numFmtId="164" fontId="2" fillId="3" borderId="1" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf><xf borderId="1" applyBorder="1" applyAlignment="1"><alignment wrapText="1" vertical="top"/></xf><xf fontId="2" fillId="3" borderId="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const c = (ref, v, s, f) => f ? `<c r="${ref}" s="${s}"><f>${xe(f)}</f></c>` : typeof v === 'number' ? `<c r="${ref}" s="${s}"><v>${v}</v></c>` : v === '' || v == null ? `<c r="${ref}" s="${s}"/>` : `<c r="${ref}" s="${s}" t="inlineStr"><is><t>${xe(v)}</t></is></c>`;
  const last = col(n), tc = col(n + 1), pc = col(n + 2), rows = [];
  rows.push(`<row r="1" ht="30" customHeight="1">${c('A1', `🏆  DAILY HABIT TRACKER · ${MONS[mth]} ${y}`, 1)}</row>`);
  rows.push(`<row r="2">${c('A2', 'Exported from LONEWOLF OS · ✓ done · ✗ missed · E excused · – not scheduled', 0)}</row>`);
  rows.push(`<row r="4" ht="30" customHeight="1">${c('A4', 'My Habits', 2)}${days.map((d, i) => c(col(i + 1) + 4, `${'SMTWTFS'[new Date(d + 'T12:00').getDay()]}\n${i + 1}`, 2)).join('')}${c(tc + 4, 'Total', 2)}${c(pc + 4, '%', 2)}</row>`);
  hs.forEach((h, r) => { const R = r + 5; rows.push(`<row r="${R}">${c('A' + R, h.name, 7)}${days.map((d, i) => { const ref = col(i + 1) + R; if (d > today() || (h.from && d < h.from)) return c(ref, '', 7); const st = og.hState(h, d); return st.excused ? c(ref, 'E', 5) : !st.sched ? c(ref, '–', 6) : st.done ? c(ref, '✓', 3) : c(ref, '✗', 4); }).join('')}${c(tc + R, null, 7, `COUNTIF(B${R}:${last}${R},"✓")`)}${c(pc + R, null, 8, `IFERROR(${tc}${R}/(COUNTIF(B${R}:${last}${R},"✓")+COUNTIF(B${R}:${last}${R},"✗")),0)`)}</row>`); });
  const pr = hs.length + 6; rows.push(`<row r="${pr}">${c('A' + pr, 'Progress %', 2)}${days.map((d, i) => { const L = col(i + 1); return c(L + pr, null, 9, `IFERROR(COUNTIF(${L}5:${L}${pr - 2},"✓")/(COUNTIF(${L}5:${L}${pr - 2},"✓")+COUNTIF(${L}5:${L}${pr - 2},"✗")),0)`); }).join('')}</row>`);
  const sheet1 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="1" ySplit="4" topLeftCell="B5" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="28" customWidth="1"/><col min="2" max="${n + 1}" width="4.6" customWidth="1"/><col min="${n + 2}" max="${n + 3}" width="8" customWidth="1"/></cols><sheetData>${rows.join('')}</sheetData><mergeCells count="1"><mergeCell ref="A1:${pc}1"/></mergeCells></worksheet>`;
  // weekly tasks: this week, Monday → Sunday
  const T = today(), mon = og.addDays(T, -((og.wd(T) + 6) % 7)), wk = Array.from({ length: 7 }, (_, i) => og.addDays(mon, i)), lists = wk.map(d => og.tasksOn(d)), maxN = Math.max(4, ...lists.map(l => l.length)), wr = [];
  wr.push(`<row r="1" ht="28" customHeight="1">${c('A1', '📋  WEEKLY TASK TRACKER · week of ' + og.nice(mon), 1)}</row>`);
  wr.push(`<row r="3">${wk.map((d, i) => c(col(i * 2) + 3, `${og.DOWL[og.wd(d)].toUpperCase()} ${+d.slice(8)}`, 11) + c(col(i * 2 + 1) + 3, '✓', 11)).join('')}</row>`);
  wr.push(`<row r="4">${wk.map((d, i) => c(col(i * 2) + 4, '💪 ' + (og.split()[og.wd(d)] || 'Rest Day'), 10) + c(col(i * 2 + 1) + 4, og.metric('gym', d) > 0 ? '✓' : '', og.metric('gym', d) > 0 ? 3 : 7)).join('')}</row>`);
  for (let k = 0; k < maxN; k++) { const R = k + 5; wr.push(`<row r="${R}">${wk.map((d, i) => { const t = lists[i][k]; return c(col(i * 2) + R, t ? (t.side === 'uni' ? '🟣 ' : '☣ ') + t.title : '', 10) + c(col(i * 2 + 1) + R, t && og.isDone(t, d) ? '✓' : '', t && og.isDone(t, d) ? 3 : 7); }).join('')}</row>`); }
  const sheet2 = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${wk.map((_, i) => `<col min="${i * 2 + 1}" max="${i * 2 + 1}" width="30" customWidth="1"/><col min="${i * 2 + 2}" max="${i * 2 + 2}" width="4" customWidth="1"/>`).join('')}</cols><sheetData>${wr.join('')}</sheetData><mergeCells count="1"><mergeCell ref="A1:N1"/></mergeCells></worksheet>`;
  const files = [['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="📅 Monthly Habits" sheetId="1" r:id="rId1"/><sheet name="📋 Weekly Tasks" sheetId="2" r:id="rId2"/></sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', styles], ['xl/worksheets/sheet1.xml', sheet1], ['xl/worksheets/sheet2.xml', sheet2]];
  const blob = zip(files), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `HabitTaskTracker_${MONS[mth]}_${y}.xlsx`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); sfx('deploy'); LW.toast('⬇ Excel exported');
  return blob;
}
const MONS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// =====================================================================
// NOTIFICATIONS: 6 AM briefing + 9 PM plan-tomorrow, pushed by your own Supabase
// =====================================================================
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
const PUSH = () => (G2().push ||= { pub: '', morning: '06:00', evening: '21:00', t: 0 });
const G2 = () => (X().og ||= { t: 0 });
const tzMin = () => -new Date().getTimezoneOffset();
const utcCron = (hhmm, tz) => { const [h, m] = hhmm.split(':').map(Number); let t = h * 60 + m - tz; t = ((t % 1440) + 1440) % 1440; return `${t % 60} ${t / 60 | 0} * * *`; };
const FN_CODE = () => `// Supabase Edge Function: lonewolf-push · sends your 6 AM briefing and 9 PM plan reminder
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";
const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails("mailto:lonewolf@localhost", Deno.env.get("VAPID_PUBLIC_KEY")!, Deno.env.get("VAPID_PRIVATE_KEY")!);
const DOW = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const SPLIT0: Record<string,string> = {"1":"Chest + Shoulders + Triceps","2":"Back + Rear Delt + Biceps","3":"Leg + Abs + Cardio","4":"Chest + Shoulders + Triceps","5":"Back + Rear Delt + Biceps","6":"Leg + Abs + Cardio","0":"Rest Day"};
const live = (o: any) => Object.entries(o || {}).filter(([, v]: any) => v && !v.del);
function dayOf(tz: number, add = 0) { const d = new Date(Date.now() + tz * 60000 + add * 86400000); return d.toISOString().slice(0, 10); }
function wd(s: string) { return new Date(s + "T12:00:00Z").getUTCDay(); }
function onDay(t: any, d: string, today: string) {
  const r = t.rep; if (r && r.k && r.k !== "none") { if (t.due && d < t.due) return false;
    if (r.k === "daily") return true; if (r.k === "days") return (r.days || []).includes(wd(d)); if (r.k === "weekly") return wd(d) === wd(t.due || today); if (r.k === "monthly") return d.slice(8) === (t.due || today).slice(8); return false; }
  return t.due === d || (d === today && t.due && t.due < today && !t.done);
}
const doneOn = (t: any, d: string) => t.rep && t.rep.k && t.rep.k !== "none" ? !!(t.dn || {})[d] : !!t.done;
function build(kind: string, S: any, tz: number, site: string) {
  const x = S.x || {}, T = dayOf(tz), N = dayOf(tz, 1), split = (x.og && x.og.split) || SPLIT0;
  const tasks = live(x.tasks).map(([id, t]: any) => ({ id, ...t, side: t.side || (t.tr === "uni" ? "uni" : "og") }));
  const habits = live(x.habits).filter(([, h]: any) => (h.side || (h.tr === "uni" ? "uni" : "og")) === "og");
  if (kind === "evening") {
    const td = tasks.filter(t => onDay(t, T, T)), done = td.filter(t => doneOn(t, T)).length, tm = tasks.filter(t => onDay(t, N, T)).length;
    const hl = (x.hlog || {})[T] || {}, hd = habits.filter(([id]: any) => hl[id] && hl[id].v).length;
    return { title: "🌙 21:00 // PLAN TOMORROW", body: \`Today: \${done}/\${td.length} tasks · \${hd}/\${habits.length} habits ✓\\nTomorrow: \${split[wd(N)] || "Rest Day"}\${tm ? " · " + tm + " planned" : " · nothing planned yet"}\\nTap to lock in tomorrow, Sir.\`, tag: "lw-evening", hash: "#plan-tomorrow", image: site + "icons/push-evening.png", actions: [{ action: "plan", title: "🌙 Plan now" }] };
  }
  const td = tasks.filter(t => onDay(t, T, T) && !doneOn(t, T)), og = td.filter(t => t.side === "og"), uni = td.filter(t => t.side === "uni");
  const book = live(x.books).map(([, b]: any) => b).filter((b: any) => !b.done).sort((a: any, b: any) => (b.t || 0) - (a.t || 0))[0];
  const lines = [\`💪 \${split[wd(T)] || "Rest Day"}\`];
  if (og.length || uni.length) lines.push(\`☣ \${og.length} off-grid\${uni.length ? " · 🟣 " + uni.length + " uni" : ""}: \${td.slice(0, 3).map((t: any) => t.title).join(" · ")}\${td.length > 3 ? " …" : ""}\`);
  if (book) lines.push(\`📗 \${book.title}\${book.total ? " · p." + (book.page || 1) + "/" + book.total : ""}\`);
  lines.push(\`✅ \${habits.length} habits to keep\`);
  return { title: \`☣ 06:00 // \${DOW[wd(T)].toUpperCase()} BRIEFING\`, body: lines.join("\\n"), tag: "lw-morning", hash: "#brief", image: site + "icons/push-morning.png", actions: [{ action: "brief", title: "⚡ Open today" }] };
}
Deno.serve(async (req) => {
  const body = await req.json().catch(() => ({}));
  let only: string | null = null;
  if (body.key !== Deno.env.get("CRON_SECRET")) {   // not the scheduler? then it must be you, testing from the app
    const jwt = (req.headers.get("Authorization") || "").replace("Bearer ", "");
    const { data } = await sb.auth.getUser(jwt); if (!data?.user) return new Response("unauthorized", { status: 401 }); only = data.user.id;
  }
  const kind = body.kind === "evening" ? "evening" : "morning";
  let q = sb.from("lonewolf_push").select("*"); if (only) q = q.eq("user_id", only);
  const { data: subs } = await q; let sent = 0;
  for (const u of [...new Set((subs || []).map((s: any) => s.user_id))]) {
    const { data: v } = await sb.from("lonewolf_vault").select("state").eq("user_id", u).maybeSingle();
    for (const s of (subs || []).filter((x: any) => x.user_id === u)) {
      const msg = build(kind, (v && v.state) || {}, s.tz ?? 240, s.site || "");
      try { await webpush.sendNotification(s.sub, JSON.stringify(msg), { TTL: 3 * 3600, urgency: "high" }); sent++; }
      catch (e: any) { if (e.statusCode === 404 || e.statusCode === 410) await sb.from("lonewolf_push").delete().eq("endpoint", s.endpoint); }
    }
  }
  return new Response(JSON.stringify({ sent }), { headers: { "content-type": "application/json" } });
});`;
const TABLE_SQL = `create table if not exists public.lonewolf_push (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  sub jsonb not null, device text, tz int default 240, site text,
  updated_at timestamptz default now()
);
alter table public.lonewolf_push enable row level security;
create policy "push own" on public.lonewolf_push for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.lonewolf_push to authenticated;`;
const cronSQL = (url, anon, secret) => { const P = PUSH(), tz = tzMin(), call = k => `select net.http_post(url := '${url}/functions/v1/lonewolf-push', headers := '{"Content-Type":"application/json","Authorization":"Bearer ${anon}","apikey":"${anon}"}'::jsonb, body := '{"kind":"${k}","key":"${secret}"}'::jsonb);`;
  return `create extension if not exists pg_cron;\ncreate extension if not exists pg_net;\nselect cron.unschedule('lonewolf-morning') where exists (select 1 from cron.job where jobname = 'lonewolf-morning');\nselect cron.unschedule('lonewolf-evening') where exists (select 1 from cron.job where jobname = 'lonewolf-evening');\n-- ${P.morning} and ${P.evening} your time (cron runs in UTC)\nselect cron.schedule('lonewolf-morning', '${utcCron(P.morning, tz)}', $$ ${call('morning')} $$);\nselect cron.schedule('lonewolf-evening', '${utcCron(P.evening, tz)}', $$ ${call('evening')} $$);`; };
async function genKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = b64u(await crypto.subtle.exportKey('raw', k.publicKey)), jwk = await crypto.subtle.exportKey('jwk', k.privateKey), secret = b64u(crypto.getRandomValues(new Uint8Array(18)));
  PUSH().pub = pub; PUSH().t = Date.now(); G2().t = Date.now(); LW.save(true);
  local.set('lw-push-priv', jwk.d); local.set('lw-push-secret', secret);
}
async function subscribe() {
  const st = $('#pnSt'), say = m => { if (st) st.innerHTML = m; };
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) throw new Error('This browser has no web push. On iPhone: add the app to the Home Screen first.');
    if (!PUSH().pub) throw new Error('Generate the keys first (step 1).');
    const perm = await Notification.requestPermission(); if (perm !== 'granted') throw new Error('Notifications were blocked. Allow them in the browser\'s site settings.');
    const reg = await navigator.serviceWorker.ready; let sub = await reg.pushManager.getSubscription();
    if (sub && b64u(sub.options.applicationServerKey || new ArrayBuffer(0)) !== PUSH().pub) { await sub.unsubscribe(); sub = null; }
    sub = sub || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: fromB64u(PUSH().pub) });
    const c = await LW.sync.client(); if (!c) throw new Error('Turn on sync first (Rig → Sync).');
    const { data } = await c.auth.getSession(); if (!data || !data.session) throw new Error('Sign in to sync first.');
    const site = location.origin + location.pathname.replace(/[^/]*$/, ''), name = (LW.hub && LW.hub.me().name) || 'device';
    const { error } = await c.from('lonewolf_push').upsert({ endpoint: sub.endpoint, user_id: data.session.user.id, sub: sub.toJSON(), device: name, tz: tzMin(), site, updated_at: new Date().toISOString() });
    if (error) throw new Error((error.code ? error.code + ': ' : '') + error.message + (/lonewolf_push/.test(error.message) ? ' → run step 2 (the table SQL).' : ''));
    local.set('lw-push-on', '1'); say('✅ <b>This device is subscribed.</b> Use "Send a test" below.'); sfx('granted');
  } catch (e) { say('⚠ ' + esc(e.message || String(e))); sfx('denied'); }
}
async function test(kind) {
  const st = $('#pnSt'); try { const c = await LW.sync.client(); const { data, error } = await c.functions.invoke('lonewolf-push', { body: { kind } }); if (error) throw error; st.innerHTML = `📨 Sent to ${data && data.sent != null ? data.sent : '?'} device(s). Lock your phone screen and look.`; }
  catch (e) { st.innerHTML = '⚠ Test failed: ' + esc(e.message || String(e)) + '. Is the function deployed (step 3) with its secrets (step 4)?'; }
}
O.page('ognotify', 'Notifications', 'A 6 AM briefing of your day and a 9 PM "plan tomorrow" nudge, pushed to your phone even when the app is closed. Free: it runs on your own Supabase.', body => {
  const P = PUSH(), priv = local.get('lw-push-priv'), sec = local.get('lw-push-secret'), url = local.get('lw-sb-url') || 'https://YOUR-PROJECT.supabase.co', anon = local.get('lw-sb-key') || 'YOUR-ANON-KEY';
  const box = (t, id) => `<div class="cpbox"><pre id="${id}">${esc(t)}</pre><button class="btn sm" data-cp="${id}">📋 Copy</button></div>`;
  body.innerHTML = `<div class="box pnstat"><p id="pnSt">${local.get('lw-push-on') === '1' ? '✅ This device is subscribed.' : 'Not set up on this device yet.'}</p><div class="row2"><label class="mut">Morning <input class="inp" type="time" id="pnM" value="${P.morning}" style="width:120px;display:inline-block;margin:0"></label><label class="mut">Evening <input class="inp" type="time" id="pnE" value="${P.evening}" style="width:120px;display:inline-block;margin:0"></label></div></div>
  <ol class="pnsteps">
    <li><b>Keys (once, on the laptop).</b> ${P.pub ? `Public key ready${priv ? '' : ' (made on another device: the private key and secret are on that one)'}.` : 'Makes your private notification keys.'} <button class="btn sm${P.pub ? '' : ' go'}" id="pnKeys">${P.pub ? 'Make new keys' : 'Generate keys'}</button></li>
    <li><b>Table.</b> Supabase → SQL Editor → New query → paste → Run.${box(TABLE_SQL, 'cpT')}</li>
    <li><b>The sender.</b> Supabase → <b>Edge Functions</b> → <b>Deploy a new function</b> → <b>Via editor</b> → name it <code>lonewolf-push</code> → replace the code with this → <b>Deploy</b>. Then in the function's <b>Details/Settings</b>, turn <b>Verify JWT</b> OFF (it checks the secret itself).${box(FN_CODE(), 'cpF')}</li>
    <li><b>Secrets.</b> Edge Functions → <b>Secrets</b> → add these three:${priv ? box(`VAPID_PUBLIC_KEY = ${P.pub}\nVAPID_PRIVATE_KEY = ${priv}\nCRON_SECRET = ${sec}`, 'cpS') : '<p class="mut">Open this page on the device that generated the keys.</p>'}</li>
    <li><b>The schedule.</b> SQL Editor → New query → paste → Run (times are converted to UTC for you).${sec ? box(cronSQL(url, anon, sec), 'cpC') : '<p class="mut">Needs the secret from step 1.</p>'}</li>
    <li><b>Each device you want pinged</b> (phone, tablet): open this page there and tap <button class="btn sm go" id="pnSub">🔔 Subscribe this device</button></li>
    <li><b>Test:</b> <button class="btn sm" id="pnT1">Send the 6 AM briefing now</button> <button class="btn sm" id="pnT2">Send the 9 PM one</button></li>
  </ol><p class="mut">Without this setup the briefing still appears the first time you open the app each morning, and Plan Tomorrow pops up at 9 PM if the app is open.</p>`;
  $('#pnKeys').onclick = async e => { if (P.pub && e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure? Old subscriptions stop'; return; } await genKeys(); O.PAGES.ognotify.r(body); };
  $('#pnSub').onclick = subscribe; $('#pnT1').onclick = () => test('morning'); $('#pnT2').onclick = () => test('evening');
  $('#pnM').onchange = e => { P.morning = e.target.value || '06:00'; P.t = G2().t = Date.now(); LW.save(); O.PAGES.ognotify.r(body); };
  $('#pnE').onchange = e => { P.evening = e.target.value || '21:00'; P.t = G2().t = Date.now(); LW.save(); O.PAGES.ognotify.r(body); };
  body.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => navigator.clipboard.writeText($('#' + b.dataset.cp).textContent).then(() => { b.textContent = '✓ Copied'; setTimeout(() => { b.textContent = '📋 Copy'; }, 1500); }));
});
// a notification tap while the app is already open
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { const o = e.data && e.data.open; if (o === 'plan-tomorrow') OG().planTomorrow(); else if (o === 'brief') OG().briefing(true); else if (o === 'offgrid') OG().setSide('og', true); });

LW.on('ready', fab);
LW.ogx = { excel, sprint, compose, serial, FN_CODE, cronSQL, zip };
}

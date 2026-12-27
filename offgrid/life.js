// LONEWOLF OS · Life update (v2.7)
// Daily Debrief, Library (PDF reader that feels like paper, bookmarks), Gym Lab, Ink Log (.docx word counts),
// Weekly Bounties, Weekly Wrapped (+ phone notifications), Insights, Season wake-up, and LOCK-IN (HUD mode).
// Talks to the rest of the app only through window.LW and LW.ops.
{
const BOOT_HASH = location.hash;
const O = LW.ops, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => LW.esc(s), day = () => LW.today(), X = () => O.X(), sfx = n => O.sfx(n);
const TR = O.TR, TRACKS = O.TRACKS;
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const local = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const dOff = n => { const d = new Date(); d.setDate(d.getDate() + n); return O.dkey(d); };
const wdName = k => new Date(k + 'T12:00:00Z').toLocaleDateString([], { weekday: 'short' });
const loadScript = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
async function pdfLib() { if (!window.pdfjsLib) { await loadScript('libs/doc/pdf.min.js'); } pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/doc/pdf.worker.min.js'; return pdfjsLib; }
const page = O.page, openOp = O.open;
const sessLive = id => { const s = X().sess[id]; return s && !s.del ? s : null; };

// ======================================================================
// DAILY DEBRIEF
// ======================================================================
const Q = [
  { k: 'gym', tr: 'gym', ic: '🏋️', q: 'Did the body get an upgrade today?', opts: [['Rest day', 0], ['30 min', 30], ['45 min', 45], ['1 h', 60], ['1 h 30', 90]], split: ['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full body', 'Cardio', 'Sport'] },
  { k: 'read', tr: 'read', ic: '📚', q: 'Pages decrypted from your own books?', opts: [['None', 0], ['10', 10], ['25', 25], ['50', 50], ['100+', 100]] },
  { k: 'write', tr: 'write', ic: '✍️', q: 'Words written on your own stories?', opts: [['None', 0], ['250', 250], ['500', 500], ['1k', 1000], ['2k+', 2000]] },
  { k: 'uni', tr: 'uni', ic: '🎓', q: 'Revision outside the app (lectures, labs, paper notes)?', opts: [['None', 0], ['30 min', 30], ['1 h', 60], ['2 h', 120], ['3 h+', 180]] },
  { k: 'sleep', ic: '😴', q: 'How long did you sleep last night?', opts: [['<5 h', 4.5], ['6 h', 6], ['7 h', 7], ['8 h', 8], ['9 h+', 9]] },
  { k: 'energy', ic: '⚡', q: 'Energy level today?', opts: [['1 · drained', 1], ['2', 2], ['3', 3], ['4', 4], ['5 · overclocked', 5]] }
];
// UNI asks only about study; OFF-GRID asks about the body, books, stories, sleep and energy
const ogW = () => !!(LW.og && LW.og.side() === 'og');
const activeQ = () => Q.filter(q => (!q.tr || !O.isPaused(q.tr)) && (ogW() ? q.k !== 'uni' : q.k === 'uni'));
const DONE = () => ogW() ? '_done' : '_doneU';
const debDay = d => (X().deb[d] ||= {});
function ans(d, k) { const a = (X().deb[d] || {})[k]; if (!a || a.v == null) return null; if (a.sid && !sessLive(a.sid)) return null; return a; }
function habitSet(d, tr, on, ids) {
  const done = [];
  O.live(X().habits).forEach(([id, h]) => {
    if (h.tr !== tr) return; if (!on && ids && !ids.includes(id)) return;
    const r = (X().hlog[d] ||= {}), cur = !!(r[id] && r[id].v);
    if (cur === on) return;
    r[id] = { v: on ? 1 : 0, t: Date.now() };
    if (d === day()) O.count('habit', on ? 1 : -1);
    O.addT(h.tr, on ? 10 : -10, null, d); done.push(id);
  });
  return done;
}
function clearAns(d, k) {
  const a = (X().deb[d] || {})[k]; if (!a) return;
  if (a.sid) O.delSession(a.sid, true);
  const q = Q.find(x => x.k === k);
  if (q && q.tr && a.hk && a.hk.length) habitSet(d, q.tr, false, a.hk);
  debDay(d)[k] = { v: null, t: Date.now() };
}
function answer(d, k, v, extra) {
  const q = Q.find(x => x.k === k);
  clearAns(d, k);
  const rec = { v, t: Date.now() };
  if (k === 'gym' && v > 0) { rec.sid = O.addSession('gym', v, Math.min(180, v), 'debrief', { kind: extra || '' }, `Training logged · ${v} min`, d); rec.split = extra || ''; }
  if (k === 'read' && v > 0) rec.sid = O.addSession('read', Math.round(v * 1.5), Math.min(150, v), 'debrief', { pages: v }, `${v} pages logged`, d);
  if (k === 'write' && v > 0) rec.sid = O.addSession('write', Math.round(v / 20), Math.min(150, Math.round(v / 25)), 'debrief', { words: v }, `${v} words logged`, d);
  if (k === 'uni' && v > 0) rec.sid = O.addSession('uni', v, Math.round(v / 2), 'debrief', null, `${v} min revision logged`, d);
  if (q && q.tr && v > 0) rec.hk = habitSet(d, q.tr, true);
  debDay(d)[k] = rec;
  const all = activeQ().every(x => ans(d, x.k));
  const dk = DONE(); if (all && activeQ().length && !(debDay(d)[dk] || {}).v) { debDay(d)[dk] = { v: 1, t: Date.now() }; O.count('debrief'); const og = ogW(); setTimeout(() => { O.addT(og ? 'life' : 'uni', 10, og ? 'FIELD REPORT FILED' : 'STUDY REPORT FILED', d); sfx('breach'); }, 700); }
  LW.save(); O.visit('debrief');
}
const optLabel = (q, v) => (q.opts.find(o => o[1] === v) || [String(v)])[0];
function qHTML(d, q, compact) {
  const a = ans(d, q.k);
  const lib = q.k === 'read' ? O.sessOn(d, s => s.src === 'book').reduce((x, s) => x + (s.pages || 0), 0) : 0;
  return `<div class="dq${a ? ' done' : ''}" data-dq="${q.k}" data-d="${d}"><div class="dqh"><span class="dqi">${q.ic}</span><b>${esc(q.q)}</b>${q.tr ? `<i class="tdot" style="background:${TRACKS[q.tr].c}"></i>` : ''}</div>
    ${lib ? `<p class="mut" style="margin:4px 0 0">Library already logged ${lib} pages here. Answer only for paper books.</p>` : ''}
    <div class="chips">${q.opts.map(([l, v]) => `<button class="chip${a && a.v === v ? ' on' : ''}" data-ans="${v}">${esc(l)}</button>`).join('')}</div>
    ${q.split && a && a.v > 0 ? `<div class="chips sub">${q.split.map(s => `<button class="chip${a.split === s ? ' on' : ''}" data-split="${esc(s)}">${esc(s)}</button>`).join('')}</div>` : ''}
    ${a && !compact ? '<p class="mut dqx">Tap your answer again to clear it.</p>' : ''}</div>`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-dq] [data-ans], [data-dq] [data-split]'); if (!c) return;
  const box = c.closest('[data-dq]'), k = box.dataset.dq, d = box.dataset.d;
  if (c.dataset.split != null) { const a = ans(d, k); if (!a) return; const s = X().sess[a.sid]; if (s) { s.kind = c.dataset.split; s.t = Date.now(); } a.split = c.dataset.split; a.t = Date.now(); LW.save(); sfx('tick'); return O.refreshAll(); }
  const v = +c.dataset.ans, a = ans(d, k);
  if (a && a.v === v) { clearAns(d, k); LW.save(); sfx('denied'); }
  else { answer(d, k, v); sfx(v ? 'granted' : 'tick'); }
  O.refreshAll(); const og = document.getElementById('ogDeb'); if (og) og.innerHTML = debriefCard();
});
function debStatus(d) { const qs = activeQ(); return { done: qs.filter(q => ans(d, q.k)).length, n: qs.length || 1 }; }
page('debrief', 'Debrief', 'Daily field report. One tap per question; it feeds your tracks, habits, charts and insights. Change your mind? Tap the answer again.', (body, arg) => {
  const d = arg === 'y' ? dOff(-1) : day();
  if (!ogW()) { const t = document.getElementById('opTitle'), sb = document.getElementById('opSub'); if (t) t.textContent = 'Study report'; if (sb) sb.textContent = 'Revision you did outside the app: lectures, labs, paper notes. It feeds your UNI track.'; }
  else { const t = document.getElementById('opTitle'); if (t) t.textContent = 'Field report'; }
  const st = debStatus(d);
  body.innerHTML = `<div class="chips"><button class="chip${d === day() ? ' on' : ''}" data-dday="t">Today</button><button class="chip${d !== day() ? ' on' : ''}" data-dday="y">Yesterday</button><span class="mut" style="align-self:center;margin-left:8px">${st.done}/${st.n} answered${(debDay(d)._done || {}).v ? ' · report filed ✓' : ' · finish all for +10 LIFE'}</span></div>
    <div class="dgrid">${activeQ().map(q => qHTML(d, q)).join('')}</div>`;
  body.querySelector('.chips').onclick = e => { const b = e.target.closest('[data-dday]'); if (b) { O.CUR.arg = b.dataset.dday; PAGES().debrief.r(body, b.dataset.dday); } };
});
const PAGES = () => O.PAGES;
function debriefCard() {
  const h = new Date().getHours(), y = dOff(-1);
  const yPending = h < 14 && debStatus(y).done === 0;
  const d = yPending ? y : day(), qs = activeQ(), next = qs.find(q => !ans(d, q.k)), st = debStatus(d);
  if (!qs.length) return '';
  const NM = ogW() ? 'FIELD REPORT' : 'STUDY REPORT', title = yPending ? NM + ' · YESTERDAY' : h < 12 ? NM + ' · early entry' : NM + ', SIR';
  if (!next) {
    const parts = qs.map(q => { const a = ans(d, q.k); return a ? `${q.ic} ${esc(optLabel(q, a.v))}${a.split ? ' ' + esc(a.split) : ''}` : ''; }).filter(Boolean);
    return `<div class="box debc"><h3>${title} ✓</h3><p class="mut">${parts.join(' &nbsp;·&nbsp; ')}</p><button class="btn sm" onclick="LW.ops.open('debrief')">Edit report</button></div>`;
  }
  return `<div class="box debc"><div class="row2" style="justify-content:space-between"><h3 style="margin:0">${title}</h3><span class="mut">${st.done}/${st.n}</span></div><div class="bar3" style="margin:8px 0 12px"><i style="width:${st.done / st.n * 100}%;background:var(--life)"></i></div>${qHTML(d, next, true)}<button class="btn sm" style="margin-top:8px" onclick="LW.ops.open('debrief'${yPending ? ",'y'" : ''})">See all questions</button></div>`;
}

// ======================================================================
// WEEKLY BOUNTIES
// ======================================================================
const weekStart = (off = 0) => { const d = new Date(); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd + off * 7); return O.dkey(d); };
const weekDays = ws => Array.from({ length: 7 }, (_, i) => { const d = new Date(ws + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + i); return d.toISOString().slice(0, 10); });
const inWeek = ws => { const w = weekDays(ws); return s => w.includes(s.d); };
const cntSum = (ws, k) => weekDays(ws).reduce((a, d) => a + ((X().cnt[d] || {})[k] || 0), 0);
const BOUNTY = [
  { k: 'gym4', tr: 'gym', t: 'Complete 4 training sessions', n: 4, v: ws => O.sessOn(null, s => inWeek(ws)(s) && s.tr === 'gym' && s.m > 0).length },
  { k: 'pages150', tr: 'read', t: 'Read 150 pages', n: 150, v: ws => O.sessOn(null, s => inWeek(ws)(s) && s.tr === 'read').reduce((a, s) => a + (s.pages || 0), 0) },
  { k: 'words3k', tr: 'write', t: 'Write 3,000 words', n: 3000, v: ws => O.sessOn(null, s => inWeek(ws)(s) && s.tr === 'write').reduce((a, s) => a + (s.words || 0), 0) },
  { k: 'heist2', tr: 'uni', t: 'Pull off 2 Heists', n: 2, v: ws => cntSum(ws, 'heist') },
  { k: 'breach4', tr: 'uni', t: 'Run 4 Breaches', n: 4, v: ws => cntSum(ws, 'breach') },
  { k: 'cards100', tr: 'uni', t: 'Burn 100 flashcards', n: 100, v: ws => weekDays(ws).reduce((a, d) => a + ((LW.S.days[d] || {}).cards || 0), 0) },
  { k: 'manual3', tr: 'uni', t: 'Study 3 Field Manual entries', n: 3, v: ws => cntSum(ws, 'manual') },
  { k: 'focus300', tr: null, t: '5 hours of Infiltration / Lock-in', n: 300, v: ws => O.sessOn(null, s => inWeek(ws)(s) && (s.src === 'focus' || s.src === 'lockin')).reduce((a, s) => a + s.m, 0) },
  { k: 'lockin2', tr: null, t: 'Finish 2 Lock-in sessions', n: 2, v: ws => O.sessOn(null, s => inWeek(ws)(s) && s.src === 'lockin').length },
  { k: 'debrief5', tr: 'life', t: 'File 5 complete debriefs', n: 5, v: ws => weekDays(ws).filter(d => ((X().deb[d] || {})._done || {}).v).length },
  { k: 'ops4', tr: 'life', t: 'Clear Daily Ops on 4 days', n: 4, v: ws => weekDays(ws).filter(d => X().opsPaid[d]).length },
  { k: 'habits12', tr: 'life', t: '12 habit check-ins', n: 12, v: ws => weekDays(ws).reduce((a, d) => a + Object.values(X().hlog[d] || {}).filter(r => r && r.v).length, 0) }
];
function bountiesFor(ws) {
  let h = 5381; for (const c of 'wk' + ws) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
  const r = () => (h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0) / 4294967296;
  const pool = BOUNTY.filter(b => !(b.tr && O.isPaused(b.tr)) && (ogW() ? b.tr !== 'uni' : b.tr === 'uni')), out = [];   // UNI bounties in UNI, personal ones in OFF-GRID
  while (out.length < 3 && pool.length) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out.map(b => { const v = b.v(ws); return { b, v: Math.min(v, b.n), done: v >= b.n, paid: !!X().badges[ws + ':' + b.k] }; });
}
function claimBounty(ws, k) {
  const it = bountiesFor(ws).find(x => x.b.k === k); if (!it || !it.done || it.paid) return;
  X().badges[ws + ':' + k] = Date.now(); O.visit('bounties'); sfx('breach');
  O.addT(it.b.tr || 'life', 60, 'BOUNTY CLAIMED · ' + it.b.t);
  O.refreshAll();
}
document.addEventListener('click', e => { const b = e.target.closest('[data-bclaim]'); if (b) claimBounty(b.dataset.ws, b.dataset.bclaim); });
const BADGE = { gym4: '🏋️', pages150: '📚', words3k: '✍️', heist2: '💰', breach4: '🛰️', cards100: '🔥', manual3: '🛡️', focus300: '🕶️', lockin2: '⚡', debrief5: '📋', ops4: '🎯', habits12: '🔁' };
function bountyHTML(ws, compact) {
  const list = bountiesFor(ws);
  return `<div class="opsl">${list.map(x => `<div class="opi${x.paid ? ' done' : ''}"><span class="ck">${BADGE[x.b.k] || '★'}</span><b>${esc(x.b.t)}</b><span class="mut">${x.v}/${x.b.n}</span><div class="meter"><i style="width:${x.v / x.b.n * 100}%;${x.b.tr ? `background:${TRACKS[x.b.tr].c}` : ''}"></i></div>${x.done && !x.paid ? `<button class="btn go sm" data-bclaim="${x.b.k}" data-ws="${ws}" style="grid-column:1/-1">Claim +60 XP & badge</button>` : ''}</div>`).join('')}</div>${compact ? '' : ''}`;
}
page('bounties', 'Weekly Bounties', 'Three bigger contracts every week (Monday reset). Each pays +60 XP and a badge. Paused tracks never show up.', body => {
  const ws = weekStart(), left = 7 - ((new Date().getDay() + 6) % 7);
  const badges = Object.entries(X().badges).sort((a, b) => b[0].localeCompare(a[0]));
  body.innerHTML = `<div class="opgrid"><div class="box"><h3>THIS WEEK · ${left} day${left > 1 ? 's' : ''} left</h3>${bountyHTML(ws)}</div>
    <div class="box"><h3>BADGE WALL · ${badges.length}</h3><div class="badges">${badges.map(([k]) => { const [w, b] = k.split(':'); const B = BOUNTY.find(x => x.k === b); return `<span class="badge" title="${esc(B ? B.t : b)} · week of ${w}">${BADGE[b] || '★'}<small>${w.slice(5)}</small></span>`; }).join('') || '<p class="mut">No badges yet. Claim your first bounty.</p>'}</div></div></div>`;
});

// ======================================================================
// LIBRARY + READER
// ======================================================================
const BookDB = (() => {
  let p = null;
  const db = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('lonewolf-books', 1); r.onupgradeneeded = () => { r.result.createObjectStore('pdf'); r.result.createObjectStore('cover'); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const op = async (st, mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(st, mode), s = t.objectStore(st), q = fn(s); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: (st, k) => op(st, 'readonly', s => s.get(k)), put: (st, k, v) => op(st, 'readwrite', s => s.put(v, k)), del: (st, k) => op(st, 'readwrite', s => s.delete(k)) };
})();
const books = () => O.live(X().books).map(([id, b]) => Object.assign({ id }, b));

// ---------------------------------------------------------------------
// HARDCOPY MAP. A PDF made from an ebook has its own arbitrary pagination,
// so a flat ratio drifts — worst at the two ends. Anchors fix that: pairs of
// (pdf page, hardcopy page) you read off the real book, usually chapter
// starts. Between anchors we interpolate; outside them we carry the nearest
// segment's slope. Two anchors is already far better than a ratio.
// Pure arithmetic: works offline, no AI.
// ---------------------------------------------------------------------
const hcAnchors = b => ((b && b.hcA) || []).filter(a => a && a[0] > 0 && a[1] > 0)
  .slice().sort((x, y) => x[0] - y[0]);
function hcPage(b, pdfPage, pdfTotal) {
  if (!b) return null;
  // extrapolating below the first anchor can go negative; a book has no page 0
  const clamp = n => n == null ? null : Math.max(1, b.hc ? Math.min(b.hc, n) : n);
  const A = hcAnchors(b);
  if (A.length >= 2) {
    let i = 0;
    while (i < A.length - 2 && pdfPage > A[i + 1][0]) i++;      // the segment it falls in
    const [x1, y1] = A[i], [x2, y2] = A[i + 1];
    if (x2 === x1) return clamp(y1);
    return clamp(Math.round(y1 + (pdfPage - x1) * (y2 - y1) / (x2 - x1)));
  }
  if (A.length === 1 && b.hc && pdfTotal > 0) {                 // one anchor + both totals
    const [x1, y1] = A[0];
    const m = (b.hc - y1) / Math.max(1, pdfTotal - x1);
    return clamp(Math.round(y1 + (pdfPage - x1) * m));
  }
  if (b.hc && pdfTotal > 0) return clamp(Math.round(pdfPage * b.hc / pdfTotal));  // last resort
  return null;
}
// the other way round: hardcopy page in hand -> which PDF page to open
function hcToPdf(b, hcP, pdfTotal) {
  if (!b) return null;
  const A = hcAnchors(b);
  if (A.length >= 2) {
    let i = 0;
    while (i < A.length - 2 && hcP > A[i + 1][1]) i++;
    const [x1, y1] = A[i], [x2, y2] = A[i + 1];
    if (y2 === y1) return x1;
    return Math.max(1, Math.min(pdfTotal, Math.round(x1 + (hcP - y1) * (x2 - x1) / (y2 - y1))));
  }
  if (b.hc && pdfTotal > 0) return Math.max(1, Math.min(pdfTotal, Math.round(hcP * pdfTotal / b.hc)));
  return null;
}
const hcOn = b => !!(b && (b.hc || hcAnchors(b).length >= 2));
function creditPages(id, n, quiet) {
  if (n <= 0) return;
  const b = X().books[id]; if (!b) return;
  const d = day();
  const capLeft = Math.max(0, 200 - O.sessOn(d, s => s.src === 'book').reduce((a, s) => a + (s.xp || 0), 0));
  let s = b.sid && b.sid.d === d && sessLive(b.sid.id);
  if (!s) { const sid = O.addSession('read', 0, 0, 'book', { pages: 0, book: id, note: clip(b.title, 40) }); b.sid = { d, id: sid }; s = X().sess[sid]; }
  const xp = Math.min(n, capLeft);
  s.pages = (s.pages || 0) + n; s.xp = (s.xp || 0) + xp; s.t = Date.now();
  O.visit('library');
  if (xp) O.addT('read', xp, quiet ? null : `${n} page${n > 1 ? 's' : ''} read`);
  b.t = Date.now();
  if (b.total && b.furthest >= b.total && !b.done) { b.done = Date.now(); setTimeout(() => { O.addT('read', 50, 'BOOK FINISHED · ' + clip(b.title, 30)); sfx('rankup'); }, 900); }
  LW.save();
}
function addMinutesRead(id, sec) {
  const b = X().books[id]; if (!b || !b.sid || b.sid.d !== day()) return;
  const s = sessLive(b.sid.id); if (!s) return;
  s.sec = (s.sec || 0) + sec; s.m = Math.round(s.sec / 60); s.t = Date.now();
}
const COVERC = ['#3a1c22', '#13283f', '#1f3324', '#3b2a12', '#2c1f3d', '#123536'];
function coverHTML(b, img) {
  const c = COVERC[[...b.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % COVERC.length];
  return img ? `<img src="${img}" alt="">` : `<div class="gcov" style="background:${c}"><b>${esc(clip(b.title, 48))}</b>${b.author ? `<small>${esc(clip(b.author, 30))}</small>` : ''}</div>`;
}
LW.bookStore = { BookDB, renderThumb: (...a) => renderThumb(...a), pdfLib: () => pdfLib() };
page('library', 'Library', 'Your own books. PDFs open in a paper-style reader that remembers your page. Paper books: just update the page you\'re on. 1 XP per new page read.', async body => {
  const list = books().sort((a, b) => (b.t || 0) - (a.t || 0));
  const covers = {}; for (const b of list) { try { covers[b.id] = await BookDB.get('cover', b.id); } catch (e) {} }
  const has = {}; for (const b of list) if (b.kind === 'pdf') { try { has[b.id] = !!(await BookDB.get('pdf', b.id)); } catch (e) { has[b.id] = false; } }
  if (!body.isConnected) return;
  setTimeout(() => LW.cloudBooks && LW.cloudBooks.auto(list, has), 300);
  body.innerHTML = `<div class="opgrid"><div class="box drop" id="bDrop"><h3>ADD A BOOK</h3><p class="mut">Drop a PDF here or pick one. With sync on, it goes to your private cloud and every device gets it.</p><div id="cbStat"></div>
      <input type="file" id="bFile" accept="application/pdf,.pdf" hidden><button class="btn go" id="bPick" style="width:100%">📄 Choose PDF</button>
      <div id="bNew"></div>
      <details style="margin-top:12px"><summary class="mut" style="cursor:pointer">Reading a paper book instead?</summary><input class="inp" id="pT" placeholder="Title"><input class="inp" id="pA" placeholder="Author (optional)"><div class="row2"><input class="inp" type="number" id="pN" placeholder="Total pages" style="flex:1"><input class="inp" type="number" id="pS" placeholder="I'm on page" style="flex:1"></div><button class="btn" id="pAdd" style="margin-top:8px;width:100%">Add paper book</button></details></div>
    ${list.map(b => { const pct = b.total ? Math.round((b.furthest || 0) / b.total * 100) : 0; return `<div class="bookc"><div class="cov">${coverHTML(b, covers[b.id])}</div><div class="bi"><b>${esc(b.title)}</b>${b.author ? `<span class="mut">${esc(b.author)}</span>` : ''}<span class="mut">${b.kind === 'pdf' ? 'PDF' : 'Paper'} · page ${b.page || 1}${b.total ? ' / ' + b.total : ''}${b.done ? ' · ✓ finished' : ''}</span><div class="bar3"><i style="width:${pct}%;background:var(--read)"></i></div><span class="mut">${pct}% read</span>
      <div class="row2" style="margin-top:auto">${b.kind === 'pdf' ? (has[b.id] ? `<button class="btn go sm" data-bread="${b.id}">▶ Continue</button>${b.cloud ? '<span class="mut cbok" title="On all your devices">☁</span>' : ''}` : b.cloud ? `<button class="btn go sm" data-bcloud="${b.id}">☁ Download to this device</button>` : `<label class="btn sm">Attach PDF on this device<input type="file" accept=".pdf,application/pdf" hidden data-battach="${b.id}"></label>`) : `<input class="inp" type="number" placeholder="Now on page" data-bpage="${b.id}" style="width:130px;margin:0"><button class="btn go sm" data-bupd="${b.id}">Update</button>`}<button class="btn sm" data-bdel="${b.id}">✕</button></div></div></div>`; }).join('')}</div>`;
  const pick = $('#bFile');
  $('#bPick').onclick = () => pick.click();
  pick.onchange = () => pick.files[0] && stageBook(pick.files[0]);
  const dz = $('#bDrop');
  ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => { const f = e.dataTransfer.files[0]; if (f) stageBook(f); });
  $('#pAdd').onclick = () => {
    const title = $('#pT').value.trim(); if (!title) return LW.toast('Give it a title', true);
    const total = +$('#pN').value || 0, start = Math.max(1, +$('#pS').value || 1);
    X().books[O.uid()] = { title, author: $('#pA').value.trim(), total, page: start, furthest: start - 1, kind: 'paper', t: Date.now(), added: day() };
    LW.save(); sfx('deploy'); PAGES().library.r(body);
  };
});
async function stageBook(f) {
  if (!/pdf$/i.test(f.type) && !/\.pdf$/i.test(f.name)) return LW.toast('That isn\'t a PDF', true);
  const box = $('#bNew'); box.innerHTML = '<p class="mut">Opening the book…</p>';
  try {
    const lib = await pdfLib(), buf = await f.arrayBuffer();
    const doc = await lib.getDocument({ data: buf.slice(0) }).promise;
    let title = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
    try { const m = await doc.getMetadata(); if (m && m.info && m.info.Title && m.info.Title.trim().length > 2) title = m.info.Title.trim(); } catch (e) {}
    const cover = await renderThumb(doc, 1);
    box.innerHTML = `<div class="stage"><div class="cov sm">${coverHTML({ id: 'x', title }, cover)}</div><div style="flex:1"><input class="inp" id="nT" value="${esc(title)}"><input class="inp" id="nA" placeholder="Author (optional)"><label class="mut">Already reading it? Start at page</label><input class="inp" type="number" id="nS" value="1" min="1" max="${doc.numPages}"><p class="mut">${doc.numPages} pages · ${(f.size / 1048576).toFixed(1)} MB</p><button class="btn go" id="nGo" style="width:100%">Add to Library</button></div></div>`;
    $('#nGo').onclick = async () => {
      const id = O.uid(), start = Math.min(doc.numPages, Math.max(1, +$('#nS').value || 1));
      await BookDB.put('pdf', id, buf); if (cover) await BookDB.put('cover', id, cover);
      X().books[id] = { title: $('#nT').value.trim() || title, author: $('#nA').value.trim(), total: doc.numPages, page: start, furthest: start - 1, kind: 'pdf', file: { name: f.name, size: f.size }, t: Date.now(), added: day() };
      LW.save(); sfx('deploy'); LW.toast(start > 1 ? `Bookmark set at page ${start}` : 'Book added'); if (LW.cloudBooks) LW.cloudBooks.up(id);
      PAGES().library.r($('#opBody'));
    };
  } catch (e) { box.innerHTML = `<p class="mut" style="color:var(--red)">Couldn't open that PDF: ${esc(e.message || e)}</p>`; }
}
async function renderThumb(doc, n) {
  try { const p = await doc.getPage(n), v = p.getViewport({ scale: 1 }), sc = 240 / v.height, vp = p.getViewport({ scale: sc }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; return c.toDataURL('image/jpeg', .72); } catch (e) { return null; }
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-bread]'); if (r) return Reader.open(r.dataset.bread);
  const u = e.target.closest('[data-bupd]');
  if (u) {
    const id = u.dataset.bupd, b = X().books[id], n = Math.round(+document.querySelector(`[data-bpage="${id}"]`).value);
    if (!(n > 0)) return LW.toast('Type the page you\'re on', true);
    const gain = Math.min(300, n - 1 - (b.furthest || 0));
    b.page = n; b.furthest = Math.max(b.furthest || 0, n - 1); b.t = Date.now();
    if (gain > 0) creditPages(id, gain); else { LW.save(); LW.toast('Bookmark updated'); }
    sfx('flip'); return PAGES().library.r($('#opBody'));
  }
  const d = e.target.closest('[data-bdel]');
  if (d) { const id = d.dataset.bdel; if (d.dataset.arm !== '1') { d.dataset.arm = '1'; d.textContent = 'remove?'; return; } X().books[id] = { del: 1, t: Date.now() }; BookDB.del('pdf', id).catch(() => {}); BookDB.del('cover', id).catch(() => {}); LW.save(); PAGES().library.r($('#opBody')); }
});
document.addEventListener('change', async e => {
  const a = e.target.closest('[data-battach]'); if (!a || !a.files[0]) return;
  const id = a.dataset.battach, buf = await a.files[0].arrayBuffer();
  try { const lib = await pdfLib(), doc = await lib.getDocument({ data: buf.slice(0) }).promise; await BookDB.put('pdf', id, buf); const c = await renderThumb(doc, 1); if (c) await BookDB.put('cover', id, c); LW.toast('PDF attached on this device'); if (LW.cloudBooks) LW.cloudBooks.up(id); PAGES().library.r($('#opBody')); }
  catch (er) { LW.toast('Couldn\'t open that PDF', true); }
});

// ---------- the reader (v4: paper book: drag the page, real page stack, chapters, bookmarks, quotes) ----------
const Reader = (() => {
  let R = null;
  const ZOOMS = [1, 1.25, 1.5, 1.75, 2], ZM = () => { const z = +local.get('lw-rd-zoom'); return ZOOMS.includes(z) ? z : 1; };
  const spread = () => { if (ZM() > 1) return false; const l = local.get('lw-rd-lay') || 'auto'; return l === '2' ? innerWidth >= 600 : l === '1' ? false : innerWidth >= 900 && innerWidth > innerHeight * 1.15; };
  const first = p => !spread() ? p : p <= 1 ? 1 : (p % 2 === 0 ? p : p - 1);   // spreads: [1], [2,3], [4,5]…
  const pagesAt = s => !spread() ? [s] : s === 1 ? [null, 1] : [s, s + 1 <= R.doc.numPages ? s + 1 : null];
  const nextS = d => { const step = spread() ? (R.s === 1 && d > 0 ? 1 : 2) : 1; return d > 0 ? R.s + step : (spread() && R.s === 2 ? 1 : R.s - step); };
  // the text block of a page (from the PDF's own text positions), plus a small margin; null = keep the whole page
  async function bbox(p, n, v) {
    if (!R) return null; R.bb ||= {}; if (n in R.bb) return R.bb[n];
    let out = null;
    try { const tc = await p.getTextContent(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, k = 0;
      tc.items.forEach(it => { if (!it.str || !it.str.trim()) return; const t = it.transform, h = Math.hypot(t[2], t[3]) || it.height || 10, r = v.convertToViewportRectangle([t[4], t[5] - h * 0.25, t[4] + (it.width || 0), t[5] + h]); x0 = Math.min(x0, r[0], r[2]); x1 = Math.max(x1, r[0], r[2]); y0 = Math.min(y0, r[1], r[3]); y1 = Math.max(y1, r[1], r[3]); k++; });
      if (k >= 3) { const px = v.width * 0.045, py = v.height * 0.035; x0 = Math.max(0, x0 - px); y0 = Math.max(0, y0 - py); x1 = Math.min(v.width, x1 + px); y1 = Math.min(v.height, y1 + py);
        if ((x1 - x0) * (y1 - y0) > v.width * v.height * 0.18) out = [x0, y0, x1, y1]; } } catch (e) {}
    R.bb[n] = out; return out;
  }
  async function draw(canvas, n) {
    const ctx = canvas.getContext('2d');
    if (!n) { canvas.width = 10; canvas.height = 10; ctx.clearRect(0, 0, 10, 10); canvas.dataset.blank = '1'; return; }
    delete canvas.dataset.blank;
    if (!R) return; const p = await R.doc.getPage(n), host = canvas.parentElement, v = p.getViewport({ scale: 1 });
    const bx = local.get('lw-rd-crop') === '0' ? null : await bbox(p, n, v);
    const W = bx ? bx[2] - bx[0] : v.width, H = bx ? bx[3] - bx[1] : v.height;
    const sc = Math.min((host.clientWidth - 8) / W, (host.clientHeight - 8) / H) * (host.classList.contains('leaf') ? ZM() : 1), dpr = Math.min(3, (devicePixelRatio || 1) * 1.25);
    const vp = p.getViewport(bx ? { scale: sc * dpr, offsetX: -bx[0] * sc * dpr, offsetY: -bx[1] * sc * dpr } : { scale: sc * dpr });
    if (bx) { vp.width = W * sc * dpr; vp.height = H * sc * dpr; }
    canvas.width = vp.width; canvas.height = vp.height; canvas.style.width = vp.width / dpr + 'px'; canvas.style.height = vp.height / dpr + 'px';
    await p.render({ canvasContext: ctx, viewport: vp }).promise;
  }
  function copy(src, dst) { dst.width = src.width; dst.height = src.height; dst.style.width = src.style.width; dst.style.height = src.style.height; if (src.dataset.blank) dst.dataset.blank = '1'; else delete dst.dataset.blank; if (src.width > 10) dst.getContext('2d').drawImage(src, 0, 0); else dst.getContext('2d').clearRect(0, 0, dst.width, dst.height); }
  const clone = c => { const k = document.createElement('canvas'); copy(c, k); return k; };
  // build the turning leaf: front = page lifting away, back = page landing; the page underneath is revealed
  async function prepare(s, dir) {
    s = Math.max(1, Math.min(R.doc.numPages, first(s)));
    const pg = pagesAt(s), leaves = $$('.reader .leaf canvas'), old = leaves.map(clone);
    const snap = leaves.map(c => c.dataset.blank ? '' : c.toDataURL('image/jpeg', .82));
    const tmp = pg.map(() => document.createElement('canvas'));
    for (let i = 0; i < pg.length; i++) { const host = leaves[i].parentElement, off = document.createElement('div'); off.style.cssText = `position:absolute;visibility:hidden;width:${host.clientWidth}px;height:${host.clientHeight}px`; off.append(tmp[i]); document.body.append(off); await draw(tmp[i], pg[i]); off.remove(); }
    if (!R) return null;
    const shots = tmp.map((c, i) => pg[i] ? c.toDataURL('image/jpeg', .85) : ''), two = leaves.length === 2;
    const fl = $('.reader .flip'); fl.className = 'flip ' + (two ? (dir > 0 ? 'fwd' : 'back') : 'single ' + (dir > 0 ? 'fwd' : 'back')); fl.style.transform = ''; fl.style.transition = '';
    const fr = fl.querySelector('.ff'), bk = fl.querySelector('.fb'), face = (el, url, src) => { el.innerHTML = (url ? `<img alt="" src="${url}" style="width:${src.style.width};height:${src.style.height}">` : '') + '<i class="shade"></i>'; };
    if (two) { face(fr, dir > 0 ? snap[1] : snap[0], dir > 0 ? leaves[1] : leaves[0]); face(bk, dir > 0 ? shots[0] : shots[1], dir > 0 ? tmp[0] : tmp[1]); }
    else if (dir > 0) { face(fr, snap[0], leaves[0]); face(bk, '', null); }
    else { face(fr, shots[0], tmp[0]); face(bk, '', null); }   // single page going back: the previous page lands back on top
    // what's underneath while the leaf moves
    if (two) { const under = dir > 0 ? 1 : 0; copy(tmp[under], leaves[under]); }
    else if (dir > 0) copy(tmp[0], leaves[0]);
    fl.hidden = false;
    return { s, tmp, two, fl, leaves, old, dir,
      finish() { this.tmp.forEach((c, i) => copy(c, this.leaves[i])); this.fl.hidden = true; this.fl.className = 'flip'; this.fl.style.transform = ''; this.fl.style.transition = ''; },
      cancel() { this.old.forEach((c, i) => copy(c, this.leaves[i])); this.fl.hidden = true; this.fl.className = 'flip'; this.fl.style.transform = ''; this.fl.style.transition = ''; } };
  }
  // angle for progress p (0 → 1) of a turn; the shade darkens mid-turn like real paper
  function pose(T, p) {
    p = Math.max(0, Math.min(1, p)); const a = T.dir > 0 ? -180 * p : 180 * p, single = !T.two;
    const base = single ? (T.dir > 0 ? -180 * p : -180 * (1 - p)) : a;
    T.fl.style.transform = `rotateY(${base}deg)`;
    T.fl.querySelectorAll('.shade').forEach(s => { s.style.opacity = (Math.sin(p * Math.PI) * 0.55).toFixed(3); });
  }
  async function settle(T, done, ms = 360) {
    const p = done ? 1 : 0; T.fl.style.transition = `transform ${ms}ms cubic-bezier(.3,.1,.2,1)`; pose(T, p);
    await new Promise(r => setTimeout(r, ms + 20));
    if (!R) return;
    if (done) { T.finish(); R.s = T.s; sfx('flip'); after(); } else T.cancel();
  }
  async function show(s, dir) {
    if (R.busy) return; R.busy = true;
    s = Math.max(1, Math.min(R.doc.numPages, first(s)));
    if (dir && ZM() === 1 && !document.documentElement.classList.contains('rm')) { const T = await prepare(s, dir); if (!T) return; pose(T, 0); void T.fl.offsetWidth; await settle(T, true, 560); }
    else { const pg = pagesAt(s), leaves = $$('.reader .leaf canvas'); for (let i = 0; i < pg.length; i++) { if (!R) return; await draw(leaves[i], pg[i]); } R.s = s; if (ZM() > 1) pan(dir < 0 ? 'end' : 'start'); if (dir) sfx('flip'); after(); }
    if (R) R.busy = false;
  }
  // zoomed page: move it around inside the leaf. x/y = offset from centre, clamped so no empty space shows
  function pan(to, dx = 0, dy = 0) {
    if (!R) return; const c = R.el.querySelector('.leaf.l canvas'), lf = c && c.parentElement; if (!lf) return;
    const mx = Math.max(0, (parseFloat(c.style.width) - lf.clientWidth) / 2), my = Math.max(0, (parseFloat(c.style.height) - lf.clientHeight) / 2);
    R.pan ||= { x: 0, y: 0 };
    if (to === 'start') R.pan = { x: mx, y: my }; else if (to === 'end') R.pan = { x: -mx, y: -my };
    else { R.pan.x += dx; R.pan.y += dy; }
    R.pan.x = Math.max(-mx, Math.min(mx, R.pan.x)); R.pan.y = Math.max(-my, Math.min(my, R.pan.y));
    c.style.transform = ZM() > 1 ? `translate(calc(-50% + ${R.pan.x}px),calc(-50% + ${R.pan.y}px))` : '';
    return { mx, my };
  }
  // zoomed reading by taps (dragging still works the same):
  // 1 tap RIGHT → slide to the right part of the same lines      1 tap LEFT → slide back to the left part
  // (tap LEFT again when you're already on the left → down to the next lines, for when you reach the bottom of the screen)
  // 2 quick taps RIGHT → next page                               2 quick taps LEFT → previous page
  // Not zoomed: taps turn pages as always.
  function step(d) {
    if (ZM() === 1) return turn(d);
    const now = Date.now(), last = R.tap;
    if (last && last.d === d && now - last.t < 380) { R.tap = null; edgeHint(d > 0 ? '⇥' : '⇤'); return turn(d); }   // double tap = page
    R.tap = { d, t: now };
    const lf = R.el.querySelector('.leaf.l'), m = pan(), atL = R.pan.x >= m.mx - 1, atR = R.pan.x <= -m.mx + 1, atBot = R.pan.y <= -m.my + 1;
    if (d > 0) { if (!atR) { pan(null, -(R.pan.x + m.mx), 0); edgeHint('▸'); } else edgeHint('▸▸'); return; }
    if (!atL) { pan(null, m.mx - R.pan.x, 0); edgeHint('◂'); return; }
    if (!atBot) { pan(null, 0, -lf.clientHeight * 0.6); edgeHint('▾'); return; }
    edgeHint('◂◂');
  }
  // a small arrow flash so you see where the view jumped
  function edgeHint(ch) { if (!R) return; let e = R.el.querySelector('.rdhint'); if (!e) { e = document.createElement('div'); e.className = 'rdhint'; R.el.querySelector('.desk').append(e); } e.textContent = ch; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function setZoom(z) { local.set('lw-rd-zoom', String(z)); if (!R) return; const id = R.id, wasSpread = !!R.el.querySelector('.leaf.r'); R.el.classList.toggle('zoomed', z > 1); R.pan = { x: 0, y: 0 }; if (z === 1) R.el.querySelectorAll('.leaf canvas').forEach(c => { c.style.transform = ''; }); if (wasSpread !== spread()) { close(); open(id); } else { R.busy = false; show(R.s, 0); } LW.toast(z === 1 ? 'Zoom: fit page' : `Zoom: ${Math.round(z * 100)}%`); if (z > 1 && !local.get('lw-rd-tiphint')) { local.set('lw-rd-tiphint', '1'); setTimeout(() => LW.toast('Zoomed: 1 tap = slide along the line · 2 quick taps = turn the page'), 1600); } }
  function after() { learn(); const b = X().books[R.id]; b.page = R.s; b.t = Date.now(); LW.save(); hud(); armCredit(); }
  function visiblePages() { return pagesAt(R.s).filter(Boolean); }
  function armCredit() {
    clearTimeout(R.ct);
    R.ct = setTimeout(() => {
      if (!R || document.hidden) return;
      const b = X().books[R.id]; let n = 0;
      visiblePages().forEach(p => { if (p === (b.furthest || 0) + 1) { b.furthest = p; n++; } });
      if (n) { creditPages(R.id, n, true); R.gained += n; hud(); LW.og && LW.og.evalAuto(day()); }
    }, 6000);
  }
  const chapterAt = p => { let c = null; (R.toc || []).forEach(t => { if (t.page && t.page <= p && (!c || t.page >= c.page)) c = t; }); return c; };
  function edges() {   // the paper stack: thicker on the left as you read
    const b = X().books[R.id], tot = R.doc.numPages, done = Math.min(1, (R.s - 1) / Math.max(1, tot - 1)), L = Math.round(1 + done * 9), Rr = Math.round(1 + (1 - done) * 9), sh = (n, side) => Array.from({ length: n }, (_, i) => `${side * (i + 1) * 1.6}px 0 0 ${i % 2 ? '#d9cbad' : '#e8dcc2'}`).join(',');
    const l = $('.reader .leaf.l'), r = $('.reader .leaf.r');
    if (r) { l.style.setProperty('--stack', sh(L, -1)); r.style.setProperty('--stack', sh(Rr, 1)); } else l.style.setProperty('--stack', sh(Rr, 1));
  }
  function speed() { const b = X().books[R.id]; return b.spp || 75; }   // seconds per page (learned)
  function learn() { const now = Date.now(), dt = (now - (R.lt || now)) / 1000; R.lt = now; if (dt > 8 && dt < 600) { const b = X().books[R.id]; b.spp = Math.round((b.spp || 75) * 0.85 + dt / visiblePages().length * 0.15); } }
  const mins = n => n < 1 ? '<1 min' : n < 60 ? Math.round(n) + ' min' : Math.floor(n / 60) + ' h ' + Math.round(n % 60) + ' min';
  function hud() {
    const b = X().books[R.id], vp = visiblePages(), pct = Math.round((b.furthest || 0) / R.doc.numPages * 100), ch = chapterAt(Math.max(...vp)), nxt = (R.toc || []).filter(t => t.page > Math.max(...vp)).sort((a, z) => a.page - z.page)[0];
    $('#rdPg').textContent = `${vp.join('–')} / ${R.doc.numPages}`;
    const hcEl = $('#rdHc');
    if (hcEl) {
      // mirrors the spread: two pages showing means two hardcopy numbers
      const hs = vp.map(p => hcPage(b, p, R.doc.numPages)).filter(n => n != null);
      hcEl.textContent = hs.length ? `Hardcopy: about p. ${[...new Set(hs)].join('–')}` : '';
      hcEl.hidden = !hs.length;
    }
    $('#rdPct').textContent = `${pct}% read${R.gained ? ` · +${R.gained} pages this sitting` : ''}`;
    $('#rdCh').textContent = ch ? clip(ch.title, 50) : '';
    const last = Math.max(...vp), toCh = nxt ? nxt.page - last : null, toEnd = R.doc.numPages - last, sp = speed() / 60;
    const ft = R.el.querySelector('.rfoot'); if (ft) ft.innerHTML = `<span>${ch ? esc(clip(ch.title, 34)) : esc(clip(b.title, 34))}</span><span>${toCh != null ? `${mins(toCh * sp)} left in chapter` : `${mins(toEnd * sp)} left in book`}</span><span>${vp.join('–')} / ${R.doc.numPages} · ${Math.round(last / R.doc.numPages * 100)}%</span>`;
    $('#rdSl').value = R.s;
    const ahead = Math.min(...vp) > (b.furthest || 0) + 1;
    $('#rdAhead').hidden = !ahead;
    const marks = b.marks || {}, on = vp.some(p => marks[p]);
    $('.reader .ribbon').hidden = !on && !vp.includes(b.page) && !vp.includes(R.s);
    $('#rdMark').classList.toggle('on', on); $('#rdMark').textContent = on ? '🔖 Marked' : '🔖 Mark';
    edges();
  }
  // immersive: bars fade after a few quiet seconds; tap the middle to bring them back
  function poke() { if (!R) return; R.el.classList.remove('calm'); clearTimeout(R.calm); R.calm = setTimeout(() => { if (!R) return; if (R.el.querySelector('.rmenu:not([hidden]), .rtop:hover, .rbot:hover')) return poke(); R.el.classList.add('calm'); }, 3500); }
  async function loadToc() {
    try { const ol = await R.doc.getOutline(); if (!ol) return; const out = [];
      const walk = async (items, lvl) => { for (const it of items) { let page = null; try { let dest = it.dest; if (typeof dest === 'string') dest = await R.doc.getDestination(dest); if (dest && dest[0]) page = (await R.doc.getPageIndex(dest[0])) + 1; } catch (e) {} out.push({ title: it.title, page, lvl }); if (it.items && it.items.length && lvl < 2) await walk(it.items, lvl + 1); } };
      await walk(ol, 0); if (R) { R.toc = out.filter(t => t.page); hud(); } } catch (e) {}
  }
  function menu(kind) {
    const m = R.el.querySelector('.rmenu'), b = X().books[R.id];
    if (!m.hidden && m.dataset.k === kind) { m.hidden = true; return; }
    m.dataset.k = kind; m.hidden = false;
    if (kind === 'toc') m.innerHTML = `<h4>CHAPTERS</h4>${(R.toc || []).map(t => `<button data-go="${t.page}" style="padding-left:${10 + t.lvl * 14}px" class="${chapterAt(R.s) === t ? 'on' : ''}"><span>${esc(t.title)}</span><small>${t.page}</small></button>`).join('') || '<p class="mut">This PDF has no chapter list inside it. Use bookmarks instead.</p>'}`;
    if (kind === 'marks') m.innerHTML = `<h4>BOOKMARKS</h4>${Object.entries(b.marks || {}).sort((a, z) => +a[0] - +z[0]).map(([p, v]) => `<button data-go="${p}"><span>Page ${p}${v.note ? ' · ' + esc(clip(v.note, 40)) : ''}</span><small>${new Date(v.t).toLocaleDateString()}</small></button>`).join('') || '<p class="mut">No bookmarks yet. Tap 🔖 Mark on a page.</p>'}`;
    if (kind === 'find') { m.innerHTML = `<h4>SEARCH THE BOOK</h4><input class="inp" id="rdQ" placeholder="A word or a line…" style="margin:0 0 8px"><div id="rdQr"></div>`; const q = m.querySelector('#rdQ'); setTimeout(() => q.focus(), 30); q.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') find(q.value.trim()); }; }
    if (kind === 'paper') {
      const A = (b.hcA || []), tot = R.doc.numPages;   // raw: a half-typed pair has to stay on screen
      m.innerHTML = `<h4>HARDCOPY</h4>
        <p class="mut sm">Reading the same book on paper? Give it the real page numbers and the reader shows where you are in it.</p>
        <label class="hcf">Pages in the hardcopy<input class="inp" id="hcT" type="number" inputmode="numeric" value="${b.hc || ''}" placeholder="e.g. 605"></label>
        <h4 style="margin-top:12px">ANCHORS</h4>
        <p class="mut sm">A pair you can see on both: open a chapter in each and type the two page numbers. Two pairs is usually enough; three is plenty.</p>
        <div id="hcA">${A.map(([x, y], i) => `<div class="hcrow"><span>app</span><input class="inp" type="number" data-ax="${i}" value="${x || ''}">
          <span>paper</span><input class="inp" type="number" data-ay="${i}" value="${y || ''}"><button class="btn sm" data-adel="${i}">✕</button></div>`).join('')}</div>
        <div class="row2" style="gap:8px;flex-wrap:wrap"><button class="btn sm" id="hcAdd">＋ add a pair</button>
          <button class="btn sm" id="hcHere">use this page</button></div>
        ${hcOn(b) ? `<p class="hcnow">Right now · app p.${R.s} = about hardcopy p.${hcPage(b, R.s, tot)}</p>` : ''}
        <h4 style="margin-top:12px">GO TO A HARDCOPY PAGE</h4>
        <div class="row2" style="gap:8px"><input class="inp" id="hcGo" type="number" inputmode="numeric" placeholder="paper page" style="flex:1">
          <button class="btn go" id="hcGoB">Open it</button></div>`;
      const save = () => { b.t = Date.now(); LW.save(); hud(); };
      const readRows = () => { const rows = [];
        m.querySelectorAll('.hcrow').forEach((r2, i) => { const x = +r2.querySelector(`[data-ax="${i}"]`).value, y = +r2.querySelector(`[data-ay="${i}"]`).value;
          if (x > 0 || y > 0) rows.push([x, y]); });
        b.hcA = rows; };
      m.querySelector('#hcT').onchange = e => { const v = Math.round(+e.target.value); if (v > 0) b.hc = v; else delete b.hc; save(); menu('paper'); menu('paper'); };
      m.querySelectorAll('[data-ax],[data-ay]').forEach(i => i.onchange = () => {
        readRows(); save();
        const line = m.querySelector('.hcnow'), txt = hcOn(b) ? `Right now · app p.${R.s} = about hardcopy p.${hcPage(b, R.s, tot)}` : '';
        if (line) line.textContent = txt;
        else if (txt) m.querySelector('#hcAdd').closest('.row2').insertAdjacentHTML('afterend', `<p class="hcnow">${txt}</p>`);
      });
      m.querySelector('#hcAdd').onclick = () => { readRows(); (b.hcA ||= []).push([R.s, '']); save(); m.dataset.k = ''; menu('paper'); };
      m.querySelector('#hcHere').onclick = () => { readRows(); (b.hcA ||= []).push([R.s, '']); save(); m.dataset.k = ''; menu('paper');
        setTimeout(() => { const last = m.querySelectorAll('[data-ay]'); if (last.length) last[last.length - 1].focus(); }, 40); };
      m.querySelectorAll('[data-adel]').forEach(bt => bt.onclick = () => { readRows(); b.hcA.splice(+bt.dataset.adel, 1); save(); m.dataset.k = ''; menu('paper'); });
      const go = () => { const v = Math.round(+m.querySelector('#hcGo').value); if (!(v > 0)) return;
        const t = hcToPdf(b, v, tot); if (t) { m.hidden = true; show(t, 0); LW.toast(`Paper p.${v} → app p.${t}`); } else LW.toast('Set the hardcopy pages first', true); };
      m.querySelector('#hcGoB').onclick = go;
      m.querySelector('#hcGo').onkeydown = e => { if (e.key === 'Enter') go(); };
    }
    if (kind === 'look') m.innerHTML = `<h4>PAPER</h4><div class="chips" id="rdTh" style="margin:0 0 10px">${['paper', 'sepia', 'night', 'ink'].map(t => `<button class="chip${R.el.classList.contains('t-' + t) ? ' on' : ''}" data-th="${t}">${t}</button>`).join('')}</div><label>Brightness<input type="range" id="rdBr" min="35" max="100" value="${local.get('lw-rd-br') || 100}"></label><label class="row2"><input type="checkbox" id="rdCrop" ${local.get('lw-rd-crop') === '0' ? '' : 'checked'}> Crop page margins (bigger text)</label><h4>ZOOM</h4><div class="chips" id="rdZm" style="margin:0 0 10px">${ZOOMS.map(z => `<button class="chip${ZM() === z ? ' on' : ''}" data-zm="${z}">${z === 1 ? 'Fit' : Math.round(z * 100) + '%'}</button>`).join('')}</div><h4>PAGES</h4><div class="chips" id="rdLay" style="margin:0 0 10px">${[['auto', 'Auto'], ['1', 'One page'], ['2', 'Two pages']].map(([k, l]) => `<button class="chip${(local.get('lw-rd-lay') || 'auto') === k ? ' on' : ''}" data-lay="${k}">${l}</button>`).join('')}</div><label>Warmth<input type="range" id="rdWm" min="0" max="60" value="${local.get('lw-rd-wm') || 0}"></label>`;
    m.onclick = e => { const g = e.target.closest('[data-go]'); if (g) { m.hidden = true; show(+g.dataset.go, 0); return; } const t = e.target.closest('[data-th]'); if (t) { local.set('lw-rd-theme', t.dataset.th); R.el.className = R.el.className.replace(/\bt-\w+/, 't-' + t.dataset.th); m.querySelectorAll('[data-th]').forEach(c => c.classList.toggle('on', c === t)); } };
    const cr = m.querySelector('#rdCrop'); if (cr) cr.onchange = () => { local.set('lw-rd-crop', cr.checked ? '1' : '0'); R.bb = {}; show(R.s, 0); };
    const zm = m.querySelector('#rdZm'); if (zm) zm.onclick = e => { const b2 = e.target.closest('[data-zm]'); if (!b2) return; zm.querySelectorAll('[data-zm]').forEach(c => c.classList.toggle('on', c === b2)); m.hidden = true; setZoom(+b2.dataset.zm); };
    const ly = m.querySelector('#rdLay'); if (ly) ly.onclick = e => { const b2 = e.target.closest('[data-lay]'); if (!b2) return; local.set('lw-rd-lay', b2.dataset.lay); const id = R.id; close(); open(id); };
    const br = m.querySelector('#rdBr'); if (br) { br.oninput = () => { local.set('lw-rd-br', br.value); light(); }; m.querySelector('#rdWm').oninput = e => { local.set('lw-rd-wm', e.target.value); light(); } }
  }
  // curly vs straight quotes, the three dashes, ellipses — all the same thing to a reader.
  // Both the needle and the haystack go through this, or the match and the highlight disagree.
  const normQ = t => String(t || '')
    .replace(/[\u2018\u2019\u201A\u201B\u2032\u00B4`]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F\u2033]/g, '"')
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00A0/g, ' ')
    .replace(/\s+/g, ' ');
  async function find(q) {
    const out = R.el.querySelector('#rdQr'); if (!q || q.length < 2) return; out.innerHTML = '<p class="mut">Searching…</p>';
    R.txt ||= {}; const hits = [], ql = normQ(q).toLowerCase(), qh = normQ(q);
    for (let n = 1; n <= R.doc.numPages && hits.length < 60; n++) { if (!R) return; if (!(n in R.txt)) { try { const p = await R.doc.getPage(n); R.txt[n] = (await p.getTextContent()).items.map(i => i.str).join(' ').replace(/\s+/g, ' '); } catch (e) { R.txt[n] = ''; } }
      const t = normQ(R.txt[n]), i = t.toLowerCase().indexOf(ql); if (i >= 0) hits.push({ n, s: t.slice(Math.max(0, i - 40), i + q.length + 50) });
      if (n % 25 === 0) out.innerHTML = `<p class="mut">Searching… page ${n} / ${R.doc.numPages}</p>`; }
    out.innerHTML = hits.map(h => `<button data-go="${h.n}"><span>…${esc(h.s).replace(new RegExp(qh.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), x => `<mark>${x}</mark>`)}…</span><small>p.${h.n}</small></button>`).join('') || '<p class="mut">No match.</p>';
  }
  function light() { if (!R) return; R.el.style.setProperty('--dim', String(1 - (+(local.get('lw-rd-br') || 100)) / 100)); R.el.style.setProperty('--warm', String((+(local.get('lw-rd-wm') || 0)) / 100)); }
  async function open(id) {
    const b = X().books[id]; if (!b) return;
    const buf = await BookDB.get('pdf', id); if (!buf) return LW.toast('PDF not on this device', true);
    const lib = await pdfLib();
    const doc = await lib.getDocument({ data: buf.slice(0) }).promise;
    const theme = local.get('lw-rd-theme') || 'paper';
    const el = document.createElement('div'); el.className = 'reader ebook t-' + theme;
    el.innerHTML = `<div class="rtop"><button class="btn sm" id="rdX">✕</button><b class="rtt">${esc(clip(b.title, 60))}</b><span id="rdPg" class="mut"></span><span id="rdHc" class="mut hcpill" hidden></span><span id="rdPct" class="mut"></span><span class="sp"></span><button class="btn sm" data-rm="toc">☰ Chapters</button><button class="btn sm" data-rm="marks">🔖 List</button><button class="btn sm" id="rdMark">🔖 Mark</button><button class="btn sm" id="rdQuote">❝ Quote</button><button class="btn sm" data-rm="find">🔍</button><button class="btn sm" data-rm="paper">📖</button><button class="btn sm" data-rm="look">Aa</button></div>
      <div class="rmenu" hidden></div>
      <div class="desk"><div class="bookv${spread() ? '' : ' single'}"><div class="leaf l"><canvas></canvas><i class="grain"></i><i class="curve"></i></div>${spread() ? '<div class="leaf r"><canvas></canvas><i class="grain"></i><i class="curve"></i><i class="ribbon"></i></div>' : ''}<div class="spine"></div><div class="flip" hidden><div class="ff"></div><div class="fb"></div></div><button class="tz tl" aria-label="Previous page"></button><button class="tz tm" aria-label="Show controls"></button><button class="tz tr" aria-label="Next page"></button></div><i class="rdim"></i></div><button class="rpill" id="rdHud" aria-label="Show controls">☰</button><div class="rfoot"></div>
      <div class="rbot"><button class="btn sm" id="rdP">◀</button><div class="rsl"><small id="rdCh"></small><input type="range" id="rdSl" min="1" max="${doc.numPages}" value="1"></div><button class="btn sm" id="rdN">▶</button><button class="btn sm" id="rdZ" title="Zoom: Fit → 125% → 150% → 175% → 200%">🔍</button><button class="btn sm go" id="rdAhead" hidden title="Pages ahead of your progress don't earn XP">I've read up to here</button></div>`;
    if (!spread()) el.querySelector('.leaf.l').insertAdjacentHTML('beforeend', '<i class="ribbon"></i>');
    document.body.append(el);
    R = { id, doc, s: 1, busy: false, gained: 0, t0: Date.now(), act: Date.now(), el, toc: [] };
    light();
    try { R.wake = await navigator.wakeLock.request('screen'); } catch (e) {}
    el.querySelector('#rdX').onclick = close;
    el.querySelector('#rdHud').onclick = e => { e.stopPropagation(); el.classList.toggle('calm'); if (!el.classList.contains('calm')) poke(); };
    el.querySelector('.tl').onclick = () => { if (Date.now() - (R.panned || 0) < 350) return; step(-1); };
    el.querySelector('.tr').onclick = () => { if (Date.now() - (R.panned || 0) < 350) return; step(1); };
    el.querySelector('.tm').addEventListener('click', e => { if (Date.now() - (R.panned || 0) < 350) e.stopImmediatePropagation(); }, true);
    el.querySelector('#rdZ').onclick = () => { const i = ZOOMS.indexOf(ZM()); setZoom(ZOOMS[(i + 1) % ZOOMS.length]); };
    el.classList.toggle('zoomed', ZM() > 1);
    el.querySelector('.tm').onclick = () => { el.classList.toggle('calm'); if (!el.classList.contains('calm')) poke(); };
    el.querySelector('#rdP').onclick = () => turn(-1);
    el.querySelector('#rdN').onclick = () => turn(1);
    el.querySelector('#rdSl').oninput = e => { const p = +e.target.value, c = chapterAt(p); $('#rdCh').textContent = `Page ${p}${c ? ' · ' + clip(c.title, 40) : ''}`; };
    el.querySelector('#rdSl').onchange = e => show(+e.target.value, 0);
    el.querySelector('#rdAhead').onclick = () => { const b2 = X().books[R.id]; b2.furthest = Math.max(b2.furthest || 0, Math.max(...visiblePages())); b2.t = Date.now(); LW.save(); LW.toast('Progress moved here (no XP for skipped pages)'); hud(); };
    el.querySelector('#rdMark').onclick = () => { const b2 = X().books[R.id], p = Math.max(...visiblePages()), mk = (b2.marks ||= {}); if (visiblePages().some(x => mk[x])) visiblePages().forEach(x => delete mk[x]); else mk[p] = { t: Date.now() }; b2.t = Date.now(); LW.save(); sfx('tick'); hud(); };
    el.querySelector('#rdQuote').onclick = () => LW.drop ? LW.drop.compose({ kind: 'quote' }) : null;
    el.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => menu(x.dataset.rm));
    // drag the page with your finger (or mouse): it follows, then finishes or falls back
    const desk = el.querySelector('.desk'); let D = null;
    desk.addEventListener('pointerdown', e => { if (ZM() > 1 && e.button === 0) { try { desk.setPointerCapture(e.pointerId); } catch (er) {} R.pd = { x: e.clientX, y: e.clientY, moved: false }; return; } if (e.target.closest('.tm') || R.busy || e.button > 0) return; try { desk.setPointerCapture(e.pointerId); } catch (er) {} D = { x: e.clientX, y: e.clientY, t: performance.now(), T: null, dir: 0, w: el.querySelector('.bookv').clientWidth / (spread() ? 2 : 1) }; });
    desk.addEventListener('pointermove', async e => { if (R && R.pd) { const dx = e.clientX - R.pd.x, dy = e.clientY - R.pd.y; if (!R.pd.moved && Math.hypot(dx, dy) > 8) R.pd.moved = true; if (R.pd.moved) { pan(null, dx, dy); R.pd.x = e.clientX; R.pd.y = e.clientY; R.panned = Date.now(); } return; } if (!D || !R) return; const dx = e.clientX - D.x;
      if (!D.dir && Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(e.clientY - D.y)) { const dir = dx < 0 ? 1 : -1, ns = nextS(dir); if (ns < 1 || ns > R.doc.numPages || R.busy) { D = null; return; } D.dir = dir; R.busy = true; const me = D, T = await prepare(ns, dir); me.T = T; if (!T) { if (R) R.busy = false; return; } if (D !== me) { T.cancel(); if (R) R.busy = false; return; } pose(T, 0); }
      if (D && D.T) { pose(D.T, Math.abs(dx) / (D.w * 1.05)); D.last = dx; } }, { passive: true });
    const up = async e => { if (R && R.pd) { if (R.pd.moved) R.panned = Date.now(); R.pd = null; return; } if (!D) return; const d = D; D = null; if (!d.T) return; const dx = (e.clientX ?? d.x + (d.last || 0)) - d.x, v = Math.abs(dx) / (performance.now() - d.t), p = Math.abs(dx) / (d.w * 1.05); await settle(d.T, p > 0.33 || v > 0.6, 300); if (R) R.busy = false; poke(); };
    desk.addEventListener('pointerup', up); desk.addEventListener('pointercancel', up); desk.addEventListener('lostpointercapture', up);
    R.tick = setInterval(() => { if (!R || document.hidden || Date.now() - R.act > 120e3) return; addMinutesRead(R.id, 10); }, 10000);
    el.addEventListener('pointermove', e => { if (!R) return; R.act = Date.now(); if (e.pointerType === 'mouse' && !R.busy) { const now = performance.now(); if (now - (R.mv || 0) > 120) { R.mv = now; poke(); } } }, { passive: true });
    requestAnimationFrame(() => show(b.page || 1, 0)); loadToc(); poke();
    LW.reader = { get state() { return R ? { id: R.id, title: X().books[R.id].title, page: R.s } : null; }, get busy() { return R ? R.busy : null; } };
  }
  function turn(d) { if (!R || R.busy) return; R.act = Date.now(); const ns = nextS(d); if (ns < 1 || ns > R.doc.numPages) return; show(ns, d); }
  function close() { if (!R) return; clearTimeout(R.ct); clearTimeout(R.calm); clearInterval(R.tick); try { R.wake && R.wake.release(); } catch (e) {} try { R.doc.destroy(); } catch (e) {} R.el.remove(); const g = R.gained; R = null; LW.reader = { state: null }; LW.save(); if (g) LW.toast(`READ +${g} XP · ${g} new pages`); if (O.onOp('library')) PAGES().library.r($('#opBody')); }
  addEventListener('keydown', e => { if (!R || (e.target.matches && e.target.matches('input,textarea,select'))) return; R.act = Date.now(); if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); } if (e.key === 'ArrowDown' && ZM() > 1) { e.preventDefault(); pan(null, 0, -80); } if (e.key === 'ArrowUp' && ZM() > 1) { e.preventDefault(); pan(null, 0, 80); } if (e.key === '+' || e.key === '=') { const i = ZOOMS.indexOf(ZM()); if (i < ZOOMS.length - 1) setZoom(ZOOMS[i + 1]); } if (e.key === '-') { const i = ZOOMS.indexOf(ZM()); if (i > 0) setZoom(ZOOMS[i - 1]); } if (e.key === 'Escape') { if (R.el.querySelector('.rmenu:not([hidden])')) R.el.querySelector('.rmenu').hidden = true; else close(); } if (e.key === 'h' || e.key === 'H' || e.key === 'Enter') { e.preventDefault(); R.el.classList.toggle('calm'); if (!R.el.classList.contains('calm')) poke(); } }, true);
  addEventListener('resize', () => { if (R && !R.busy) { const el = R.el; const want = spread(); if (!!el.querySelector('.leaf.r') !== want) { const id = R.id; close(); open(id); } else show(R.s, 0); } });
  return { open, get on() { return !!R; } };
})();

// ======================================================================
// GYM LAB
// ======================================================================
const LIFTS = ['Bench press', 'Squat', 'Deadlift', 'Overhead press', 'Barbell row', 'Pull-up (+kg)'];
const e1rm = (w, r) => Math.round(w * (1 + r / 30) * 10) / 10;
const prs = () => O.live(X().prs).map(([id, p]) => Object.assign({ id }, p));
function bestOf(lift, before) { return prs().filter(p => p.lift === lift && (!before || p.t < before)).reduce((a, p) => Math.max(a, e1rm(p.w, p.reps)), 0); }
page('gymlab', 'Gym Lab', 'Your training, from Debrief answers and logged sessions. Log a set to track strength; a new estimated 1-rep max pays +20 GYM.', (body, arg) => {
  const ws = weekStart(), wk = O.sessOn(null, s => inWeek(ws)(s) && s.tr === 'gym' && s.m > 0);
  const splits = {}; wk.forEach(s => { const k = s.kind || 'Training'; splits[k] = (splits[k] || 0) + 1; });
  const lifts = [...new Set([...LIFTS, ...prs().map(p => p.lift)])];
  const sel = local.get('lw-gym-lift') || 'Bench press';
  const hist = prs().filter(p => p.lift === sel).sort((a, b) => a.d.localeCompare(b.d) || a.t - b.t);
  let chart = '<p class="mut">No sets logged for this lift yet.</p>';
  if (hist.length) {
    const ys = hist.map(p => e1rm(p.w, p.reps)), mx = Math.max(...ys) * 1.08, mn = Math.min(...ys) * .9, W = 640, H = 200;
    const pt = (v, i) => [30 + (hist.length === 1 ? W / 2 : i * (W - 50) / (hist.length - 1)), H - 24 - (v - mn) / Math.max(1, mx - mn) * (H - 44)];
    chart = `<svg viewBox="0 0 ${W} ${H}" style="width:100%"><polyline fill="none" stroke="var(--gym)" stroke-width="2.5" points="${ys.map((v, i) => pt(v, i).join(',')).join(' ')}"/>${ys.map((v, i) => { const [x, y] = pt(v, i); return `<circle cx="${x}" cy="${y}" r="4.5" fill="var(--gym)"><title>${hist[i].d}: ${hist[i].w} kg × ${hist[i].reps} ≈ ${v} kg 1RM</title></circle>`; }).join('')}<text x="30" y="${H - 6}" style="font:10px var(--mono);fill:#5c6870">${hist[0].d}</text><text x="${W - 20}" y="${H - 6}" text-anchor="end" style="font:10px var(--mono);fill:#5c6870">${hist[hist.length - 1].d}</text><text x="${W - 20}" y="16" text-anchor="end" style="font:12px var(--mono);fill:var(--gym)">best ≈ ${Math.max(...ys)} kg</text></svg>`;
  }
  const bests = lifts.map(l => [l, bestOf(l)]).filter(x => x[1]);
  body.innerHTML = `<div class="opgrid"><div class="box"><h3>THIS WEEK</h3><div class="big" style="color:var(--gym)">${wk.length}<small style="font-size:14px"> session${wk.length === 1 ? '' : 's'}</small></div><p class="mut">${wk.reduce((a, s) => a + s.m, 0)} min · ${Object.entries(splits).map(([k, v]) => `${esc(k)} ×${v}`).join(' · ') || 'no sessions yet'}</p><div class="row2" style="margin-top:6px">${O.daysBack(7).map(d => { const on = O.sessOn(d, s => s.tr === 'gym' && s.m > 0).length; return `<span class="gday${on ? ' on' : ''}" title="${d}">${wdName(d)[0]}</span>`; }).join('')}</div><button class="btn sm" style="margin-top:10px" onclick="LW.ops.open('debrief')">Log today's training in Debrief</button></div>
    <div class="box"><h3>LOG A SET</h3><select class="sel" id="gL" style="width:100%">${lifts.map(l => `<option${l === sel ? ' selected' : ''}>${esc(l)}</option>`).join('')}<option value="__new">+ Other lift…</option></select><input class="inp" id="gNew" placeholder="Lift name" hidden><div class="row2" style="margin-top:6px"><input class="inp" type="number" id="gW" placeholder="kg" step="0.5" style="flex:1;margin:0"><span class="mut">×</span><input class="inp" type="number" id="gR" placeholder="reps" style="flex:1;margin:0"></div><button class="btn go" id="gGo" style="margin-top:10px;width:100%">Log set</button><p class="mut" id="gEst" style="margin-top:6px"></p></div>
    <div class="box"><h3>PERSONAL RECORDS (est. 1RM)</h3>${bests.map(([l, v]) => `<div class="row2" style="justify-content:space-between;padding:5px 0;border-top:1px solid var(--line)"><span>${esc(l)}</span><b style="color:var(--gym)">${v} kg</b></div>`).join('') || '<p class="mut">Log a set to start your records.</p>'}</div>
    <div class="box" style="grid-column:1/-1"><div class="row2" style="justify-content:space-between"><h3 style="margin:0">PROGRESS · ${esc(sel)}</h3></div>${chart}
      <div class="slog" style="margin-top:8px">${hist.slice().reverse().slice(0, 12).map(p => `<div class="srow"><i></i><span class="sd">${esc(p.d.slice(5))}</span><span class="sw">${p.w} kg × ${p.reps} ≈ ${e1rm(p.w, p.reps)} kg</span><span class="sx">${p.xp ? '🏆 +' + p.xp : ''}</span><button class="btn sm" data-prdel="${p.id}">✕</button></div>`).join('')}</div></div></div>`;
  const L = $('#gL');
  L.onchange = () => { $('#gNew').hidden = L.value !== '__new'; if (L.value !== '__new') { local.set('lw-gym-lift', L.value); PAGES().gymlab.r(body); } };
  const est = () => { const w = +$('#gW').value, r = +$('#gR').value; $('#gEst').textContent = w && r ? `≈ ${e1rm(w, r)} kg estimated 1RM · current best ${bestOf(L.value === '__new' ? $('#gNew').value : L.value) || '—'}` : ''; };
  $('#gW').oninput = est; $('#gR').oninput = est;
  $('#gGo').onclick = () => {
    const lift = L.value === '__new' ? $('#gNew').value.trim() : L.value, w = +$('#gW').value, r = Math.round(+$('#gR').value);
    if (!lift || !(w > 0) || !(r > 0) || r > 30) return LW.toast('Enter weight and reps (1–30)', true);
    const prev = bestOf(lift), v = e1rm(w, r), isPR = v > prev, xp = isPR ? 20 : 0;
    X().prs[O.uid()] = { lift, w, reps: r, d: day(), xp, t: Date.now() }; O.visit('gymlab');
    local.set('lw-gym-lift', lift);
    if (xp) { O.addT('gym', 20, `NEW PR · ${lift} ≈ ${v} kg`); sfx('rankup'); } else { LW.save(); sfx('tick'); LW.toast('Set logged'); }
    PAGES().gymlab.r(body);
  };
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-prdel]'); if (!b) return;
  if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'undo?'; return; }
  const p = X().prs[b.dataset.prdel]; if (!p) return;
  if (p.xp) O.addT('gym', -p.xp, 'PR removed', p.d);
  X().prs[b.dataset.prdel] = { del: 1, t: Date.now() }; LW.save(); PAGES().gymlab.r($('#opBody'));
});

// ======================================================================
// INK LOG (.docx word counts)
// ======================================================================
const inks = () => O.live(X().ink).map(([id, p]) => Object.assign({ id }, p));
const countWords = t => (String(t).replace(/[—–]/g, ' ').match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu) || []).length;
function inkUpdate(id, total, how) {
  const p = X().ink[id]; if (!p) return;
  total = Math.round(total); O.visit('ink');
  if (p.base == null) { p.base = total; p.t = Date.now(); LW.save(); sfx('deploy'); return LW.toast(`Baseline set: ${total.toLocaleString()} words. New words count from now.`); }
  const delta = total - p.base;
  p.base = total; p.t = Date.now(); p.last = { d: day(), how };
  if (delta <= 0) { LW.save(); return LW.toast(delta < 0 ? `${-delta} words cut. Baseline updated (editing counts too, but no XP).` : 'No new words since last time'); }
  const today = O.sessOn(day(), s => s.src === 'ink').reduce((a, s) => a + (s.xp || 0), 0);
  const xp = Math.min(Math.round(delta / 25), Math.max(0, 160 - today));
  O.addSession('write', Math.round(delta / 20), xp, 'ink', { words: delta, project: id, note: clip(p.name, 30) }, `+${delta.toLocaleString()} words · ${clip(p.name, 24)}`);
  sfx('granted');
}
page('ink', 'Ink Log', 'Word counts for your own writing. Drop your latest .docx (or type the total from Word\'s status bar) and new words since last time become WRITE XP (1 XP / 25 words). The text itself is never stored.', body => {
  const ps = inks(), wordsOn = d => O.sessOn(d, s => s.tr === 'write').reduce((a, s) => a + (s.words || 0), 0);
  const goal = +(X().inkGoal || 500), today = wordsOn(day()), ds = O.daysBack(14), mx = Math.max(goal, ...ds.map(wordsOn));
  body.innerHTML = `<div class="opgrid"><div class="box"><h3>TODAY</h3><div class="big" style="color:var(--write)">${today.toLocaleString()}<small style="font-size:14px"> / ${goal} words</small></div><div class="bar3"><i style="width:${Math.min(100, today / goal * 100)}%;background:var(--write)"></i></div><div class="row2" style="margin-top:10px"><label class="mut">Daily goal</label><input class="inp" type="number" id="iG" value="${goal}" step="50" style="width:110px;margin:0"></div>
      <svg viewBox="0 0 560 120" style="width:100%;margin-top:10px">${ds.map((d, i) => { const v = wordsOn(d), h = v / mx * 90; return `<rect x="${6 + i * 39}" y="${100 - h}" width="28" height="${h}" rx="2" fill="var(--write)" opacity="${v >= goal ? 1 : .55}"><title>${d}: ${v} words</title></rect><text x="${20 + i * 39}" y="116" text-anchor="middle" style="font:9px var(--mono);fill:#5c6870">${d.slice(8)}</text>`; }).join('')}<line x1="0" x2="560" y1="${100 - goal / mx * 90}" y2="${100 - goal / mx * 90}" stroke="#c77dff" stroke-dasharray="4 4" opacity=".5"/></svg></div>
    <div class="box"><h3>NEW PROJECT</h3><input class="inp" id="iN" placeholder="e.g. Novel, short story, blog"><button class="btn go" id="iAdd" style="margin-top:8px;width:100%">＋ Add project</button><p class="mut" style="margin-top:10px">First drop sets the baseline (no XP). After that, every new word counts. Works with Word, Google Docs export, LibreOffice: anything saved as .docx. On your phone, pick the file from Downloads or OneDrive.</p></div>
    ${ps.map(p => `<div class="box inkp" data-ip="${p.id}"><div class="row2" style="justify-content:space-between"><h3 style="margin:0">${esc(p.name)}</h3><button class="btn sm" data-idel="${p.id}">✕</button></div><p class="mut">${p.base == null ? 'No baseline yet' : `${p.base.toLocaleString()} words total`}${p.last ? ` · updated ${esc(p.last.d)} via ${esc(p.last.how)}` : ''}</p>
      <label class="btn go sm" style="display:inline-flex">📄 Drop / pick .docx<input type="file" accept=".docx" hidden data-idoc="${p.id}"></label>
      <div class="row2" style="margin-top:8px"><input class="inp" type="number" placeholder="or type total words" data-inum="${p.id}" style="flex:1;margin:0"><button class="btn sm" data-iset="${p.id}">Update</button></div></div>`).join('')}</div>`;
  $('#iG').onchange = e => { X().inkGoal = Math.max(50, +e.target.value || 500); LW.save(); PAGES().ink.r(body); };
  $('#iAdd').onclick = () => { const n = $('#iN').value.trim(); if (!n) return; X().ink[O.uid()] = { name: n, base: null, t: Date.now() }; LW.save(); PAGES().ink.r(body); };
  $$('.inkp').forEach(b => { b.addEventListener('dragover', e => { e.preventDefault(); b.classList.add('over'); }); b.addEventListener('dragleave', () => b.classList.remove('over')); b.addEventListener('drop', e => { e.preventDefault(); b.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) inkDoc(b.dataset.ip, f); }); });
});
async function inkDoc(id, f) {
  if (!/\.docx$/i.test(f.name)) return LW.toast('Needs a .docx file (Word: File → Save as → .docx)', true);
  try { await loadScript('libs/doc/mammoth.browser.min.js'); const r = await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() }); inkUpdate(id, countWords(r.value), '.docx'); }
  catch (e) { return LW.toast('Couldn\'t read that .docx', true); }
  if (O.onOp('ink')) PAGES().ink.r($('#opBody'));
}
document.addEventListener('change', e => { const i = e.target.closest('[data-idoc]'); if (i && i.files[0]) inkDoc(i.dataset.idoc, i.files[0]); });
document.addEventListener('click', e => {
  const s = e.target.closest('[data-iset]'); if (s) { const v = +document.querySelector(`[data-inum="${s.dataset.iset}"]`).value; if (!(v >= 0)) return; inkUpdate(s.dataset.iset, v, 'typed count'); return PAGES().ink.r($('#opBody')); }
  const d = e.target.closest('[data-idel]'); if (d) { if (d.dataset.arm !== '1') { d.dataset.arm = '1'; d.textContent = 'remove?'; return; } X().ink[d.dataset.idel] = { del: 1, t: Date.now() }; LW.save(); PAGES().ink.r($('#opBody')); }
});

// ======================================================================
// WEEKLY WRAPPED + NOTIFICATIONS
// ======================================================================
function summary(ws) {
  const days = weekDays(ws), per = {}, mins = {};
  TR.forEach(t => { per[t] = days.reduce((a, d) => a + O.dayNet(d, t), 0); });
  const ss = O.sessOn(null, s => days.includes(s.d));
  ss.forEach(s => { mins[s.tr] = (mins[s.tr] || 0) + (s.m || 0); });
  const totals = days.map(d => TR.reduce((a, t) => a + O.dayNet(d, t), 0));
  const bi = totals.indexOf(Math.max(...totals));
  const top = TR.filter(t => !O.isPaused(t)).sort((a, b) => per[b] - per[a])[0];
  return {
    ws, days, per, mins, total: totals.reduce((a, b) => a + b, 0), totalMin: Object.values(mins).reduce((a, b) => a + b, 0),
    best: totals[bi] ? { d: days[bi], xp: totals[bi] } : null, top: per[top] ? top : null,
    gym: ss.filter(s => s.tr === 'gym' && s.m > 0).length, pages: ss.reduce((a, s) => a + (s.pages || 0), 0), words: ss.reduce((a, s) => a + (s.words || 0), 0),
    cards: days.reduce((a, d) => a + ((LW.S.days[d] || {}).cards || 0), 0), focus: ss.filter(s => s.src === 'focus' || s.src === 'lockin').reduce((a, s) => a + s.m, 0),
    debriefs: days.filter(d => ((X().deb[d] || {})._done || {}).v).length, ops: days.filter(d => X().opsPaid[d]).length,
    bounties: Object.keys(X().badges).filter(k => k.startsWith(ws + ':')).length,
    sleep: (() => { const v = days.map(d => ((X().deb[d] || {}).sleep || {}).v).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : null; })()
  };
}
const hm = m => m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
const notifOn = () => !!(X().notif && X().notif.on);
page('wrapped', 'Weekly Wrapped', 'Your week, leaked. Tap the redacted bars to reveal the numbers.', (body, arg) => {
  const lastWs = weekStart(-1), thisWs = weekStart();
  const ws = arg === 'now' ? thisWs : lastWs, w = summary(ws);
  X().wrapSeen[lastWs] = 1; LW.save(true);
  const red = (v, cls) => `<span class="redact${cls ? ' ' + cls : ''}" tabindex="0">${v}</span>`;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  body.innerHTML = `<div class="chips"><button class="chip${ws === lastWs ? ' on' : ''}" data-wk="last">Last week</button><button class="chip${ws === thisWs ? ' on' : ''}" data-wk="now">This week so far</button></div>
  <div class="leak"><div class="lk-h"><span>DOSSIER // OPERATOR HADES</span><span>WEEK OF ${ws}</span></div><div class="stamp">LEAKED</div>
    <p class="lk-l">Subject logged ${red(hm(w.totalMin))} of tracked activity and earned ${red(w.total + ' XP')} across all tracks.</p>
    <p class="lk-l">Strongest signal: ${w.top ? red(TRACKS[w.top].name, 't-' + w.top) : red('none detected')}. Best day: ${w.best ? red(wdName(w.best.d) + ' · ' + w.best.xp + ' XP') : red('—')}.</p>
    <div class="lk-g">${O.TRV().map(t => `<div class="lk-t${O.isPaused(t) ? ' off' : ''}"><b style="color:${TRACKS[t].c}">${TRACKS[t].name}</b>${red('+' + w.per[t] + ' XP')}<small>${hm(w.mins[t] || 0)}</small></div>`).join('')}</div>
    <p class="lk-l">Field data: ${red(w.cards + ' cards burned')}, ${red(w.gym + ' training sessions')}, ${red(w.pages + ' pages read')}, ${red(w.words.toLocaleString() + ' words written')}, ${red(hm(w.focus) + ' in deep focus')}.</p>
    <p class="lk-l">Discipline: ${red(w.debriefs + '/7 debriefs')}, ${red(w.ops + ' Daily Ops cleared')}, ${red(w.bounties + ' bounties claimed')}${w.sleep ? `, average sleep ${red(w.sleep + ' h')}` : ''}.</p>
    <p class="lk-f">// end of file. this document will not self-destruct.</p></div>
  <div class="box" style="margin-top:16px;max-width:760px"><h3>PHONE NOTIFICATIONS</h3>
    <p class="mut">Sunday evening your phone gets the Wrapped as a notification, even if you didn't open the app. Optional: an evening nudge if the Debrief is still empty. Android decides the exact moment (usually within a few hours), and it only works for the installed app.</p>
    <div class="row2" style="margin-top:10px"><button class="btn ${notifOn() && perm === 'granted' ? '' : 'go'}" id="nOn">${notifOn() && perm === 'granted' ? '✓ Notifications on (this device)' : '🔔 Turn on notifications'}</button><button class="btn" id="nTest">Send a test</button>${notifOn() ? '<button class="btn" id="nOff">Turn off</button>' : ''}</div>
    <label class="row2 mut" style="margin-top:10px"><input type="checkbox" id="nDeb" ${(X().notif || {}).debrief !== false ? 'checked' : ''}> Evening Debrief reminder (after 20:00, only if empty)</label>
    <p class="mut" id="nStat" style="margin-top:8px">Permission: ${perm}${'serviceWorker' in navigator ? '' : ' · no service worker'}</p></div>`;
  body.querySelector('.chips').onclick = e => { const c = e.target.closest('[data-wk]'); if (c) { O.CUR.arg = c.dataset.wk; PAGES().wrapped.r(body, c.dataset.wk); } };
  body.querySelector('.leak').onclick = e => { const r = e.target.closest('.redact'); if (r) { r.classList.add('open'); sfx('tick'); } };
  $('#nOn').onclick = enableNotif;
  $('#nTest').onclick = async () => { const ok = await notify('LONEWOLF // WEEKLY WRAPPED', wrapText(summary(lastWs)), 'wrapped'); if (!ok) LW.toast('Allow notifications first', true); };
  const off = $('#nOff'); if (off) off.onclick = () => { X().notif = Object.assign({}, X().notif, { on: false, t: Date.now() }); LW.save(); PAGES().wrapped.r(body, arg); };
  $('#nDeb').onchange = e => { X().notif = Object.assign({}, X().notif, { debrief: e.target.checked, t: Date.now() }); LW.save(); };
});
function wrapText(w) {
  const tops = TR.filter(t => w.per[t]).sort((a, b) => w.per[b] - w.per[a]).slice(0, 3).map(t => `${TRACKS[t].name} +${w.per[t]}`).join(' · ');
  return `${tops || 'Quiet week, Sir.'}\n${hm(w.totalMin)} logged${w.best ? ` · best day ${wdName(w.best.d)}` : ''} · tap for the full dossier`;
}
async function notify(title, body, tag) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return false;
  try { const reg = await navigator.serviceWorker.ready; await reg.showNotification(title, { body, tag, icon: 'icons/icon-192.png', badge: 'icons/favicon-32.png', data: { hash: '#' + tag } }); return true; }
  catch (e) { try { new Notification(title, { body }); return true; } catch (er) { return false; } }
}
async function enableNotif() {
  if (!('Notification' in window)) return LW.toast('This browser has no notifications', true);
  const p = await Notification.requestPermission();
  if (p !== 'granted') return LW.toast('Permission blocked. Allow it in the browser/site settings.', true);
  X().notif = Object.assign({ debrief: true }, X().notif, { on: true, t: Date.now() }); LW.save();
  await registerSync(true);
  sfx('granted'); if (O.onOp('wrapped')) PAGES().wrapped.r($('#opBody'), O.CUR.arg);
}
async function registerSync(verbose) {
  try {
    const reg = await navigator.serviceWorker.ready;
    if (!('periodicSync' in reg)) { if (verbose) LW.toast('Background check not supported here: Wrapped will show when you open the app', true); return; }
    const st = await navigator.permissions.query({ name: 'periodic-background-sync' }).catch(() => ({ state: 'granted' }));
    if (st.state !== 'granted') { if (verbose) LW.toast('Install the app (and use it a bit) so Android allows background checks', true); return; }
    await reg.periodicSync.register('lw-tick', { minInterval: 4 * 3600e3 });
    if (verbose) LW.toast('Background notifications armed');
  } catch (e) { if (verbose) LW.toast('Background check unavailable: ' + (e.message || e), true); }
}
// in-app fallback: when the app opens on Sunday evening / Monday and the Wrapped hasn't been seen
function wrapDue() { const d = new Date(), wd = d.getDay(); return (wd === 0 && d.getHours() >= 18) ? weekStart() : wd === 1 ? weekStart(-1) : null; }

// ======================================================================
// INSIGHTS
// ======================================================================
const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
page('insights', 'Insights', 'Patterns from your own data. The more Debriefs you file, the sharper this gets.', body => {
  const ds = O.daysBack(60), deb = d => X().deb[d] || {}, xpDay = d => O.TRV().reduce((a, t) => a + O.dayNet(d, t), 0), out = [], og = ogW();
  const add = (ic, h, p, n) => out.push(`<div class="ins"><span class="ii">${ic}</span><div><b>${h}</b><p class="mut">${p}</p>${n ? `<small class="mut">${n}</small>` : ''}</div></div>`);
  const lock = (ic, h, need) => out.push(`<div class="ins lockd"><span class="ii">${ic}</span><div><b>${h}</b><p class="mut">${need}</p></div></div>`);
  // sleep vs output (personal: OFF-GRID only)
  if (og) {
  const sl = ds.filter(d => (deb(d).sleep || {}).v != null);
  const hi = sl.filter(d => deb(d).sleep.v >= 7).map(xpDay), lo = sl.filter(d => deb(d).sleep.v < 7).map(xpDay);
  if (hi.length >= 3 && lo.length >= 3) { const a = avg(hi), b = avg(lo), pct = b ? Math.round((a - b) / b * 100) : 100; add('😴', pct >= 0 ? `You produce ${pct}% more XP after 7h+ sleep` : `Sleep doesn't seem to drive your output (${pct}%)`, `${Math.round(a)} XP/day after 7h+, vs ${Math.round(b)} XP/day on short nights.`, `based on ${sl.length} nights`); }
  else lock('😴', 'Sleep vs output', `Need ${Math.max(0, 3 - hi.length)} more nights of 7h+ and ${Math.max(0, 3 - lo.length)} more under 7h (Debrief sleep question).`);
  // energy on gym days
  const en = ds.filter(d => (deb(d).energy || {}).v != null);
  const g1 = en.filter(d => O.sessOn(d, s => s.tr === 'gym' && s.m > 0).length).map(d => deb(d).energy.v), g0 = en.filter(d => !O.sessOn(d, s => s.tr === 'gym' && s.m > 0).length).map(d => deb(d).energy.v);
  if (g1.length >= 3 && g0.length >= 3) { const a = avg(g1), b = avg(g0); add('⚡', a >= b ? `Training days: energy ${a.toFixed(1)}/5 vs ${b.toFixed(1)} on rest days` : `You feel more drained on training days (${a.toFixed(1)} vs ${b.toFixed(1)})`, a >= b ? 'Moving the body is charging the battery.' : 'Check sleep and food around training days.', `${en.length} days of energy data`); }
  else lock('⚡', 'Energy vs training', 'Answer the energy question on at least 3 training days and 3 rest days.');
  }
  // best weekday
  const act = ds.filter(d => xpDay(d) > 0);
  if (act.length >= 10) { const by = {}; act.forEach(d => { const w = wdName(d); (by[w] ||= []).push(xpDay(d)); }); const best = Object.entries(by).sort((a, b) => avg(b[1]) - avg(a[1]))[0]; add('📅', `${best[0]} is your power day`, `Average ${Math.round(avg(best[1]))} XP on ${best[0]}s. Put your hardest revision there.`, `${act.length} active days`); }
  else lock('📅', 'Your power day', `Need ${10 - act.length} more active days.`);
  // peak hour
  const ts = O.sessOn(null, s => ['focus', 'lockin', 'book'].includes(s.src) && s.t > 10);
  if (ts.length >= 5) { const h = Array(24).fill(0); ts.forEach(s => { h[new Date(s.t).getHours()] += s.m || 1; }); let bi = 0; for (let i = 0; i < 24; i++) if (h[i] + h[(i + 1) % 24] > h[bi] + h[(bi + 1) % 24]) bi = i; add('🕶️', `Deep-focus window: ${String(bi).padStart(2, '0')}:00–${String((bi + 2) % 24).padStart(2, '0')}:00`, 'Most of your focus and reading time lands here. Guard it.', `${ts.length} sessions`); }
  else lock('🕶️', 'Your deep-focus window', `Finish ${5 - ts.length} more Infiltration / Lock-in / reading sessions.`);
  // reading pace + ETA
  const pg14 = O.daysBack(14).reduce((a, d) => a + O.sessOn(d, s => s.tr === 'read').reduce((x, s) => x + (s.pages || 0), 0), 0), pace = pg14 / 14;
  const open = books().filter(b => b.total && !b.done && (b.furthest || 0) > 0);
  if (pace > 0 && open.length) open.slice(0, 3).forEach(b => { const left = b.total - (b.furthest || 0), dd = Math.ceil(left / pace); const eta = new Date(); eta.setDate(eta.getDate() + dd); add('📚', `“${esc(clip(b.title, 40))}” done around ${eta.toLocaleDateString([], { day: 'numeric', month: 'short' })}`, `${left} pages left at your pace of ${pace.toFixed(1)} pages/day.`, 'last 14 days'); });
  else lock('📚', 'Book finish dates', 'Read a few days in the Library (or log pages in Debrief) to get finish dates.');
  // consistency
  const cons = TR.filter(t => !O.isPaused(t)).map(t => [t, O.daysBack(30).filter(d => O.dayNet(d, t) > 0).length]).sort((a, b) => b[1] - a[1]);
  if (cons.some(c => c[1] > 0)) add('🔁', `Most consistent: ${TRACKS[cons[0][0]].name} (${cons[0][1]}/30 days)`, `Least: ${TRACKS[cons[cons.length - 1][0]].name} (${cons[cons.length - 1][1]}/30). Consistency beats intensity.`, 'last 30 days');
  body.innerHTML = `<div class="opgrid">${out.join('')}</div>`;
});

// ======================================================================
// SEASON WAKE-UP
// ======================================================================
function speak(text, force) {
  if (!('speechSynthesis' in window)) return;
  if (!force && local.get('lw-voice') === 'off') return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text), vs = speechSynthesis.getVoices();
    u.voice = vs.find(v => /en-GB/i.test(v.lang) && /male|daniel|george|ryan|arthur/i.test(v.name)) || vs.find(v => /en-GB/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
    u.rate = 1.03; u.pitch = .88; u.onstart = () => LW.anthem && LW.anthem.duck(true); u.onend = u.onerror = () => LW.anthem && LW.anthem.duck(false); speechSynthesis.speak(u);
  } catch (e) {}
}
O.onWake = async t => {
  const name = TRACKS[t].name;
  let detail = '';
  if (t === 'uni') { let cards = 0; for (const m of LW.modules()) { try { cards += (await LW.getModule(m.id)).cards.length; } catch (e) {} } detail = `${LW.modules().length} modules · ${cards} cards back online`; }
  const el = document.createElement('div'); el.className = 'wake';
  el.innerHTML = `<div class="wk"><svg viewBox="0 0 200 200"><use href="#wolf"/></svg><div class="glitch" data-t="WAKE UP">WAKE UP</div><div class="wlog"></div></div>`;
  document.body.append(el);
  const lines = ['> wake signal received', `> rebooting ${name} subsystems`, detail ? '> ' + detail : `> ${name} signal restored`, t === 'uni' ? '> welcome back, Sir. semester protocols online.' : `> ${name.toLowerCase()} systems back online, Sir.`];
  sfx('uplink');
  let i = 0; const log = el.querySelector('.wlog');
  const nx = () => { if (i >= lines.length) { sfx('breach'); setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 1400); return; } const r = document.createElement('div'); r.textContent = lines[i++]; log.append(r); sfx('type'); setTimeout(nx, 520); };
  setTimeout(nx, 400);
  speak(t === 'uni' ? 'Welcome back, Sir. University systems are back online. Shall we begin?' : `${TRACKS[t].long} systems back online, Sir.`);
  el.onclick = () => el.remove();
};

// ======================================================================
// LOCK-IN (HUD mode)
// ======================================================================
const Lock = (() => {
  let L = null;
  const pos = () => { try { return JSON.parse(local.get('lw-lk-pos') || '{}'); } catch (e) { return {}; } };
  function setup() {
    if (L) return LW.toast('Lock-in already running');
    let pref = {}; try { pref = JSON.parse(local.get('lw-lk-pref') || '{}'); } catch (e) {}
    const m = document.createElement('div'); m.className = 'lkmodal';
    m.innerHTML = `<div class="lkbox"><div class="glitch" data-t="LOCK-IN">LOCK-IN</div><p class="mut">Study only. Everything else hides: one slim bar with the clock and your next target, picked from your nearest exam. Notes, flashcards and the workbench stay; the rest waits.</p>
      <label class="mut">Duration</label><div class="chips" id="lkD">${[[25, '25 min'], [50, '50 min'], [90, '90 min'], [0, '∞ open']].map(([v, l]) => `<button class="chip${(pref.min ?? 50) === v ? ' on' : ''}" data-v="${v}">${l}</button>`).join('')}</div>
      <label class="mut">Track</label>${O.trSel('lkT', pref.tr || (O.isPaused('uni') ? 'read' : 'uni'))}
      <div class="row2" style="margin-top:10px"><label class="row2"><input type="checkbox" id="lkV" ${local.get('lw-voice') === 'off' ? '' : 'checked'}> Voice comms</label><label class="row2"><input type="checkbox" id="lkA" ${pref.amb ? 'checked' : ''}> Ambience</label><label class="row2"><input type="checkbox" id="lkS" ${pref.strict ? 'checked' : ''}> Strict (leaving the app ends it)</label></div>
      <div class="row2" style="margin-top:14px"><button class="btn go" id="lkGo" style="flex:1">⚡ ENGAGE</button><button class="btn" id="lkNo">Cancel</button></div></div>`;
    document.body.append(m);
    let min = pref.min ?? 50;
    m.querySelector('#lkD').onclick = e => { const b = e.target.closest('[data-v]'); if (!b) return; min = +b.dataset.v; m.querySelectorAll('#lkD .chip').forEach(c => c.classList.toggle('on', c === b)); };
    m.querySelector('#lkNo').onclick = () => m.remove();
    m.querySelector('#lkGo').onclick = () => {
      const o = { min, tr: m.querySelector('#lkT').value, amb: m.querySelector('#lkA').checked, strict: m.querySelector('#lkS').checked };
      local.set('lw-voice', m.querySelector('#lkV').checked ? 'on' : 'off'); local.set('lw-lk-pref', JSON.stringify(o));
      m.remove(); start(o);
    };
  }
  const xpNow = () => TR.reduce((a, t) => a + O.todayXP(t), 0);
  const dayRec = () => LW.S.days[day()] || {};
  function start(o) {
    if (o.linked) { L = Object.assign({}, o, { t0: o.t0, end: o.end, xp0: xpNow(), c0: dayRec().cards || 0, d0: dayRec().drills || 0, m0: dayRec().missions || 0, lastXP: xpNow(), said: { first: 1 }, hiddenAt: 0, ni: 0 }); document.body.classList.add('locked-in'); build(); feed(); L.tick = setInterval(tick, 1000); L.feedT = setInterval(feed, 30000); btn(); sfx('uplink'); return; }
    const intro = document.createElement('div'); intro.className = 'lkintro';
    intro.innerHTML = `<div class="lkring"></div><div class="glitch" data-t="LOCK-IN PROTOCOL">LOCK-IN PROTOCOL</div><p>non-essential systems muted · ${o.min ? o.min + ' minutes' : 'open session'} · ${TRACKS[o.tr].name}</p>`;
    document.body.append(intro); sfx('uplink');
    const hello = () => speak(`Lock-in engaged. ${o.min ? o.min + ' minutes on the clock.' : 'Open session.'} Let's begin, Sir.`);
    if (o.anthem) setTimeout(() => { if (L) hello(); }, (o.anthemDelay || 12) * 1000); else hello();
    setTimeout(() => { intro.classList.add('out'); setTimeout(() => intro.remove(), 500); }, 2100);
    O.visit('lockin');
    L = Object.assign({}, o, { t0: Date.now(), end: o.min ? Date.now() + o.min * 60e3 : 0, xp0: xpNow(), c0: dayRec().cards || 0, d0: dayRec().drills || 0, m0: dayRec().missions || 0, lastXP: xpNow(), said: {}, hiddenAt: 0 });
    if (o.amb) O.Amb.start();
    try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { if (L) L.wake = w; }).catch(() => {}); } catch (e) {}
    document.body.classList.add('locked-in');
    build(); feed(); comms('Systems green. Mission feed is live, Sir.');
    LW.hub && LW.hub.lockin('start', { t0: L.t0, end: L.end, min: L.min, tr: L.tr });
    L.tick = setInterval(tick, 1000); L.feedT = setInterval(feed, 30000);
    btn();
  }
  function panel(id, title, html) {
    const p = pos()[id] || {};
    return `<section class="lkp" id="lk-${id}" style="${p.x != null ? `left:${p.x}px;top:${p.y}px;right:auto;bottom:auto` : ''}"><header data-drag="${id}"><span>${title}</span><button class="lkmin" data-min="${id}" aria-label="Minimise">–</button></header><div class="lkb">${html}</div></section>`;
  }
  function build() {
    const v = ($('.view.on') || {}).id || ''; if (['v-home', 'v-net', 'v-log', 'v-forge', 'v-rig', ''].includes(v)) LW.go('intel');   // land on study, not the dashboard
    const h = document.createElement('div'); h.id = 'lkHud';
    h.innerHTML = `<div class="lkbar" style="--tc:${TRACKS[L.tr].c}">
      <div class="lkclock"><b id="lkTime">00:00</b><i class="lkprog"><i id="lkBar"></i></i><small id="lkGain">+0 XP</small></div>
      <div class="lknext"><small>${L.linked ? '⛓ ' + esc(L.linked) + ' · ' : ''}NEXT</small><b id="lkNextT">scanning…</b><small id="lkNextS"></small></div>
      <button class="btn go sm" id="lkGoNext">Engage ▸</button><button class="btn sm" id="lkSkip" title="Another target" aria-label="Another target">↻</button>
      <button class="btn red sm" id="lkEnd">${L.linked ? 'Leave' : 'End'}</button></div>`;
    document.body.append(h);
    h.querySelector('#lkGoNext').onclick = () => { const x = L && L.items[L.ni % L.items.length]; if (x) { sfx('granted'); x.go(); } };
    h.querySelector('#lkSkip').onclick = () => { if (!L) return; L.ni++; sfx('tick'); showNext(); };
    h.querySelector('#lkEnd').onclick = () => { const b = h.querySelector('#lkEnd'); if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Sure?'; setTimeout(() => { if (b.isConnected) { b.dataset.arm = ''; b.textContent = L && L.linked ? 'Leave' : 'End'; } }, 2500); return; } stop('manual'); };
    return;
    // drag + minimise
    let drag = null;
    h.addEventListener('pointerdown', e => {
      const mn = e.target.closest('[data-min]'); if (mn) { const s = h.querySelector('#lk-' + mn.dataset.min); const opening = s.classList.contains('mini'); if (opening && innerWidth < 700 && mn.dataset.min !== 'timer') h.querySelectorAll('.lkp:not(#lk-timer)').forEach(x => x.classList.add('mini')); s.classList.toggle('mini', !opening); return; }
      const hd = e.target.closest('[data-drag]'); if (hd && innerWidth < 700) { const b = hd.querySelector('[data-min]'); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return; } if (!hd) return;
      const s = hd.parentElement, r = s.getBoundingClientRect(); drag = { s, dx: e.clientX - r.left, dy: e.clientY - r.top, id: hd.dataset.drag }; hd.setPointerCapture(e.pointerId);
    });
    h.addEventListener('pointermove', e => { if (!drag) return; const x = Math.max(0, Math.min(innerWidth - 120, e.clientX - drag.dx)), y = Math.max(56, Math.min(innerHeight - 40, e.clientY - drag.dy)); Object.assign(drag.s.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }); });
    h.addEventListener('pointerup', () => { if (!drag) return; const p = pos(); p[drag.id] = { x: parseInt(drag.s.style.left), y: parseInt(drag.s.style.top) }; local.set('lw-lk-pos', JSON.stringify(p)); drag = null; });
    if (innerWidth < 700) ['feed', 'sys', 'comms'].forEach(id => h.querySelector('#lk-' + id).classList.add('mini'));
  }
  function showNext() {
    const t = $('#lkNextT'), s = $('#lkNextS'), go = $('#lkGoNext'); if (!t || !L) return;
    const x = L.items.length ? L.items[L.ni % L.items.length] : null;
    t.textContent = x ? x.t : 'All clear. Nothing left in the queue, Sir.'; s.textContent = x ? x.s : '';
    go.hidden = !x; $('#lkSkip').hidden = L.items.length < 2;
  }
  function tick() {
    if (!L) return;
    const el = (Date.now() - L.t0) / 1000;
    const t = $('#lkTime');
    if (t) {
      t.textContent = L.end ? O.fmt((L.end - Date.now()) / 1000) : O.fmt(el);
      $('#lkBar').style.width = L.end ? Math.min(100, el / (L.min * 60) * 100) + '%' : '100%';
      const g = xpNow() - L.xp0; $('#lkGain').textContent = `+${g} XP this session`;
    }
    const x = xpNow();
    if (x > L.lastXP) { pop(`+${x - L.lastXP} XP`, 'TARGET HIT'); L.lastXP = x; feed(); }
    const mins = Math.floor(el / 60);
    if (L.end) {
      const left = (L.end - Date.now()) / 60e3;
      if (left <= L.min / 2 && !L.said.half) { L.said.half = 1; comms('Halfway, Sir. Signal is climbing. Keep the pressure on.', true); }
      if (left <= 5 && L.min > 10 && !L.said.five) { L.said.five = 1; comms('Five minutes left. Finish strong.', true); }
      if (Date.now() >= L.end) return stop('done');
    }
    if (mins && mins % 20 === 0 && !L.said['h' + mins]) { L.said['h' + mins] = 1; comms(['Twenty minutes deep. Hydration recommended, Sir.', 'Posture check. Shoulders down, eyes off the screen for ten seconds.', 'Still locked in. Excellent discipline, Sir.'][(mins / 20 - 1) % 3], true); }
    sys();
  }
  function sys() {
    const s = $('#lkSys'); if (!s) return;
    const r = dayRec();
    s.innerHTML = TR.filter(t => !O.isPaused(t)).map(t => `<div class="row2" style="justify-content:space-between"><span>${O.trDot(t)}${TRACKS[t].name}</span><b style="color:${TRACKS[t].c}">+${O.todayXP(t)}</b></div>`).join('') +
      `<div class="mut" style="margin-top:6px">this session: ${(r.cards || 0) - L.c0} cards · ${(r.drills || 0) - L.d0} drills · ${(r.missions || 0) - L.m0} missions</div>`;
  }
  async function buildItems() {
    // Learning only. Order: upcoming exams (soonest first) → modules with no date yet (current first). Exams already over are skipped.
    const items = [], tr = (L && L.tr) || 'uni';
    const g = LW.modsByExam ? LW.modsByExam(LW.modules()) : { up: [], none: LW.modules().map(m => ({ m, d: null })), done: [] };
    let mods = g.up.concat(g.none);
    if (!mods.length && LW.MOD) mods = [{ m: LW.modules().find(x => x.id === LW.MOD.id) || LW.MOD, d: null }];
    const paperMods = new Set(Object.values(X().papers || {}).filter(p => !p.del).map(p => p.mod));
    if (tr !== 'read' && !O.isPaused('uni')) for (const { m, d } of mods.slice(0, 3)) {
      let mod; try { mod = await LW.getModule(m.id); } catch (e) { continue; }
      const st = LW.S.mods[m.id] || { nodes: {}, cards: {}, drills: {}, chal: {} };
      const tag = d == null ? '' : d === 0 ? ' · EXAM TODAY' : ` · exam in ${d}d`;
      const due = mod.cards.filter(c => !(st.cards || {})[c.id] || st.cards[c.id].d <= Date.now()).length;
      const unread = mod.nodes.find(n => !((st.nodes || {})[n.id] || {}).read);
      const drill = mod.drills.find(x => ((st.drills || {})[x.id] || 0) < 90);
      const ch = mod.challenges.find(c => !(st.chal || {})[c.id]);
      const mi = [];
      if (d != null && d <= 7 && paperMods.has(m.id)) mi.push({ t: 'Past paper practice', s: m.code + tag, view: 'op', mod: m.id, go: async () => { await LW.loadModule(m.id); openOp('papers'); } });
      if (due) mi.push({ t: `Burn ${Math.min(due, 20)} due cards`, s: m.code + tag, view: 'burner', mod: m.id, go: () => LW.burn(m.id) });
      if (unread) mi.push({ t: `Read ${unread.code}: ${clip(unread.name, 34)}`, s: m.code + tag, view: 'intel', mod: m.id, go: async () => { await LW.loadModule(m.id); LW.openNode(unread.id); } });
      if (drill) mi.push({ t: `Drill blind: ${clip(drill.title, 34)}`, s: m.code + tag, view: 'blackbook', mod: m.id, go: async () => { await LW.loadModule(m.id); LW.go('blackbook'); } });
      if (ch) mi.push({ t: `Terminal mission: ${clip(ch.title, 30)}`, s: m.code + tag, view: 'terminal', mod: m.id, go: async () => { await LW.loadModule(m.id); LW.go('terminal'); } });
      items.push(...mi);
    }
    if (tr === 'read' || O.isPaused('uni') || !items.length) { const b = books().filter(b => !b.done && b.kind === 'pdf').sort((a, c) => (c.t || 0) - (a.t || 0))[0]; if (b) items.push({ t: `Continue “${clip(b.title, 28)}”`, s: 'Library', view: 'op', mod: '', go: () => Reader.open(b.id) }); }
    // other devices in the Hub: push targets they're already on to the back, so each screen gets its own job
    const busy = Object.values((LW.hub && LW.hub.peers) || {}).map(p => p.loc && p.loc.nav ? p.loc.nav.view + '|' + (p.loc.nav.mod || '') : '');
    const free = items.filter(x => !busy.includes(x.view + '|' + x.mod)), taken = items.filter(x => busy.includes(x.view + '|' + x.mod));
    return free.concat(taken).slice(0, 8);
  }
  async function feed() {
    if (!L) return;
    const items = await buildItems();
    if (!L) return;
    L.items = items; L.ni = L.ni || 0; showNext();
    if (!L.said.first && L.items[0]) { L.said.first = 1; const ft = L.items[0].t; setTimeout(() => { if (L) comms(`First target: ${ft.toLowerCase()}. I'd start there, Sir.`, true); }, 2600); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-lk]'); if (b && L && L.items[+b.dataset.lk]) { sfx('granted'); L.items[+b.dataset.lk].go(); } });
  function comms(text, voice) {
    if (voice) speak(text);
    if (L && !L.linked) LW.hub && LW.hub.lockin('comms', { text });
    const c = $('#lkComms'); if (!c) return;
    const row = document.createElement('div'); row.className = 'cm'; c.prepend(row);
    const ts = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    let i = 0; const tt = setInterval(() => { i += 2; row.innerHTML = `<small>${ts}</small> ${esc(text.slice(0, i))}`; if (i >= text.length) clearInterval(tt); }, 18);
    while (c.children.length > 8) c.lastChild.remove();
  }
  function pop(big, small) {
    const p = document.createElement('div'); p.className = 'lkpop';
    p.innerHTML = `<small>${esc(small)}</small><b>${esc(big)}</b>`;
    document.body.append(p); sfx('granted');
    setTimeout(() => { p.classList.add('out'); setTimeout(() => p.remove(), 400); }, 2200);
  }
  document.addEventListener('visibilitychange', () => {
    if (!L) return;
    if (document.hidden) L.hiddenAt = Date.now();
    else if (L.hiddenAt) { const away = Date.now() - L.hiddenAt; L.hiddenAt = 0; if (L.strict && away > 10000) { sfx('denied'); stop('broken'); } }
  });
  function stop(why) {
    if (!L) return;
    clearInterval(L.tick); clearInterval(L.feedT); O.Amb.stop(); LW.anthem && LW.anthem.stop(); try { L.wake && L.wake.release(); } catch (e) {}
    const mins = Math.round((Math.min(Date.now(), L.end || Date.now()) - L.t0) / 60e3), r = dayRec(), tr = L.tr;
    let logged = 0;
    const linked = L.linked;
    if (!linked && why !== 'broken' && mins >= 5) { logged = mins; O.addSession(tr, mins, mins, 'lockin', null, null); }
    const gain = xpNow() - L.xp0, cards = (r.cards || 0) - L.c0;
    document.body.classList.remove('locked-in'); const h = $('#lkHud'); if (h) h.remove();
    if (!linked) LW.hub && LW.hub.lockin('end', { mins, why });
    L = null; btn();
    const m = document.createElement('div'); m.className = 'lkmodal';
    m.innerHTML = `<div class="lkbox"><div class="glitch" data-t="${why === 'broken' ? 'STEALTH BROKEN' : 'LOCK-IN COMPLETE'}" style="${why === 'broken' ? 'color:var(--red)' : ''}">${why === 'broken' ? 'STEALTH BROKEN' : 'LOCK-IN COMPLETE'}</div>
      <div class="lksum"><div><b>${mins}m</b><small>duration</small></div><div><b>+${gain}</b><small>XP earned</small></div><div><b>${cards}</b><small>cards</small></div></div>
      <p class="mut">${why === 'broken' ? 'You left the app in strict mode. Time not logged.' : linked ? `Linked to ${esc(linked)}: the time is logged there, your XP here.` : logged ? `${logged} min logged to ${TRACKS[tr].name} (undo it in Tracks → Session log).` : 'Under 5 minutes: nothing logged.'}</p><button class="btn go" style="width:100%">Close</button></div>`;
    document.body.append(m); m.querySelector('button').onclick = () => m.remove();
    sfx(why === 'broken' ? 'denied' : 'breach');
    speak(why === 'broken' ? 'Lock-in broken. We go again when you are ready, Sir.' : `Lock-in complete. ${mins} minutes, ${gain} XP. Excellent work, Sir.`);
    O.refreshAll();
  }
  function btn() {
    let b = $('#lkBtn');
    if (!b) { const hb = $('#handBtn'); if (!hb) return; hb.insertAdjacentHTML('beforebegin', '<button class="hbtn" id="lkBtn" aria-label="Lock-in mode"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg><span>Lock-in</span></button>'); b = $('#lkBtn'); b.onclick = () => L ? stop('manual') : setup(); }
    b.classList.toggle('live', !!L); b.querySelector('span').textContent = L ? 'End lock-in' : 'Lock-in';
  }
  setTimeout(btn, 0);
  return { setup, start, stop: (why) => stop(why || 'manual'), get active() { return !!L; }, get state() { return L ? { t0: L.t0, end: L.end, min: L.min, tr: L.tr, linked: !!L.linked } : null; }, items: buildItems, follow: (lk, name) => { if (!L) start({ linked: name || 'host', t0: lk.t0, end: lk.end, min: lk.min, tr: lk.tr || 'uni', amb: false, strict: false }); } };
})();
LW.lockin = Lock;
LW.life = { debriefCard, resumeBook() { const b = books().filter(x => x.kind === 'pdf' && !x.done).sort((a, c) => (c.t || 0) - (a.t || 0))[0]; if (!b) return LW.toast('No PDF book in the Library yet', true); Reader.open(b.id).catch(() => openOp('library')); } };

// ======================================================================
// HOME additions
// ======================================================================
O.homeExtra = () => {
  let box = $('#hLife');
  if (!box) { const ops = $('#hOps'); if (!ops) return; ops.insertAdjacentHTML('beforebegin', '<div id="hLife"></div>'); box = $('#hLife'); }
  const S_ = O.SEASON(), due = wrapDue();
  const banner = S_.mode === 'holidays' ? `<div class="hban hol">🌴 <b>HOLIDAY MODE</b> · UNI is asleep. No draining, no nagging. Flip to Semester in Tracks when it's time: I'll wake it up.</div>` : S_.mode === 'exams' ? `<div class="hban exm">🔥 <b>EXAM SEASON</b> · Daily Ops are all-uni. Lock-in is your friend.</div>` : '';
  const wb = due && !X().wrapSeen[due] && O.sessOn(null).length ? `<button class="hban wrap" onclick="LW.ops.open('wrapped','${due === weekStart() ? 'now' : 'last'}')">📁 <b>WEEKLY WRAPPED LEAKED</b> · tap to open your dossier</button>` : '';
  const H = O.hidden;
  box.innerHTML = banner + (H('wrapped') ? '' : wb) + `<div class="hlgrid">${H('debrief') ? '' : debriefCard()}${H('bounties') ? '' : `<div class="box"><div class="row2" style="justify-content:space-between"><h3 style="margin:0">WEEKLY BOUNTIES</h3><button class="btn sm" onclick="LW.ops.open('bounties')">All</button></div><div style="margin-top:10px">${bountyHTML(weekStart(), true)}</div></div>`}${H('lockin') ? '' : `<div class="box lkcard"><h3>LOCK-IN</h3><p class="mut">Full HUD mode: mission feed, comms, pop-ups. The app tells you what to hit next.</p><button class="btn go" onclick="LW.lockin.setup()" style="width:100%">⚡ Engage lock-in</button></div>`}${LW.papersHome ? LW.papersHome() : ''}</div>`;
};

// boot: notification deep links + background-check registration
LW.on('ready', () => {
  if (BOOT_HASH === '#wrapped') setTimeout(() => openOp('wrapped', 'last'), 300);
  if (BOOT_HASH === '#debrief') setTimeout(() => openOp('debrief'), 300);
  if (notifOn() && 'Notification' in window && Notification.permission === 'granted') registerSync(false);
});
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.open && !/^(plan-tomorrow|brief|offgrid)$/.test(e.data.open)) openOp(e.data.open, e.data.open === 'wrapped' ? 'last' : undefined); });
}

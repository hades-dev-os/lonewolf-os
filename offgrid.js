// LONEWOLF OS · OFF-GRID (v4.0): the second app inside the app.
// UNI ⇄ OFF-GRID switch · CORRUPTED theme that rots when you slack · planner + calendar · habits that tick themselves.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, X = () => O.X(), esc = s => LW.esc(s), sfx = n => O.sfx(n);
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const today = () => LW.today();
const dk = d => O.dkey(d);
const addDays = (s, n) => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + n); return dk(d); };
const wd = s => new Date(s + 'T12:00').getDay();
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], DOWL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const nice = s => { const d = new Date(s + 'T12:00'); return `${DOW[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`; };
const G = () => (X().og ||= { t: 0 });   // OFF-GRID settings (synced)

// =====================================================================
// 1. THE SWITCH: UNI ⇄ OFF-GRID (per device)
// =====================================================================
const holidays = () => (O.SEASON().mode === 'holidays');
// canvases read the live theme, so OFF-GRID burns red in the Underworld and glows green up top
const cssv = (n, d) => { try { return (getComputedStyle(document.documentElement).getPropertyValue(n) || '').trim() || d; } catch (e) { return d; } };
const GO = () => cssv('--go', '#39ff14'), GORGB = () => cssv('--goRGB', '57,255,20'), RED = () => cssv('--red', '#ff2a3c');
const uwTheme = () => document.documentElement.dataset.theme === 'underworld';
function side() { const s = local.get('lw-side'); if (s === 'uni' || s === 'og') return s; return holidays() ? 'og' : 'uni'; }
let switching = false;
function setSide(s, fx) {
  if (switching) return; local.set('lw-side', s);
  const go = () => { document.documentElement.classList.toggle('og', s === 'og'); paintSwitch(); rail(); if (s === 'og') O.open(LW.ogHome ? LW.ogHome() : 'oghome'); else LW.go('home'); rot(); };
  if (fx && !document.documentElement.classList.contains('rm')) infect(s, go); else go();
}
function infect(s, mid) {
  switching = true; sfx('glitch');
  const c = document.createElement('canvas'); c.className = 'oginfect'; document.body.append(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), cols = Math.ceil(W / 14), y = Array.from({ length: cols }, () => -Math.random() * H * 0.6);
  const col = s === 'og' ? GO() : (uwTheme() ? cssv('--amber', '#ff8c1a') : '#b45cff'); let t0 = performance.now(), flipped = false;
  (function f(now) {
    const p = (now - t0) / 900; x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(0, 0, W, H); x.fillStyle = col; x.font = '13px monospace';
    for (let i = 0; i < cols; i++) { x.fillText(Math.random() < .5 ? '0' : '1', i * 14, y[i]); y[i] += 26 + Math.random() * 20; }
    if (p > .45 && !flipped) { flipped = true; mid(); }
    if (p < 1) requestAnimationFrame(f); else { c.classList.add('out'); setTimeout(() => { c.remove(); switching = false; }, 450); }
  })(t0);
}
function paintSwitch() {
  let b = $('#sideBtn'); const tb = $('#hubBtn') || $('#lkBtn') || $('#handBtn');
  if (!b && tb) { tb.insertAdjacentHTML('beforebegin', '<button class="sidesw" id="sideBtn" aria-label="Switch UNI / OFF-GRID"><b class="u">UNI</b><i></i><b class="o">OFF-GRID</b></button>'); b = $('#sideBtn'); b.onclick = () => setSide(side() === 'og' ? 'uni' : 'og', true); }
  if (b) b.classList.toggle('og', side() === 'og');
}
const OGTABS = [['oghome', '<svg viewBox="0 0 200 200" style="stroke-width:12"><use href="#wolf"/></svg>', 'Base', 'off-grid hq'], ['plan', '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>', 'Plan', 'to-do · calendar'],
  ['oghabits', '<svg viewBox="0 0 24 24"><path d="M4 12l5 5L20 6"/></svg>', 'Habits', 'auto-ticking'], ['body', '<svg viewBox="0 0 24 24"><path d="M3 10v4M6 8v8M18 8v8M21 10v4M6 12h12"/></svg>', 'Gym', 'today · week · PRs'],
  ['library', '<svg viewBox="0 0 24 24"><path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/></svg>', 'Read', 'paper books'], ['novel', '<svg viewBox="0 0 24 24"><path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 7l3 3"/></svg>', 'Write', 'drafts · notes'],
  ['shop', '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1"/><path d="M9 3v4M12 3v4M15 3v4M9 17v4M12 17v4M15 17v4M3 9h4M3 12h4M3 15h4M17 9h4M17 12h4M17 15h4"/></svg>', 'Workshop', 'builds · showcase'],
  ['drop', '<svg viewBox="0 0 24 24"><path d="M12 3l7 7-7 11-7-11z"/></svg>', 'Dead drop', 'notes w/ context']];
function rail() {
  const r = $('.rail'); if (!r) return;
  if (!r.querySelector('.ogt')) { const anchor = r.querySelector('.tab[data-v="rig"]') || r.lastElementChild; anchor.insertAdjacentHTML('beforebegin', OGTABS.map(([k, ic, n, s]) => `<button class="tab ogt" data-og="${k}">${ic}<span>${n}<small>${s}</small></span></button>`).join('')); }
  const cur = O.CUR && $('.view.on') && $('.view.on').id === 'v-op' ? O.CUR.id : '';
  $$('.rail .ogt').forEach(b => b.classList.toggle('on', b.dataset.og === cur)); const bk = $('#opBack'); if (bk) { const home = LW.ogHome ? LW.ogHome() : 'oghome'; bk.textContent = side() === 'og' ? (home === 'wizhome' ? '◂ Hall' : '◂ Base') : '◂ Network'; bk.style.visibility = side() === 'og' && cur === home ? 'hidden' : ''; }
}
document.addEventListener('click', e => { const b = e.target.closest('.rail .ogt'); if (b) { O.open(b.dataset.og); sfx('click'); setTimeout(rail, 30); } });
setInterval(() => { if (!$('#sideBtn')) paintSwitch(); if (side() === 'og') rail(); }, 1500);
LW.on('ready', () => { const h = $('#v-home'); if (h) new MutationObserver(() => { if (side() === 'og' && h.classList.contains('on')) O.open(LW.ogHome ? LW.ogHome() : 'oghome'); }).observe(h, { attributes: true, attributeFilter: ['class'] }); if (side() === 'og' && h && h.classList.contains('on')) O.open('oghome'); });
LW.on('ready', () => { const ob = $('#opBody'); if (ob) new MutationObserver(() => { clearTimeout(rail._t); rail._t = setTimeout(rail, 20); }).observe(ob, { childList: true }); });

// =====================================================================
// 2. CORRUPTED: the rot reacts to your discipline (last 7 days of habits)
// =====================================================================
// ---------- fun: the evening rot, the daily contract, the purge ----------
function rotMsg(integ, hs, T) {
  const left = hs.filter(h => !hState(h, T).done && !hState(h, T).excused).length, hr = new Date().getHours();
  if (!left && hs.length) return '☣ Today is clean. Every habit ticked. The rot can\'t touch you.';
  if (hr >= 18) return `⚠ ROT RISING · ${left} habit${left > 1 ? 's' : ''} still open. After 6 PM every unticked habit eats your integrity until midnight.`;
  return integ >= 85 ? `Clean signal. ${left} habit${left > 1 ? 's' : ''} left today.` : integ >= 60 ? `Minor corruption detected. ${left} habit${left > 1 ? 's' : ''} left: tick them to purge it.` : `Heavy corruption. ${left} habit${left > 1 ? 's' : ''} left. Purge it today.`;
}
// three targets a day, picked from the date (same on every device); all three = +40 XP bounty
function contract(T) {
  let seed = [...T].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); const rnd = n => { seed = (seed * 1103515245 + 12345) >>> 0; return seed % n; };
  const sp = split()[wd(T)] || 'Rest', gym = !/rest/i.test(sp), pool = [
    { k: 'read', n: [15, 20, 30][rnd(3)], l: n => `Read ${n} pages`, v: () => metric('read', T) },
    { k: 'write', n: [150, 250, 400][rnd(3)], l: n => `Write ${n} words`, v: () => metric('write', T) },
    gym ? { k: 'gym', n: 1, l: () => `Train: ${sp}`, v: () => metric('gym', T) } : { k: 'drop', n: 1, l: () => 'Drop one idea (◆)', v: () => O.live(X().drops || {}).filter(([, d]) => O.dkey(new Date(d.t)) === T).length },
    { k: 'build', n: 1, l: () => 'Work on a build', v: () => O.live(X().shop || {}).filter(([, p]) => (p.days || {})[T]).length },
    { k: 'tasks', n: 2, l: n => `Finish ${n} tasks`, v: () => tasksOn(T, 'og').filter(t => isDone(t, T)).length },
    { k: 'habits', n: 1, l: () => 'Tick every habit', v: () => { const hs = habitsFor(T, 'og').filter(h => hState(h, T).sched && !hState(h, T).excused); return hs.length && hs.every(h => hState(h, T).done) ? 1 : 0; } }];
  const pick = []; pick.push(pool[2]); while (pick.length < 3) { const c = pool[[0, 1, 3, 4, 5][rnd(5)]]; if (!pick.includes(c)) pick.push(c); }
  return pick.map(c => ({ k: c.k, n: c.n, label: c.l(c.n), v: Math.min(c.n, c.v()) }));
}
function contractHTML(T) {
  const c = contract(T), done = c.filter(x => x.v >= x.n).length, paid = (G().paid || {})[T];
  return `<div class="ogctr${done === 3 ? ' full' : ''}"><b>📜 TODAY'S CONTRACT · ${done}/3${paid ? ' · +40 XP PAID' : ' · bounty +40 XP'}</b><div>${c.map(x => `<span class="${x.v >= x.n ? 'ok' : ''}"><i style="--p:${Math.round(x.v / x.n * 100)}%"></i>${x.v >= x.n ? '✓ ' : ''}${esc(x.label)}${x.n > 1 ? ` <small>${x.v}/${x.n}</small>` : ''}</span>`).join('')}</div></div>`;
}
function payContract(T) { const c = contract(T), g = G(); if (c.every(x => x.v >= x.n) && !(g.paid ||= {})[T]) { g.paid[T] = 1; g.t = Date.now(); O.addT('life', 40, '📜 CONTRACT COMPLETE'); sfx('rankup'); LW.toast('📜 Contract complete · +40 XP'); } }
// every habit ticked today → the screen heals itself
function purgeCheck(T) {
  T = T || today(); if (side() !== 'og' || local.get('lw-purge') === T) return; const hs = habitsFor(T, 'og').filter(h => hState(h, T).sched && !hState(h, T).excused);
  if (!hs.length || !hs.every(h => hState(h, T).done)) return; local.set('lw-purge', T);
  const el = document.createElement('div'); el.className = 'ogpurge'; el.innerHTML = '<canvas></canvas><div><small>ALL HABITS TICKED</small><h2>SIGNAL CLEAN</h2><p>The rot is purged for today.</p></div>'; document.body.append(el); sfx('breach');
  const c = el.querySelector('canvas'), x = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight; const cols = Math.ceil(c.width / 16), y = Array(cols).fill(0).map(() => Math.random() * -40), t0 = performance.now();
  const f = now => { const k = (now - t0) / 2600; if (k > 1 || !el.isConnected) { el.classList.add('out'); setTimeout(() => el.remove(), 500); return; } x.fillStyle = 'rgba(0,8,0,.18)'; x.fillRect(0, 0, c.width, c.height); x.font = '14px JetBrains Mono, monospace';
    for (let i = 0; i < cols; i++) { x.fillStyle = Math.random() < k ? GO() : RED(); x.fillText(Math.random() < .5 ? '0' : '1', i * 16, y[i] * 16); y[i] = y[i] * 16 > c.height ? 0 : y[i] + 1; } requestAnimationFrame(f); };
  requestAnimationFrame(f); el.onclick = () => el.remove(); pixels(0);
}
function integrity() {
  const days = O.daysBack(7).filter(d => d < today()).slice(-6).concat([today()]); let want = 0, got = 0;
  days.forEach(d => habitsFor(d, 'og').forEach(h => { const st = hState(h, d); if (st.sched && !st.excused) { if (d === today()) { const h2 = new Date(), late = Math.max(0, (h2.getHours() + h2.getMinutes() / 60 - 18) / 6); if (st.done) { want += 0.5; got += 0.5; } else if (late > 0) want += late; } else { want += 1; got += st.done ? 1 : 0; } } }));
  return want ? Math.round(got / want * 100) : 100;
}
function rot() {
  const og = side() === 'og'; document.documentElement.classList.toggle('og', og);
  const r = og ? Math.max(0, Math.min(1, (100 - integrity()) / 100)) : 0;
  document.documentElement.style.setProperty('--rot', r.toFixed(2));
  pixels(og ? Math.round(r * 26) : 0);
}
function pixels(n) {
  let host = $('#ogPix'); if (!host) { host = document.createElement('div'); host.id = 'ogPix'; host.setAttribute('aria-hidden', 'true'); document.body.append(host); }
  if (host.childElementCount === n) return; host.innerHTML = Array.from({ length: n }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;--c:${[GO(), RED(), cssv('--amber', '#e8ff2a'), uwTheme() ? cssv('--bone', '#efe2d2') : '#fff'][Math.random() * 4 | 0]}"></i>`).join('');
}
// random corruption bursts: more often the higher the rot
(function burst() {
  const r = +getComputedStyle(document.documentElement).getPropertyValue('--rot') || 0, og = side() === 'og';
  if (og && !document.hidden && !$('#ghost')) { const v = $('.view.on'); if (v && Math.random() < 0.35 + r) { v.classList.add('ogcorrupt'); setTimeout(() => v.classList.remove('ogcorrupt'), 160 + r * 300); }
    if (r > 0.45) { const hs = $$('.view.on h2, .view.on h3, .view.on .opt h1, #opTitle'); const h = hs[Math.random() * hs.length | 0]; if (h && !h.dataset.rotting) { const orig = h.textContent; h.dataset.rotting = 1; h.textContent = orig.replace(/[A-Za-z]/g, ch => Math.random() < .25 ? '01#%$@&'[Math.random() * 7 | 0] : ch); setTimeout(() => { h.textContent = orig; delete h.dataset.rotting; }, 220); } } }
  setTimeout(burst, (og ? 9000 - r * 6500 : 9000) + Math.random() * 3000);
})();

// binary wolf: the logo rebuilt from 0s and 1s, with circuit traces pulsing into it
function binaryWolf(canvas, opts = {}) {
  const ctx = canvas.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
  canvas.width = W * dpr; canvas.height = H * dpr; ctx.scale(dpr, dpr);
  const sym = document.getElementById('wolf'); if (!sym) return () => {};
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${sym.getAttribute('viewBox') || '0 0 200 200'}" fill="none" stroke="#fff" stroke-width="14" stroke-linejoin="round" stroke-linecap="round">${sym.innerHTML.replace(/currentColor/g, '#fff')}</svg>`;
  const img = new Image(); let pts = [], traces = [], alive = true, t0 = performance.now();
  const size = Math.min(W, H) * (opts.scale || 0.82), ox = (W - size) / 2, oy = (H - size) / 2, cell = Math.max(7, size / 46);
  img.onload = () => {
    const off = document.createElement('canvas'); off.width = off.height = 200; const o = off.getContext('2d'); o.drawImage(img, 0, 0, 200, 200);
    const data = o.getImageData(0, 0, 200, 200).data, step = 200 / (size / cell);
    for (let y = 0; y < 200; y += step) for (let x = 0; x < 200; x += step) if (data[((y | 0) * 200 + (x | 0)) * 4 + 3] > 80) pts.push({ x: ox + x / 200 * size, y: oy + y / 200 * size, b: Math.random() < .5 ? '0' : '1', f: Math.random() });
    // traces: from the edges toward the logo, right-angled like a PCB
    const n = opts.traces ?? 14;
    for (let i = 0; i < n; i++) { const left = i % 2 === 0, y0 = oy + size * (0.15 + Math.random() * 0.7), x0 = left ? 0 : W, xm = left ? ox - 10 - Math.random() * 60 : ox + size + 10 + Math.random() * 60, y1 = y0 + (Math.random() - .5) * 80, x1 = left ? ox + size * 0.18 : ox + size * 0.82; traces.push({ p: [[x0, y0], [xm, y0], [xm, y1], [x1, y1]], s: Math.random(), v: 0.18 + Math.random() * 0.3 }); }
    frame(t0);
  };
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const len = p => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
  const at = (p, d) => { for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d <= l) return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * d / l, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * d / l]; d -= l; } return p[p.length - 1]; };
  function frame(now) {
    if (!alive || !canvas.isConnected) return; const t = (now - t0) / 1000, rr = +getComputedStyle(document.documentElement).getPropertyValue('--rot') || 0;
    ctx.clearRect(0, 0, W, H);
    traces.forEach(tr => { ctx.strokeStyle = `rgba(${GORGB()},.22)`; ctx.lineWidth = 1.2; ctx.beginPath(); tr.p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); const L = len(tr.p), [px, py] = at(tr.p, ((t * tr.v + tr.s) % 1) * L); const g = ctx.createRadialGradient(px, py, 0, px, py, 9); g.addColorStop(0, uwTheme() ? 'rgba(255,190,120,.95)' : 'rgba(180,255,120,.95)'); g.addColorStop(1, `rgba(${GORGB()},0)`); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 9, 0, 7); ctx.fill(); const e = tr.p[tr.p.length - 1]; ctx.fillStyle = `rgba(${GORGB()},.6)`; ctx.beginPath(); ctx.arc(e[0], e[1], 2.4, 0, 7); ctx.fill(); });
    ctx.font = `${cell * 0.95}px "JetBrains Mono", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    pts.forEach(p => { if (Math.random() < 0.015) p.b = p.b === '0' ? '1' : '0'; const wave = (Math.sin(t * 2.2 + p.y / 40) + 1) / 2, a = 0.35 + 0.65 * wave * (0.6 + 0.4 * p.f);
      const bad = Math.random() < rr * 0.04; ctx.fillStyle = bad ? `rgba(255,42,60,${a})` : (uwTheme() ? `rgba(${255},${90 + 110 * wave | 0},${20 + 40 * wave | 0},${a})` : `rgba(${120 + 100 * wave | 0},255,${60 * wave | 0},${a})`); ctx.fillText(p.b, p.x + (bad ? (Math.random() - .5) * 8 : 0), p.y); });
    if (!opts.still) requestAnimationFrame(frame);
  }
  return () => { alive = false; };
}
LW.binaryWolf = binaryWolf;

// =====================================================================
// 3. TASKS: one list, two worlds, a date and maybe a repeat
// =====================================================================
const OGWORDS = /\b(gym|workout|chest|legs?|back|biceps|triceps|run|cardio|read|book|chapter|novel|write|writing|story|scene|esp32|arduino|raspberry|pi\b|solder|circuit|sensor|build|motor|led|code|python|wire|wiring|walk|cook|clean|shopping|buy|movie|game)\b/i;
const UNIWORDS = /\b(assignment|revise|revision|exam|lecture|tutorial|module|lab|sswd|ooad|logic|discrete|algo|algorithmic|uni|udm|quiz|presentation|report|coursework|deadline|submit|portal|lecturer|vp|wpf)\b/i;
const guessSide = t => UNIWORDS.test(t) ? 'uni' : OGWORDS.test(t) ? 'og' : side();
const guessTr = (t, s) => s === 'uni' ? 'uni' : /\b(gym|workout|chest|legs?|back|biceps|triceps|run|cardio)\b/i.test(t) ? 'gym' : /\b(read|book)\b/i.test(t) ? 'read' : /\b(write|writing|novel|story|scene|chapter)\b/i.test(t) ? 'write' : 'life';
const tasks = () => O.live(X().tasks).map(([id, t]) => Object.assign({ id }, t, { side: t.side || (t.tr === 'uni' ? 'uni' : 'og') }));
const repeatsOn = (t, d) => { const r = t.rep; if (!r || !r.k || r.k === 'none') return false; if (t.due && d < t.due) return false; if (t.until && d > t.until) return false; if (r.k === 'daily') return true; if (r.k === 'days') return (r.days || []).includes(wd(d)); if (r.k === 'weekly') return wd(d) === wd(t.due || today()); if (r.k === 'monthly') return +d.slice(8) === +(t.due || today()).slice(8); return false; };
const isDone = (t, d) => t.rep && t.rep.k && t.rep.k !== 'none' ? !!((t.dn || {})[d]) : !!t.done;
const tasksOnAll = (d, w) => tasksOn(d, w);
function tasksOn(d, which) {   // what belongs to day d (overdue rolls into today)
  const T = today();
  return tasks().filter(t => (!which || t.side === which) && (t.rep && t.rep.k && t.rep.k !== 'none' ? repeatsOn(t, d) : (t.due === d || (d === T && t.due && t.due < T && !t.done)))).sort((a, b) => (a.time || '99') < (b.time || '99') ? -1 : 1);
}
function toggle(id, d) {
  const t = X().tasks[id]; if (!t) return; t.t = Date.now(); const tr = t.tr || 'life';
  if (t.rep && t.rep.k && t.rep.k !== 'none') { const dn = (t.dn ||= {}); if (dn[d]) { delete dn[d]; O.addT(tr, -10, 'Task reopened'); } else { dn[d] = Date.now(); O.addT(tr, 10, '✓ ' + clip(t.title, 30)); sfx('granted'); } }
  else if (t.done) { t.done = 0; O.addT(tr, -15, 'Task reopened'); } else { t.done = Date.now(); t.doneOn = d; O.addT(tr, 15, '✓ ' + clip(t.title, 30)); sfx('granted'); }
  LW.save(); evalAuto(today()); refresh();
}
function addTask(o) { const id = O.uid(); X().tasks[id] = Object.assign({ title: '', tr: 'life', side: 'og', due: '', time: '', rep: { k: 'none' }, done: 0, easy: 0, t: Date.now(), made: Date.now() }, o); LW.save(); sfx('tick'); return id; }

// quick add (shared by Base, Plan, Plan Tomorrow)
function quickAdd(host, opts = {}) {
  const def = opts.date || today(); let S = { side: opts.side || null, date: def, rep: 'none', days: [], time: '', easy: 0 };
  host.innerHTML = `<div class="qa"><div class="qarow"><input class="inp" id="qaT" placeholder="${opts.ph || 'New task… e.g. Chest day, read 30 pages, ESP32 wiring'}" maxlength="140" autocomplete="off">${('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) ? '<button class="btn sm" id="qaMic" aria-label="Speak">🎤</button>' : ''}</div>
    <div class="qaside"><button class="qs u" data-qs="uni">🟣 UNI</button><button class="qs o" data-qs="og">☣ OFF-GRID</button><small class="mut" id="qaGuess"></small></div>
    <div class="chips qadate">${[['Today', today()], ['Tomorrow', addDays(today(), 1)], ['Weekend', addDays(today(), (6 - wd(today()) + 7) % 7 || 7)], ['No date', '']].map(([l, v]) => `<button class="chip${S.date === v ? ' on' : ''}" data-qd="${v}">${l}</button>`).join('')}<label class="chip qapick">📅 <input type="date" id="qaD" value="${def}"></label></div>
    <details class="qamore"><summary>⏱ time · 🔁 repeat · 🪫 easy</summary><div class="row2"><input class="inp" type="time" id="qaTime" style="max-width:130px"><select class="sel" id="qaRep"><option value="none">No repeat</option><option value="daily">Every day</option><option value="days">Some days…</option><option value="weekly">Every week</option><option value="monthly">Every month</option></select><label class="row2 qaun" id="qaUw" hidden>🏁 ends <input class="inp" type="date" id="qaU" style="margin:0;max-width:170px"><small class="mut">optional</small></label><label class="row2"><input type="checkbox" id="qaEasy"> easy win (low-energy days)</label></div>
      <div class="chips" id="qaDays" hidden>${DOW.map((d, i) => `<button class="chip" data-qw="${i}">${d}</button>`).join('')}</div></details>
    <button class="btn go" id="qaGo" style="width:100%">＋ Add</button></div>`;
  const T = host.querySelector('#qaT'), paint = () => { const g = S.side || guessSide(T.value); host.querySelectorAll('[data-qs]').forEach(b => b.classList.toggle('on', b.dataset.qs === g)); host.querySelector('#qaGuess').textContent = !S.side && T.value.trim() ? '← guessed, tap to change' : ''; host.querySelectorAll('[data-qd]').forEach(b => b.classList.toggle('on', b.dataset.qd === S.date)); host.querySelector('#qaD').value = S.date || ''; };
  T.oninput = paint; paint();
  host.onclick = e => { const s = e.target.closest('[data-qs]'); if (s) { S.side = s.dataset.qs; paint(); } const d = e.target.closest('[data-qd]'); if (d) { S.date = d.dataset.qd; paint(); } const w = e.target.closest('[data-qw]'); if (w) { const i = +w.dataset.qw; S.days = S.days.includes(i) ? S.days.filter(x => x !== i) : S.days.concat(i); w.classList.toggle('on'); } };
  host.querySelector('#qaD').onchange = e => { S.date = e.target.value; paint(); };
  host.querySelector('#qaRep').onchange = e => { S.rep = e.target.value; host.querySelector('#qaDays').hidden = S.rep !== 'days'; host.querySelector('#qaUw').hidden = S.rep === 'none'; if (S.rep !== 'none' && !S.date) { S.date = today(); paint(); } };
  const go = () => { const title = T.value.trim(); if (!title) return T.focus(); const sd = S.side || guessSide(title);
    addTask({ title, side: sd, tr: guessTr(title, sd), due: S.date, time: host.querySelector('#qaTime').value, rep: { k: S.rep, days: S.days }, until: S.rep !== 'none' ? host.querySelector('#qaU').value : '', easy: host.querySelector('#qaEasy').checked ? 1 : 0 });
    T.value = ''; S.side = opts.side || null; paint(); opts.onAdd && opts.onAdd(); LW.toast(`${sd === 'uni' ? '🟣 UNI' : '☣ OFF-GRID'} · ${S.date ? nice(S.date) : 'no date'}`); T.focus(); };
  host.querySelector('#qaGo').onclick = go; T.onkeydown = e => { if (e.key === 'Enter') go(); };
  const mic = host.querySelector('#qaMic'); if (mic) mic.onclick = () => listen(txt => { T.value = txt; paint(); }, mic);
}
function listen(cb, btn) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
  const r = new SR(); r.lang = 'en-GB'; r.interimResults = true; btn.classList.add('rec'); btn.textContent = '● REC';
  r.onresult = e => cb([...e.results].map(x => x[0].transcript).join(' ')); r.onend = () => { btn.classList.remove('rec'); btn.textContent = '🎤'; }; r.onerror = r.onend; r.start();
}
const taskRow = (t, d) => { const dn = isDone(t, d), late = !t.rep?.k || t.rep.k === 'none' ? (t.due && t.due < today() && !t.done) : false;
  return `<div class="ogt-row${dn ? ' done' : ''}${late ? ' late' : ''} s-${t.side}"><button class="ogchk" data-ogtk="${t.id}" data-d="${d}" aria-label="Done">${dn ? '✓' : ''}</button><div class="ogtt" data-ogedit="${t.id}" title="Tap to edit"><b>${esc(t.title)}</b><small>${t.side === 'uni' ? '🟣 UNI' : '☣ OFF-GRID'}${t.time ? ' · ' + t.time : ''}${t.rep && t.rep.k && t.rep.k !== 'none' ? ' · 🔁 ' + (t.rep.k === 'days' ? (t.rep.days || []).map(i => DOW[i]).join(' ') : t.rep.k) : ''}${t.rep && t.rep.k && t.rep.k !== 'none' && t.until ? (t.until < today() ? ' · ⏹ stopped' : ' · 🏁 ends ' + nice(t.until)) : ''}${late ? ' · ⚠ late since ' + nice(t.due) : ''}${t.easy ? ' · 🪫 easy' : ''}</small></div>${t.rep && t.rep.k && t.rep.k !== 'none' && (!t.until || t.until > today()) ? `<button class="btn sm ogstop" data-ogstop="${t.id}" title="Stop repeating after today (keeps your ticks)">⏹ stop</button>` : ''}<button class="btn sm ogdel" data-ogdel="${t.id}" aria-label="Delete">✕</button></div>`; };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-ogtk]'); if (c) { toggle(c.dataset.ogtk, c.dataset.d); return; }
  const ed = e.target.closest('[data-ogedit]'); if (ed) { editTask(ed.dataset.ogedit); return; }
  const st = e.target.closest('[data-ogstop]'); if (st) { if (st.dataset.arm !== '1') { st.dataset.arm = '1'; st.textContent = 'stop after today?'; return; } const t = X().tasks[st.dataset.ogstop]; if (t) { t.until = today(); t.t = Date.now(); LW.save(); LW.toast('⏹ Stopped. Today and your past ticks stay.'); refresh(); } return; }
  const x = e.target.closest('[data-ogdel]'); if (x) { if (x.dataset.arm !== '1') { x.dataset.arm = '1'; x.textContent = 'delete?'; return; } X().tasks[x.dataset.ogdel] = { del: 1, t: Date.now() }; LW.save(); refresh(); }
});

// edit any task: title, world, day, time, repeat, end, easy
function editTask(id) {
  const t = X().tasks[id]; if (!t || t.del) return; const r = t.rep || { k: 'none' }; let days = (r.days || []).slice(), sd = t.side || (t.tr === 'uni' ? 'uni' : 'og');
  const m = document.createElement('div'); m.className = 'lkmodal'; m.style.zIndex = 130;
  m.innerHTML = `<div class="lkbox tked"><h3>EDIT TASK</h3><input class="inp" id="teT" value="${esc(t.title)}" maxlength="140">
    <div class="qaside"><button class="qs u${sd === 'uni' ? ' on' : ''}" data-tes="uni">🟣 UNI</button><button class="qs o${sd === 'og' ? ' on' : ''}" data-tes="og">☣ OFF-GRID</button></div>
    <div class="row2"><label class="tkl">📅 ${r.k && r.k !== 'none' ? 'starts' : 'day'}<input class="inp" type="date" id="teD" value="${t.due || ''}"></label><label class="tkl">⏱ time<input class="inp" type="time" id="teTm" value="${t.time || ''}"></label></div>
    <div class="row2"><label class="tkl">🔁 repeat<select class="sel" id="teR">${[['none', 'No repeat'], ['daily', 'Every day'], ['days', 'Some days…'], ['weekly', 'Every week'], ['monthly', 'Every month']].map(([k, l]) => `<option value="${k}"${(r.k || 'none') === k ? ' selected' : ''}>${l}</option>`).join('')}</select></label><label class="tkl" id="teUw">🏁 ends<input class="inp" type="date" id="teU" value="${t.until || ''}"></label></div>
    <div class="chips" id="teDays">${DOW.map((d, i) => `<button class="chip${days.includes(i) ? ' on' : ''}" data-tew="${i}">${d}</button>`).join('')}</div>
    <label class="row2"><input type="checkbox" id="teE" ${t.easy ? 'checked' : ''}> 🪫 easy win (low-energy days)</label>
    <div class="row2" style="margin-top:10px"><span class="sp"></span><button class="btn" id="teNo">Cancel</button><button class="btn go" id="teOk">Save</button></div></div>`;
  document.body.append(m); const q = x => m.querySelector(x);
  const vis = () => { const k = q('#teR').value; q('#teDays').hidden = k !== 'days'; q('#teUw').hidden = k === 'none'; }; vis(); q('#teR').onchange = vis;
  m.onclick = e => { if (e.target === m || e.target.id === 'teNo') return m.remove(); const s2 = e.target.closest('[data-tes]'); if (s2) { sd = s2.dataset.tes; m.querySelectorAll('[data-tes]').forEach(b => b.classList.toggle('on', b === s2)); } const w = e.target.closest('[data-tew]'); if (w) { const i = +w.dataset.tew; days = days.includes(i) ? days.filter(x => x !== i) : days.concat(i); w.classList.toggle('on'); } };
  q('#teOk').onclick = () => { const title = q('#teT').value.trim(); if (!title) return q('#teT').focus(); const k = q('#teR').value;
    if (k === 'days' && !days.length) return LW.toast('Pick at least one day');
    const live = X().tasks[id]; if (!live || live.del) { m.remove(); return LW.toast('That task was deleted on another device'); }
    Object.assign(live, { title, side: sd, tr: sd === 'uni' ? 'uni' : (t.tr === 'uni' ? guessTr(title, sd) : t.tr || guessTr(title, sd)), due: q('#teD').value || (k !== 'none' ? today() : ''), time: q('#teTm').value, rep: { k, days }, until: k !== 'none' ? q('#teU').value : '', easy: q('#teE').checked ? 1 : 0, t: Date.now() });
    LW.save(); m.remove(); sfx('tick'); LW.toast('Task updated'); evalAuto(today()); refresh(); };
  q('#teT').onkeydown = e => { if (e.key === 'Enter') q('#teOk').click(); if (e.key === 'Escape') m.remove(); }; setTimeout(() => q('#teT').focus(), 30);
}

// ---------- Plan: calendar + day list ----------
let CAL = { y: 0, m: 0, sel: '' };
O.page('plan', 'Plan', 'One to-do for both worlds. Every task is UNI or OFF-GRID and has a day. Late tasks roll into today, nothing gets lost.', body => {
  if (!CAL.sel) { const d = new Date(); CAL = { y: d.getFullYear(), m: d.getMonth(), sel: today() }; }
  body.innerHTML = `<div class="opgrid plan"><div class="box"><h3>NEW TASK</h3><div id="plQa"></div></div>
    <div class="box"><div class="calh"><button class="btn sm" data-cal="-1">◀</button><b>${MON[CAL.m]} ${CAL.y}</b><button class="btn sm" data-cal="1">▶</button><button class="btn sm" data-cal="0">Today</button></div><div class="cal" id="plCal"></div><div class="callg"><span><i class="u"></i>UNI</span><span><i class="o"></i>OFF-GRID</span><span><i class="x"></i>late</span></div></div>
    <div class="box" id="plDay"></div><div class="box" id="plBack"></div></div>`;
  const U = side() === 'uni'; quickAdd($('#plQa'), { date: CAL.sel, side: U ? 'uni' : null, ph: U ? 'New UNI task… e.g. Revise OOAD ch.3, submit Algorithmics lab' : null, onAdd: () => paintPlan() }); paintPlan();
  if (U) { $('#opSub').textContent = 'Your UNI tasks. Personal ones live in OFF-GRID.'; const qs = $('#plQa .qaside'); if (qs) qs.hidden = true; }
});
function paintPlan() {
  const U = side() === 'uni', tasksOn = (d, w) => tasksOnAll(d, U ? 'uni' : w);   // in UNI the Plan shows UNI tasks only
  const cal = $('#plCal'); if (!cal) return; const first = new Date(CAL.y, CAL.m, 1), start = (first.getDay() + 6) % 7, n = new Date(CAL.y, CAL.m + 1, 0).getDate();
  let h = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span class="cw">${x}</span>`).join('') + '<span></span>'.repeat(start);
  for (let i = 1; i <= n; i++) { const d = dk(new Date(CAL.y, CAL.m, i, 12)), ts = tasksOn(d), u = ts.filter(t => t.side === 'uni' && !isDone(t, d)).length, o = ts.filter(t => t.side === 'og' && !isDone(t, d)).length, done = ts.length && ts.every(t => isDone(t, d)), late = d < today() && ts.some(t => !isDone(t, d));
    h += `<button class="cd${d === today() ? ' now' : ''}${d === CAL.sel ? ' sel' : ''}${done ? ' clr' : ''}" data-cd="${d}"><b>${i}</b><span>${'<i class="u"></i>'.repeat(Math.min(3, u))}${'<i class="o"></i>'.repeat(Math.min(3, o))}${late ? '<i class="x"></i>' : ''}</span></button>`; }
  cal.innerHTML = h;
  const ts = tasksOn(CAL.sel);
  $('#plDay').innerHTML = `<h3>${CAL.sel === today() ? 'TODAY' : CAL.sel === addDays(today(), 1) ? 'TOMORROW' : nice(CAL.sel).toUpperCase()} · ${ts.filter(t => isDone(t, CAL.sel)).length}/${ts.length}</h3>${U ? '' : gymLine(CAL.sel)}${ts.map(t => taskRow(t, CAL.sel)).join('') || '<p class="mut">Nothing planned. Add something on the left, or enjoy it.</p>'}`;
  const back = tasks().filter(t => (!U || t.side === 'uni') && !t.due && !t.done && (!t.rep || t.rep.k === 'none'));
  $('#plBack').innerHTML = `<h3>BACKLOG · no date · ${back.length}</h3>${back.map(t => `<div class="ogt-row s-${t.side}"><button class="ogchk" data-ogtk="${t.id}" data-d="${today()}">${t.done ? '✓' : ''}</button><div class="ogtt"><b>${esc(t.title)}</b><small>${t.side === 'uni' ? '🟣 UNI' : '☣ OFF-GRID'}</small></div><button class="btn sm" data-ogsched="${t.id}" title="Put it on the selected day">→ ${CAL.sel === today() ? 'today' : nice(CAL.sel)}</button></div>`).join('') || '<p class="mut">Empty. Undated ideas land here.</p>'}`;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-cal]'); if (c) { const v = +c.dataset.cal; if (!v) { const d = new Date(); CAL = { y: d.getFullYear(), m: d.getMonth(), sel: today() }; } else { CAL.m += v; if (CAL.m < 0) { CAL.m = 11; CAL.y--; } if (CAL.m > 11) { CAL.m = 0; CAL.y++; } } O.PAGES.plan.r($('#opBody')); return; }
  const d = e.target.closest('[data-cd]'); if (d) { CAL.sel = d.dataset.cd; sfx('tick'); paintPlan(); const q = $('#qaD'); if (q) { q.value = CAL.sel; q.dispatchEvent(new Event('change')); } return; }
  const s = e.target.closest('[data-ogsched]'); if (s) { const t = X().tasks[s.dataset.ogsched]; t.due = CAL.sel || today(); t.t = Date.now(); LW.save(); sfx('tick'); refresh(); }
});

// =====================================================================
// 4. HABITS v2: auto-ticks, exceptions, schedules, inverse habits
// =====================================================================
const SRCS = { gym: 'Gym logged (Gym Lab, Debrief or a gym task)', read: 'Pages read in the Library', write: 'Words written (Ink Log / Debrief / sprint)', revision: 'UNI study session (cards, Intel, lock-in…)', journal: 'A Vault journal entry' };
const habits = () => O.live(X().habits).map(([id, h]) => Object.assign({ id }, h)).sort((a, b) => (a.ord ?? a.t0 ?? 0) - (b.ord ?? b.t0 ?? 0));
const hSide = h => h.side || (h.tr === 'uni' ? 'uni' : 'og');
const habitsFor = (d, which) => habits().filter(h => (!which || hSide(h) === which) && (!h.from || d >= h.from));
const sched = (h, d) => !h.days || !h.days.length || h.days.includes(wd(d));
function metric(src, d) {
  const S = O.sessOn(d, () => true);
  if (src === 'gym') return S.filter(s => s.tr === 'gym').length + tasks().filter(t => t.tr === 'gym' && isDone(t, d) && (t.doneOn === d || (t.dn || {})[d])).length;
  if (src === 'read') return S.filter(s => s.src === 'book').reduce((a, s) => a + (s.pages || 0), 0) + S.filter(s => s.tr === 'read' && s.src !== 'book').reduce((a, s) => a + (s.pages || 0), 0);
  if (src === 'write') return S.filter(s => s.tr === 'write').reduce((a, s) => a + (s.words || 0), 0);
  if (src === 'revision') return S.filter(s => s.tr === 'uni').reduce((a, s) => a + Math.max(1, s.m || 0), 0);
  if (src === 'journal') return (X().jdays || {})[d] ? 1 : 0;
  return 0;
}
const UNIT = { gym: 'session', read: 'pages', write: 'words', revision: 'min', journal: 'entry' };
function hState(h, d) {
  const r = (X().hlog[d] || {})[h.id] || null, s = sched(h, d);
  if (r && r.x) return { done: false, excused: r.x, sched: s, r };
  if (r && r.m) return { done: !!r.v, manual: true, sched: s, r };   // your choice always wins
  if (h.kind === 'inverse') return { done: !(r && r.v === 0), sched: s, r, inverse: true };
  if (h.kind === 'auto' && h.src) { const v = metric(h.src, d); return { done: v >= (h.min || 1), auto: true, v, sched: s, r }; }
  return { done: !!(r && r.v), sched: s, r };
}
function evalAuto(d) {   // mirror auto results into the log so streaks, XP and the UNI Habits page agree
  let changed = false;
  habitsFor(d).forEach(h => { if (h.kind !== 'auto') return; const st = hState(h, d); if (st.manual || st.excused) return; const L = (X().hlog[d] ||= {}), cur = L[h.id];
    if (st.done && !(cur && cur.v)) { L[h.id] = { v: 1, a: 1, t: Date.now() }; O.addT(h.tr || 'life', 10, `${h.name} ✓ (auto)`); changed = true; }
    else if (!st.done && cur && cur.a && cur.v) { L[h.id] = { v: 0, a: 1, t: Date.now() }; O.addT(h.tr || 'life', -10, `${h.name} (auto undone)`); changed = true; } });
  if (changed) LW.save();
}
function hStreak(h) { let n = 0, d = today(); if (!hState(h, d).done) d = addDays(d, -1); for (let i = 0; i < 400; i++) { const st = hState(h, d); if (st.done) n++; else if (!(st.excused || !st.sched)) break; d = addDays(d, -1); } return n; }
// after any change: give/take XP for the difference, and keep an auto mirror so evalAuto never double-counts
function settle(id, d, before) {
  const h = X().habits[id], H = Object.assign({ id }, h), L = (X().hlog[d] ||= {}), after = hState(H, d).done;
  if (after !== before) { O.addT(h.tr || 'life', after ? 10 : -10, h.name + (after ? ' ✓' : ' ✗')); if (after) sfx('granted'); }
  if (h.kind === 'auto' && !(L[id] && (L[id].m || L[id].x))) L[id] = { v: after ? 1 : 0, a: 1, t: Date.now() };
  LW.save(); refresh();
}
// gym ⇄ habits: one truth. Tick the gym habit → "how long?"; untick it → that day's sessions go.
const isGymH = h => h && (h.src === 'gym' || (h.kind !== 'inverse' && h.tr === 'gym'));
const gymHabit = () => habits().find(isGymH);
function gymSync(id, d) {
  const h = X().habits[id]; if (!isGymH(h)) return; const st = hState(Object.assign({ id }, h), d), sess = O.sessOn(d, s => s.tr === 'gym');
  if (st.done && !sess.length) askGym(d);
  else if (st.manual && !st.done && sess.length) { sess.forEach(s => O.delSession(s.id, true)); LW.toast('Gym session removed for ' + nice(d)); refresh(); }
}
function logGym(d, m) {
  const sp = split()[wd(d)] || 'Training'; O.addSession('gym', m, Math.min(180, m), 'gym', { kind: sp }, `💪 ${sp} · ${m} min`, d);
  const g = gymHabit(); if (g) { const L = (X().hlog[d] ||= {}), r = L[g.id]; if (r && r.m && r.v) L[g.id] = { v: 1, a: 1, t: Date.now() }; }   // let the session drive the tick
  evalAuto(d); LW.save(); sfx('granted'); refresh(); if (O.onOp('body') || O.onOp('gymlab')) O.PAGES[O.CUR.id].r($('#opBody'));
}
function askGym(d) {
  if ($('.gyask')) return; const sp = split()[wd(d)] || 'Training', m = document.createElement('div'); m.className = 'lkmodal gyask';
  m.innerHTML = `<div class="lkbox" style="max-width:420px;width:100%"><small class="mut">${d === today() ? 'TODAY' : nice(d).toUpperCase()}</small><h3 style="margin:6px 0">💪 ${esc(sp)}</h3><p class="mut">Nice. How long was it?</p><div class="gymins">${[30, 45, 60, 75, 90].map(v => `<button class="btn go" data-gm="${v}">${v} min</button>`).join('')}</div><button class="btn sm" id="gmSkip" style="margin-top:12px">Skip · just keep the tick</button></div>`;
  document.body.append(m); sfx('popup');
  m.onclick = e => { const b = e.target.closest('[data-gm]'); if (b) { m.remove(); logGym(d, +b.dataset.gm); } else if (e.target.id === 'gmSkip' || e.target === m) m.remove(); };
}
function hTap(id, d) {   // cycle: automatic/empty → ✓ → ✗ → back to automatic
  const h = X().habits[id]; if (!h) return; const L = (X().hlog[d] ||= {}), r = L[id], before = hState(Object.assign({ id }, h), d).done;
  if (r && r.x) delete L[id];
  else if (!r || !r.m) L[id] = { v: before ? 0 : 1, m: 1, t: Date.now() };
  else if (r.v) L[id] = { v: 0, m: 1, t: Date.now() };
  else delete L[id];
  settle(id, d, before); gymSync(id, d);
}
function hExcuse(id, d, why) { const h = X().habits[id]; if (!h) return; const L = (X().hlog[d] ||= {}), before = hState(Object.assign({ id }, h), d).done; if (why) L[id] = { x: why, t: Date.now() }; else delete L[id]; settle(id, d, before); }
const PRESET = [
  { name: '💪 Gym / Workout', tr: 'gym', side: 'og', kind: 'auto', src: 'gym', min: 1, days: [1, 2, 3, 4, 5, 6] },
  { name: '📗 Storybook Reading', tr: 'read', side: 'og', kind: 'auto', src: 'read', min: 10 },
  { name: '✍️ Writing', tr: 'write', side: 'og', kind: 'auto', src: 'write', min: 200 },
  { name: '🥗 Healthy Eating', tr: 'life', side: 'og', kind: 'manual' },
  { name: '💧 Drink Enough Water', tr: 'life', side: 'og', kind: 'manual' },
  { name: '⚡🚫 No Energy Drink', tr: 'life', side: 'og', kind: 'inverse' },
  { name: '💊 Medication', tr: 'life', side: 'og', kind: 'manual' },
  { name: '📓 Goal Journaling', tr: 'life', side: 'og', kind: 'manual' },
  { name: '📖 UNI Revision', tr: 'uni', side: 'uni', kind: 'auto', src: 'revision', min: 15 },
  { name: '✏️ Assignments', tr: 'uni', side: 'uni', kind: 'manual' }];
const SPLIT0 = { 1: 'Chest + Shoulders + Triceps', 2: 'Back + Rear Delt + Biceps', 3: 'Leg + Abs + Cardio', 4: 'Chest + Shoulders + Triceps', 5: 'Back + Rear Delt + Biceps', 6: 'Leg + Abs + Cardio', 0: 'Rest Day' };
const split = () => (G().split ||= Object.assign({}, SPLIT0));
const gymTask = d => tasks().find(t => t.gym && t.due === d);
const gymLine = d => { const s = split()[wd(d)]; if (!s) return ''; const rest = /rest/i.test(s), gt = gymTask(d), did = metric('gym', d) > 0;
  return `<div class="gymline${rest ? ' rest' : ''}"><span>💪 ${esc(s)}</span>${rest ? '' : did ? '<b class="gyok">✓ trained</b>' : gt ? '<b class="gyok">✓ in the plan</b>' : `<button class="btn sm go" data-gymadd="${d}">＋ Add to plan</button>`}</div>`; };
document.addEventListener('click', e => { const b = e.target.closest('[data-gymadd]'); if (!b) return; const d = b.dataset.gymadd, s = split()[wd(d)]; if (!s || gymTask(d)) return; addTask({ title: '💪 ' + s, side: 'og', tr: 'gym', due: d, gym: 1 }); LW.toast('Added to ' + (d === today() ? 'today' : d === addDays(today(), 1) ? 'tomorrow' : nice(d))); refresh(); if (O.onOp('plan')) paintPlan(); });

let HM = null;   // month shown on the habits page
O.page('oghabits', 'Habits', 'Your monthly tracker, without the Excel. Auto habits tick themselves from what you actually do. Tap a cell: ✓ → ✗ → automatic. Long-press (or right-click) to excuse a day: it never breaks a streak.', body => {
  const now = new Date(); if (!HM) HM = { y: now.getFullYear(), m: now.getMonth() };
  const hs = habitsFor(today(), side() === 'og' ? 'og' : null).filter(h => side() === 'og' ? hSide(h) === 'og' : true);
  const n = new Date(HM.y, HM.m + 1, 0).getDate(), days = Array.from({ length: n }, (_, i) => dk(new Date(HM.y, HM.m, i + 1, 12)));
  evalAuto(today());
  const cell = (h, d) => { if (d > today() || (h.from && d < h.from)) return `<span class="hm fut"></span>`; const st = hState(h, d); const c = st.excused ? 'ex' : !st.sched ? 'off' : st.done ? (st.auto ? 'au' : 'ok') : d < today() ? 'no' : 'td';
    return `<button class="hm ${c}${d === today() ? ' now' : ''}" data-hm="${h.id}" data-d="${d}" title="${nice(d)}${st.auto ? ` · ${st.v} ${UNIT[h.src]}` : ''}${st.excused ? ' · excused: ' + st.excused : ''}">${st.excused ? ({ sick: '🩹', travel: '✈', rest: '🛌' }[st.excused] || '·') : !st.sched ? '–' : st.done ? '✓' : d < today() ? '✗' : ''}</button>`; };
  const pct = h => { let w = 0, g = 0; days.filter(d => d <= today() && (!h.from || d >= h.from)).forEach(d => { const st = hState(h, d); if (st.sched && !st.excused) { w++; if (st.done) g++; } }); return w ? Math.round(g / w * 100) : 0; };
  const dayPct = d => { const xs = hs.filter(h => !h.from || d >= h.from).map(h => hState(h, d)).filter(s => s.sched && !s.excused); return xs.length ? Math.round(xs.filter(s => s.done).length / xs.length * 100) : 0; };
  body.innerHTML = `<div class="box hmbox"><div class="calh"><button class="btn sm" data-hmm="-1">◀</button><b>${MON[HM.m]} ${HM.y}</b><button class="btn sm" data-hmm="1">▶</button><span class="sp"></span><button class="btn sm" id="hmXl">⬇ Excel</button></div>
    <div class="hmscroll"><table class="hmt"><thead><tr><th class="hn">Habit</th>${days.map(d => `<th class="${d === today() ? 'now' : ''}${wd(d) === 0 ? ' sun' : ''}">${DOW[wd(d)][0]}<br>${+d.slice(8)}</th>`).join('')}<th>🔥</th><th>%</th></tr></thead>
    <tbody>${hs.map(h => `<tr><th class="hn"><button class="hname" data-hed="${h.id}" title="Edit or delete">${esc(h.name)} <i class="hed">✎</i></button><small>${h.kind === 'auto' ? `⚙ auto · ≥${h.min || 1} ${UNIT[h.src] || ''}` : h.kind === 'inverse' ? '⛔ untick if you slip' : 'tap to tick'}${h.days && h.days.length && h.days.length < 7 ? ' · ' + h.days.map(i => DOW[i][0]).join('') : ''}</small></th>${days.map(d => `<td>${cell(h, d)}</td>`).join('')}<td class="st">${hStreak(h)}</td><td class="st">${pct(h)}%</td></tr>`).join('')}
    <tr class="prog"><th class="hn">Progress</th>${days.map(d => `<td>${d <= today() ? `<i style="--p:${dayPct(d)}%"></i>` : ''}</td>`).join('')}<td></td><td></td></tr></tbody></table></div>
    <p class="mut hmkey">✓ done · <span class="k au">✓</span> ticked automatically · ✗ missed · – not scheduled (e.g. gym rest day) · 🩹✈🛌 excused, streak safe</p></div>
    <div class="opgrid"><div class="box"><h3>ADD A HABIT</h3><p class="mut" style="margin:0 0 8px">To rename, change or delete one: tap its name in the table (✎).</p><input class="inp" id="hmN" placeholder="e.g. 🧘 Stretch 10 min" maxlength="60"><div class="row2"><select class="sel" id="hmK"><option value="manual">Tap to tick</option><option value="auto">Ticks itself</option><option value="inverse">"No…" habit (✓ unless you slip)</option></select><select class="sel" id="hmS">${Object.entries(SRCS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div><div class="row2"><label class="mut">at least <input class="inp" id="hmMin" type="number" value="1" min="1" style="width:80px;display:inline-block;margin:0"></label><select class="sel" id="hmSide"><option value="og">☣ OFF-GRID</option><option value="uni">🟣 UNI</option></select></div><button class="btn go" id="hmAdd" style="width:100%;margin-top:8px">＋ Add habit</button></div>
    <div class="box"><h3>WEEKLY GYM SPLIT</h3>${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="splitrow"><b>${DOW[i]}</b><input class="inp" data-split="${i}" value="${esc(split()[i] || '')}" placeholder="Rest Day"></label>`).join('')}<p class="mut">"Rest" days don't count against the gym habit.</p></div></div>`;
  body.querySelector('#hmXl').onclick = () => LW.ogx && LW.ogx.excel(HM.y, HM.m);
  const pre = null; if (pre) pre.onclick = () => { PRESET.forEach((p, i) => { X().habits[O.uid()] = Object.assign({ t: Date.now(), t0: Date.now() + i, ord: i, from: today() }, p); }); LW.save(); sfx('deploy'); LW.toast('10 habits imported (No Social Media left out for the holidays)'); O.PAGES.oghabits.r(body); };
  body.querySelector('#hmK').onchange = e => { body.querySelector('#hmS').hidden = e.target.value !== 'auto'; body.querySelector('#hmMin').parentElement.hidden = e.target.value !== 'auto'; }; body.querySelector('#hmK').dispatchEvent(new Event('change'));
  body.querySelector('#hmAdd').onclick = () => { const name = body.querySelector('#hmN').value.trim(); if (!name) return; const k = body.querySelector('#hmK').value, src = body.querySelector('#hmS').value, sd = body.querySelector('#hmSide').value;
    X().habits[O.uid()] = { name, kind: k, src: k === 'auto' ? src : null, min: +body.querySelector('#hmMin').value || 1, side: sd, tr: sd === 'uni' ? 'uni' : { gym: 'gym', read: 'read', write: 'write' }[src] || 'life', t: Date.now(), t0: Date.now(), ord: 99, from: today() }; LW.save(); O.PAGES.oghabits.r(body); };
  body.querySelectorAll('[data-split]').forEach(i => i.onchange = () => { split()[i.dataset.split] = i.value.trim() || 'Rest Day'; G().t = Date.now(); LW.save(); });
  const sc = body.querySelector('.hmscroll'), nw = sc.querySelector('th.now'); if (nw) sc.scrollLeft = nw.offsetLeft - sc.clientWidth / 2;
});
document.addEventListener('click', e => {
  const m = e.target.closest('[data-hmm]'); if (m) { HM.m += +m.dataset.hmm; if (HM.m < 0) { HM.m = 11; HM.y--; } if (HM.m > 11) { HM.m = 0; HM.y++; } O.PAGES.oghabits.r($('#opBody')); return; }
  const c = e.target.closest('[data-hm]'); if (c) { hTap(c.dataset.hm, c.dataset.d); return; }
  const q = e.target.closest('[data-hq2]'); if (q) { hTap(q.dataset.hq2, today()); return; }
  const ed = e.target.closest('[data-hed]'); if (ed) { editHabit(ed.dataset.hed); return; }
  const ex = e.target.closest('[data-hx]'); if (ex) { hExcuse(ex.dataset.hx, ex.dataset.d, ex.dataset.w || null); $$('.hxmenu').forEach(x => x.remove()); return; }
  if (!e.target.closest('.hxmenu')) $$('.hxmenu').forEach(x => x.remove());
});
// excuse menu: long-press on phone, right-click on laptop
let lpT = 0;
const excuseMenu = (el, x, y) => { $$('.hxmenu').forEach(m => m.remove()); const id = el.dataset.hm || el.dataset.hq2, d = el.dataset.d || today(); const m = document.createElement('div'); m.className = 'hxmenu'; m.style.left = Math.min(x, innerWidth - 220) + 'px'; m.style.top = Math.min(y, innerHeight - 200) + 'px';
  m.innerHTML = `<small>${nice(d)} · excuse (streak safe)</small>${[['sick', '🩹 Sick'], ['travel', '✈ Travel'], ['rest', '🛌 Rest day']].map(([k, l]) => `<button data-hx="${id}" data-d="${d}" data-w="${k}">${l}</button>`).join('')}<button data-hx="${id}" data-d="${d}">↺ Clear</button>`; document.body.append(m); sfx('popup'); };
document.addEventListener('contextmenu', e => { const c = e.target.closest('[data-hm],[data-hq2]'); if (c) { e.preventDefault(); excuseMenu(c, e.clientX, e.clientY); } });
document.addEventListener('touchstart', e => { const c = e.target.closest('[data-hm],[data-hq2]'); if (!c) return; const t = e.touches[0]; lpT = setTimeout(() => { excuseMenu(c, t.clientX, t.clientY); c.dataset.lp = '1'; setTimeout(() => delete c.dataset.lp, 600); }, 520); }, { passive: true });
['touchend', 'touchmove'].forEach(ev => document.addEventListener(ev, () => clearTimeout(lpT), { passive: true }));
document.addEventListener('click', e => { const c = e.target.closest('[data-lp]'); if (c) { e.stopPropagation(); e.preventDefault(); } }, true);
function editHabit(id) {
  const h = X().habits[id]; if (!h) return; const m = document.createElement('div'); m.className = 'lkmodal';
  m.innerHTML = `<div class="lkbox" style="max-width:460px;width:100%;text-align:left"><h3>EDIT HABIT</h3><input class="inp" id="heN" value="${esc(h.name)}"><div class="row2"><select class="sel" id="heK">${[['manual', 'Tap to tick'], ['auto', 'Ticks itself'], ['inverse', '"No…" habit']].map(([k, l]) => `<option value="${k}"${(h.kind || 'manual') === k ? ' selected' : ''}>${l}</option>`).join('')}</select><select class="sel" id="heS">${Object.entries(SRCS).map(([k, v]) => `<option value="${k}"${h.src === k ? ' selected' : ''}>${v}</option>`).join('')}</select></div>
    <label class="mut">Auto threshold: at least <input class="inp" id="heMin" type="number" value="${h.min || 1}" style="width:90px;display:inline-block;margin:0"></label><p class="mut" style="margin:8px 0 4px">Days it's expected:</p><div class="chips" id="heD">${DOW.map((d, i) => `<button class="chip${!h.days || !h.days.length || h.days.includes(i) ? ' on' : ''}" data-i="${i}">${d}</button>`).join('')}</div>
    <div class="row2" style="margin-top:12px"><button class="btn go" id="heOk" style="flex:1">Save</button><button class="btn" id="heNo">Cancel</button><button class="btn red" id="heDel">Delete</button></div></div>`;
  document.body.append(m); m.querySelector('#heD').onclick = e => { const b = e.target.closest('[data-i]'); if (b) b.classList.toggle('on'); };
  m.querySelector('#heNo').onclick = () => m.remove();
  m.querySelector('#heDel').onclick = e => { if (e.target.dataset.arm !== '1') { e.target.dataset.arm = '1'; e.target.textContent = 'Sure?'; return; } X().habits[id] = { del: 1, t: Date.now() }; LW.save(); m.remove(); refresh(); };
  m.querySelector('#heOk').onclick = () => { h.name = m.querySelector('#heN').value.trim() || h.name; h.kind = m.querySelector('#heK').value; h.src = h.kind === 'auto' ? m.querySelector('#heS').value : null; h.min = +m.querySelector('#heMin').value || 1; const ds = [...m.querySelectorAll('#heD .on')].map(b => +b.dataset.i); h.days = ds.length === 7 ? [] : ds; h.t = Date.now(); LW.save(); m.remove(); evalAuto(today()); refresh(); };
}

// =====================================================================
// 5. OFF-GRID BASE (home)
// =====================================================================
const cur = () => O.live(X().books || {}).map(([id, b]) => Object.assign({ id }, b)).filter(b => !b.done).sort((a, b) => (b.t || 0) - (a.t || 0))[0];
function readPlan(b) { if (!b || !b.total) return null; const left = b.total - (b.furthest || 0), wk = O.daysBack(7).reduce((a, d) => a + O.sessOn(d, s => s.src === 'book').reduce((x, s) => x + (s.pages || 0), 0), 0) / 7; const per = Math.max(1, Math.round(wk)) || 20, eta = addDays(today(), Math.ceil(left / per)); return { left, per, eta }; }
function vac() { return (G().vac ||= { end: '', goals: [] }); }
function goalProgress(g) {
  const since = g.from || today(), ds = []; for (let d = since; d <= today(); d = addDays(d, 1)) ds.push(d);
  if (g.k === 'books') return O.live(X().books || {}).filter(([, b]) => b.done && dk(new Date(b.done)) >= since).length;
  if (g.k === 'words') return ds.reduce((a, d) => a + metric('write', d), 0);
  if (g.k === 'gym') return ds.reduce((a, d) => a + (metric('gym', d) ? 1 : 0), 0);
  if (g.k === 'pages') return ds.reduce((a, d) => a + metric('read', d), 0);
  if (g.k === 'builds') return O.live(X().shop || {}).filter(([, p]) => p.stage === 'working' && (p.doneAt || 0) >= new Date(since + 'T00:00').getTime()).length;
  return 0;
}
let heroStop = null;
O.page('oghome', 'OFF-GRID', '', body => {
  if (heroStop) heroStop(); evalAuto(today());
  const T = today(), ts = tasksOn(T, 'og'), tu = tasksOn(T, 'uni'), hs = habitsFor(T, 'og').filter(h => sched(h, T)), integ = integrity(), b = cur(), rp = readPlan(b), V = vac(), low = local.get('lw-lowe-' + T) === '1';
  const wordsT = metric('write', T), wGoal = +(X().inkGoal || 500), proj = O.live(X().shop || {}).map(([id, p]) => Object.assign({ id }, p)).filter(p => p.stage !== 'working' && p.stage !== 'idea' && !p.archived).sort((a, c) => (c.u || c.t || 0) - (a.u || a.t || 0))[0];
  const left = V.end ? Math.ceil((new Date(V.end + 'T00:00') - new Date(T + 'T00:00')) / 864e5) : null;
  const list = low ? ts.filter(t => t.easy || /\b(read|walk|water|plan|tidy|clean)\b/i.test(t.title)) : ts;
  body.innerHTML = `<div class="oghero"><canvas id="ogWolf"></canvas><div class="ogh-t"><small>${esc(DOWL[wd(T)].toUpperCase())} · ${nice(T).toUpperCase()}${left != null ? ` · UNI RESTARTS IN ${left}D` : ''}</small><h1 class="glitch" data-t="OFF-GRID">OFF-GRID</h1><div class="integ"><span>SYSTEM INTEGRITY</span><b>${integ}%</b><i style="--p:${integ}%"></i></div><p class="mut">${rotMsg(integ, hs, T)}</p>${contractHTML(T)}</div></div>
  <div id="ogDeb">${LW.life && LW.life.debriefCard ? LW.life.debriefCard() : ''}</div>
  <div class="denh"><b>THE DEN</b><small>every part of your break, one wheel · tap a segment</small></div><div id="ogDen"></div>
  <div class="row2 ogfoot"><button class="btn sm" data-ogo="drop">◆ Dead drop</button><button class="btn sm" data-ogo="ogwrap">📼 Week wrapped</button><button class="btn sm" data-ogo="ognotify">🔔 Notifications</button><button class="btn sm" data-ogside="uni">🟣 Back to UNI</button></div>`;
  // down in the Underworld the hero becomes the Gate and its five rivers
  const cv = $('#ogWolf'); if (cv) heroStop = (uwTheme() && LW.uw && LW.uw.gate) ? LW.uw.gate(cv) : binaryWolf(cv, { scale: 0.86 });
  if (LW.den) LW.den.render($('#ogDen'));
});
document.addEventListener('click', e => { const o = e.target.closest('[data-ogo]'); if (o) { O.open(o.dataset.ogo); return; } const s = e.target.closest('[data-ogside]'); if (s) setSide(s.dataset.ogside, true); });
function vacSetup() {
  const V = vac(), m = document.createElement('div'); m.className = 'lkmodal'; const K = [['books', 'Books finished'], ['pages', 'Pages read'], ['words', 'Words written'], ['gym', 'Gym sessions'], ['builds', 'Builds working']];
  m.innerHTML = `<div class="lkbox" style="max-width:480px;width:100%;text-align:left"><h3>VACATION GOALS</h3><label class="mut">Uni restarts on</label><input class="inp" type="date" id="vEnd" value="${V.end || ''}">${K.map(([k, l]) => { const g = V.goals.find(x => x.k === k); return `<label class="vgrow"><span>${l}</span><input class="inp" type="number" min="0" data-vk="${k}" value="${g ? g.n : ''}" placeholder="—"></label>`; }).join('')}<p class="mut">Counted from today.</p><div class="row2"><button class="btn go" id="vOk" style="flex:1">Save</button><button class="btn" id="vNo">Cancel</button></div></div>`;
  document.body.append(m); m.querySelector('#vNo').onclick = () => m.remove();
  m.querySelector('#vOk').onclick = () => { V.end = m.querySelector('#vEnd').value; V.goals = [...m.querySelectorAll('[data-vk]')].filter(i => +i.value > 0).map(i => { const old = V.goals.find(g => g.k === i.dataset.vk); return { k: i.dataset.vk, n: +i.value, label: K.find(x => x[0] === i.dataset.vk)[1], from: old ? old.from : today() }; }); G().t = Date.now(); LW.save(); m.remove(); refresh(); };
}

// =====================================================================
// 6. PLAN TOMORROW (9 PM) and the MORNING BRIEFING (6 AM)
// =====================================================================
function planTomorrow() {
  const T = today(), N = addDays(T, 1); $$('.ogsheet').forEach(x => x.remove());
  const done = tasksOn(T).filter(t => isDone(t, T)).length, all = tasksOn(T).length, hs = habitsFor(T, 'og').filter(h => sched(h, T)), hd = hs.filter(h => hState(h, T).done).length;
  const el = document.createElement('div'); el.className = 'ogsheet';
  el.innerHTML = `<div class="ogsh"><div class="ogshh"><b>🌙 PLAN TOMORROW · ${nice(N)}</b><button class="btn sm" id="ptX">✕</button></div>
    <div class="ogshb"><div class="ptrecap"><div><b>${done}/${all}</b><small>tasks today</small></div><div><b>${hd}/${hs.length}</b><small>habits</small></div><div><b>${integrity()}%</b><small>integrity</small></div></div>
    ${gymLine(N)}<h4>TOMORROW</h4><div id="ptList"></div><h4>ADD</h4><div id="ptQa"></div>
    <h4>FROM YOUR BACKLOG & LEFTOVERS</h4><div id="ptBack"></div><button class="btn go" id="ptOk" style="width:100%;margin-top:12px">Locked in · goodnight</button></div></div>`;
  document.body.append(el); sfx('popup'); local.set('lw-planned', T);
  const paint = () => { el.querySelector('#ptList').innerHTML = tasksOn(N).map(t => taskRow(t, N)).join('') || '<p class="mut">Empty. Add the first thing below.</p>';
    const left = tasks().filter(t => (!t.rep || t.rep.k === 'none') && !t.done && (!t.due || t.due <= T)); el.querySelector('#ptBack').innerHTML = left.map(t => `<button class="ptchip s-${t.side}" data-ptmv="${t.id}">＋ ${esc(clip(t.title, 40))}</button>`).join('') || '<p class="mut">Nothing left over. Clean.</p>'; };
  quickAdd(el.querySelector('#ptQa'), { date: N, ph: 'What has to happen tomorrow?', onAdd: paint }); paint();
  el.onclick = e => { const mv = e.target.closest('[data-ptmv]'); if (mv) { const t = X().tasks[mv.dataset.ptmv]; t.due = N; t.t = Date.now(); LW.save(); sfx('tick'); paint(); } };
  el.querySelector('#ptX').onclick = () => el.remove(); el.querySelector('#ptOk').onclick = () => { el.remove(); sfx('granted'); LW.toast('Tomorrow is planned. Sleep well, Sir.'); refresh(); };
}
function briefing(force) {
  const T = today(); const hr = new Date().getHours(); if (!force && (local.get('lw-brief') === T || hr < 5 || hr >= 12)) return;
  local.set('lw-brief', T); const ts = tasksOn(T), hs = habitsFor(T, side() === 'og' ? 'og' : null).filter(h => sched(h, T)), b = cur(), rp = readPlan(b);
  const el = document.createElement('div'); el.className = 'ogbrief';
  el.innerHTML = `<div class="obb"><canvas id="obWolf"></canvas><small>${DOWL[wd(T)].toUpperCase()} · ${nice(T).toUpperCase()} · ${hr < 12 ? 'MORNING ' : ''}BRIEFING</small><h2>Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, Sir.</h2>
    <ul>${split()[wd(T)] ? `<li>💪 <b>${esc(split()[wd(T)])}</b></li>` : ''}${ts.slice(0, 6).map(t => `<li>${t.side === 'uni' ? '🟣' : '☣'} ${esc(t.title)}${t.time ? ' · ' + t.time : ''}</li>`).join('')}${ts.length > 6 ? `<li class="mut">+${ts.length - 6} more</li>` : ''}${rp ? `<li>📗 ${rp.per} pages of ${esc(clip(b.title, 30))}</li>` : ''}${hs.length ? `<li>✅ ${hs.length} habits to keep</li>` : ''}</ul>
    <button class="btn go" id="obGo" style="width:100%">Let's go</button></div>`;
  document.body.append(el); const cv = el.querySelector('#obWolf'); setTimeout(() => cv && binaryWolf(cv, { scale: 0.9, traces: 6 }), 30);
  el.querySelector('#obGo').onclick = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); sfx('granted'); };
}
// open the right thing from a notification tap (#plan-tomorrow / #brief)
function hashAction() { const h = location.hash; if (h === '#plan-tomorrow') { history.replaceState(null, '', location.pathname); setTimeout(planTomorrow, 400); } if (h === '#brief') { history.replaceState(null, '', location.pathname); setTimeout(() => briefing(true), 400); } if (h === '#offgrid') { history.replaceState(null, '', location.pathname); setSide('og'); } }
addEventListener('hashchange', hashAction);
setInterval(() => { const n = new Date(); if (n.getHours() === 21 && local.get('lw-planned') !== today() && !document.hidden && !$('.ogsheet') && !$('#hackQ') && !$('#ghost') && !(LW.lockin && LW.lockin.active)) { local.set('lw-planned', today()); planTomorrow(); } }, 60e3);

// =====================================================================
// boot + refresh
// =====================================================================
setInterval(() => { if (side() === 'og' && !document.hidden) { try { payContract(today()); purgeCheck(); } catch (e) {} } }, 10000);
// midnight while the app is open: move everything to the new day (otherwise ticks land on yesterday)
let DAY = today();
setInterval(() => { const T = today(); if (T === DAY) return; const old = DAY; DAY = T;
  try { if (CAL.sel === old) { CAL.sel = T; const d = new Date(); CAL.y = d.getFullYear(); CAL.m = d.getMonth(); } evalAuto(old); evalAuto(T); } catch (e) {}
  refresh(); if (O.onOp('oghome') && LW.den) LW.den.redraw(); }, 30000);
function refresh() { try { payContract(today()); purgeCheck(); } catch (e) {} rot(); if (O.onOp('oghome')) O.PAGES.oghome.r($('#opBody')); else if (O.onOp('plan')) paintPlan(); else if (O.onOp('oghabits')) O.PAGES.oghabits.r($('#opBody')); const pt = $('.ogsheet #ptList'); if (pt) { const N = addDays(today(), 1); pt.innerHTML = tasksOn(N).map(t => taskRow(t, N)).join(''); } }
function seedHabits() { const g = G(); if (g.hpre) return; if (!O.live(X().habits).length) { PRESET.forEach((p, i) => { X().habits[O.uid()] = Object.assign({ t: Date.now(), t0: Date.now() + i, ord: i, from: today() }, p); }); } g.hpre = 1; g.t = Date.now(); LW.save(); }
// two devices can each create the same habits before they sync: merge copies with the same name into one
function dedupeHabits() {
  const all = O.live(X().habits).map(([id, h]) => Object.assign({ id }, h)), key = h => (h.side || '') + '|' + String(h.name || '').toLowerCase().replace(/\s+/g, ' ').trim(), groups = {};
  all.forEach(h => (groups[key(h)] ||= []).push(h)); let n = 0;
  Object.values(groups).filter(g => g.length > 1).forEach(g => {
    g.sort((a, b) => (a.from || '9999') < (b.from || '9999') ? -1 : (a.from || '9999') > (b.from || '9999') ? 1 : (a.t0 || a.t || 0) - (b.t0 || b.t || 0) || (a.id < b.id ? -1 : 1));
    const keep = g[0];
    g.slice(1).forEach(d => { Object.keys(X().hlog).forEach(day => { const L = X().hlog[day]; if (L && L[d.id] && !L[keep.id]) L[keep.id] = L[d.id]; }); X().habits[d.id] = { del: 1, t: Date.now() }; n++; });
  });
  if (n) { LW.save(); refresh(); } return n;
}
setInterval(() => { try { dedupeHabits(); } catch (e) {} }, 30000);
function seedWhenSynced(n = 0) { if (!(LW.sync && LW.sync.on())) { seedHabits(); dedupeHabits(); return; } const t = ($('#netTxt') || {}).textContent || ''; if (/synced/i.test(t)) { seedHabits(); dedupeHabits(); return; } if (n < 40) setTimeout(() => seedWhenSynced(n + 1), 1000); }
LW.on('ready', () => { setTimeout(seedWhenSynced, 1500); rail(); rot(); evalAuto(today()); if (side() === 'og') { document.documentElement.classList.add('og'); setTimeout(() => { if (!location.hash) O.open('oghome'); }, 50); } hashAction(); setTimeout(() => briefing(false), 1500); });
addEventListener('lw-synced', e => { evalAuto(today()); rot();
  // new data arrived from another device: redraw the open page so nothing keeps editing the old copy (not while you're typing)
  if (!(e.detail && e.detail.changed) || document.querySelector('.lkmodal,.ogsheet,.ddsheet,.sprint,.cview,.cbquick')) return;
  const a = document.activeElement; if (a && a.matches && a.matches('input,textarea,select,[contenteditable]')) return;
  const cur = O.CUR && O.CUR.id; if (cur && cur !== 'oghome' && O.PAGES[cur] && $('#opBody')) { const sy = scrollY; try { O.PAGES[cur].r($('#opBody')); scrollTo(0, sy); } catch (err) {} } });
setInterval(() => { evalAuto(today()); rot(); }, 60e3);
LW.og = { dedupeHabits, logGym, askGym, gymHabit, toggle, hTap, vacSetup, goalProgress, gymLine, taskRow,  side, setSide, tasksOn, isDone, habitsFor, hState, metric, integrity, split, planTomorrow, briefing, vac, readPlan, cur, addDays, nice, DOWL, wd, evalAuto, refresh, binaryWolf, addTask, quickAdd };
}

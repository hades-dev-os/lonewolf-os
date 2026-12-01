// LONEWOLF OS · HUB (v3.0): every signed-in device joins one live channel on your own Supabase.
// Live sync (~1 s), device codenames, presence ("open on…"), ping, send-my-screen, and Lock-in across screens.
// Works with 1 device or any number. Each device stays independent: it only changes screen when you ask.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, esc = s => LW.esc(s), X = () => O.X(), sfx = n => window.SFX && SFX.play(n);
const DEV = LW.dev;
const NAMES = ['SPECTRE', 'WRAITH', 'RONIN', 'NOMAD', 'PHANTOM', 'CIPHER', 'VECTOR', 'OBSIDIAN', 'ECHO', 'ONYX', 'VIPER', 'NEXUS', 'ORACLE', 'RAVEN', 'KODIAK', 'TITAN', 'SHADE', 'GHOST', 'MIRAGE', 'STATIC', 'REAPER', 'SABLE', 'ZERO', 'HALCYON', 'JACKAL', 'VANTA'];
const KIND = (() => { const ua = navigator.userAgent; if (/iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet'; if (/Mobi|Android|iPhone/i.test(ua)) return 'phone'; return 'laptop'; })();
const KICON = { laptop: '<svg viewBox="0 0 24 24"><path d="M4 5h16v10H4z M2 19h20"/></svg>', tablet: '<svg viewBox="0 0 24 24"><path d="M5 2.5h14v19H5z M11 18.5h2"/></svg>', phone: '<svg viewBox="0 0 24 24"><path d="M7 2.5h10v19H7z M11 18.5h2"/></svg>' };
const VNAME = { home: 'Home', net: 'Network', intel: 'Intel', burner: 'Burner', blackbook: 'Workbench · drill', terminal: 'Workbench', log: 'Breach log', forge: 'Forge', rig: 'Rig', op: '' };
const ago = t => { if (!t) return 'never'; const m = Math.round((Date.now() - t) / 60e3); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };

// ---------- this device's identity (synced registry) ----------
function me() {
  const d = X().devs;
  if (!d[DEV] || d[DEV].del) {
    const used = new Set(Object.values(d).filter(v => !v.del).map(v => v.name));
    const free = NAMES.filter(n => !used.has(n));
    d[DEV] = { name: free[Math.random() * free.length | 0] || 'NODE-' + DEV.slice(-3).toUpperCase(), kind: KIND, t: Date.now(), last: Date.now() };
    LW.save(true);
  }
  return d[DEV];
}
const devs = () => O.live(X().devs).map(([id, v]) => Object.assign({ id }, v));

// ---------- where this device is right now ----------
function locNow() {
  const v = $('.view.on'), view = v ? v.id.slice(2) : '';
  const mod = LW.MOD || null; let detail = '', label = VNAME[view] || view, nav = { view, mod: mod && mod.id };
  if (view === 'intel') { let l = null; try { l = JSON.parse(localStorage.getItem('lw-lastnode') || 'null'); } catch (e) {} const code = ($('#nodeCard .code') || {}).textContent || ''; detail = (mod ? mod.id : '') + ':' + code; label = `Intel · ${code}`; if (l) nav.node = l.id; }
  else if (view === 'op') { const c = O.CUR; const a = c && c.arg; detail = c ? c.id + (typeof a === 'string' ? ':' + a : a && (a.practice || a.sim || a.doc) ? ':' + (a.practice || a.sim || a.doc) : '') : ''; label = ($('#opTitle') || {}).textContent || 'Tool'; nav.op = c ? { id: c.id, arg: a } : null; }
  else if (['burner', 'blackbook', 'terminal', 'log'].includes(view)) { detail = mod ? mod.id : ''; label = `${VNAME[view]} · ${mod ? mod.code : ''}`; }
  const content = ['intel', 'op', 'burner', 'blackbook', 'terminal'].includes(view);
  return { view, label, key: content ? view + '|' + detail : '', nav };
}

// ---------- live channel ----------
let ch = null, online = false, peers = {}, connecting = false, lastLoc = '', dirty = false, promptedFor = 0, prevNav = { view: 'home' };
async function connect() {
  if (ch || connecting || !LW.sync || !LW.sync.on() || !navigator.onLine || document.hidden) return;
  connecting = true;
  try {
    const c = await LW.sync.client(); if (!c) return;
    const { data } = await c.auth.getSession(); const u = data && data.session && data.session.user; if (!u) return;
    ch = c.channel('lw-hub-' + u.id, { config: { broadcast: { self: false }, presence: { key: DEV } } });
    ch.on('presence', { event: 'sync' }, onPresence)
      .on('broadcast', { event: 'hub' }, ({ payload }) => onMsg(payload || {}))
      .subscribe(async status => {
        if (status === 'SUBSCRIBED') { online = true; await track(); paint(); }
        else if (['CLOSED', 'CHANNEL_ERROR', 'TIMED_OUT'].includes(status)) { online = false; peers = {}; LW.sync.fast = false; const old = ch; ch = null; try { old && old.unsubscribe(); } catch (e) {} paint(); if (!document.hidden) setTimeout(connect, 6000); }
      });
  } catch (e) { ch = null; } finally { connecting = false; }
}
async function track() { if (!ch || !online) return; const m = me(), loc = locNow(); lastLoc = JSON.stringify(loc); try { await ch.track({ dev: DEV, name: m.name, kind: m.kind, loc, lk: LW.lockin && LW.lockin.state, t: Date.now() }); } catch (e) {} }
function send(p) { if (!ch || !online) return false; try { ch.send({ type: 'broadcast', event: 'hub', payload: Object.assign({ from: DEV }, p) }); return true; } catch (e) { return false; } }
function onPresence() {
  const st = ch ? ch.presenceState() : {}; peers = {};
  Object.entries(st).forEach(([k, arr]) => { if (k !== DEV && arr && arr.length) peers[k] = arr[arr.length - 1]; });
  LW.sync.fast = Object.keys(peers).length > 0;
  // keep the shared registry in step with what's actually online
  Object.values(peers).forEach(p => { const d = X().devs[p.dev]; if (!d) X().devs[p.dev] = { name: p.name, kind: p.kind, t: Date.now(), last: Date.now() }; });
  // a Lock-in is running on another screen and you haven't answered yet
  const host = Object.values(peers).find(p => p.lk && !p.lk.linked && (!p.lk.end || p.lk.end > Date.now()));
  if (host && !(LW.lockin && LW.lockin.active) && !JOIN && promptedFor !== host.lk.t0) offerJoin(host);
  if (JOIN && !Object.values(peers).some(p => p.dev === JOIN.host && p.lk && p.lk.t0 === JOIN.lk.t0)) setTimeout(() => { if (JOIN && !Object.values(peers).some(p => p.dev === JOIN.host)) leaveJoin('host offline'); }, 8000);
  paint();
}
let syncT = 0;
function onMsg(p) {
  if (p.to && p.to !== DEV) return;
  if (p.t === 'dirty') { clearTimeout(syncT); syncT = setTimeout(() => LW.sync.now(), 350); return; }
  if (p.t === 'ping') return flash(p.why === 'dup' ? 'ALREADY OPEN HERE' : 'PING', p.fromName);
  if (p.t === 'goto') return goTo(p.nav, p.fromName);
  if (p.t === 'lk') return onLock(p);
  if (p.t === 'clap') return LW.ghost && LW.ghost.peerClap(p.from);
  if (p.t === 'lkend' && LW.lockin && LW.lockin.active) LW.lockin.stop();
}
// push on real changes: after this device saves something and the sync lands, tell the others to pull
LW.on('save', () => { dirty = true; });
addEventListener('lw-synced', () => { if (dirty && Object.keys(peers).length) send({ t: 'dirty' }); dirty = false; });

// where am I? update presence + "already open there" ping (content screens only)
setInterval(() => {
  const l0 = locNow(); if (!(l0.view === 'op' && l0.nav.op && l0.nav.op.id === 'hub')) prevNav = l0.nav;   // remember the last real screen
  if (!online || document.hidden) return;
  const loc = l0, s = JSON.stringify(loc);
  if (s === lastLoc) return;
  lastLoc = s; track();
  if (loc.key) Object.values(peers).forEach(p => { if (p.loc && p.loc.key === loc.key) send({ t: 'ping', to: p.dev, why: 'dup', fromName: me().name }); });
}, 1000);
// closing / hiding a device: it leaves the hub (its "open here" clears) after the final sync
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { const m = me(); m.last = Date.now(); LW.save(true); if (ch && online) { try { ch.untrack(); } catch (e) {} } }
  else { if (ch && online) track(); else connect(); }
});
addEventListener('pagehide', () => { try { ch && ch.unsubscribe(); } catch (e) {} });
addEventListener('online', () => setTimeout(connect, 1500));
addEventListener('lw-synced', () => { if (!ch) connect(); LW.fillModSel && LW.fillModSel(); });

// ---------- ping flash + send-to-device ----------
function flash(what, from) {
  sfx('ping');
  const f = document.createElement('div'); f.className = 'hubflash';
  f.innerHTML = `<div><small>${esc(what)}${from ? ' · from ' + esc(from) : ''}</small><b>${esc(me().name)}</b></div>`;
  document.body.append(f); setTimeout(() => f.classList.add('out'), 1400); setTimeout(() => f.remove(), 1900);
  if (navigator.vibrate) try { navigator.vibrate([60, 60, 60]); } catch (e) {}
}
async function goTo(nav, from) {
  if (!nav) return;
  flash('INCOMING SCREEN', from);
  try {
    if (nav.mod && (!LW.MOD || LW.MOD.id !== nav.mod) && LW.modules().some(m => m.id === nav.mod)) await LW.loadModule(nav.mod);
    if (nav.view === 'intel' && nav.node) LW.openNode(nav.node);
    else if (nav.view === 'op' && nav.op) O.open(nav.op.id, nav.op.arg);
    else LW.go(nav.view || 'home');
  } catch (e) {}
}

// ---------- Lock-in across screens ----------
let JOIN = null;   // { mode, lk, host, hostName, comms:[], xp0, last }
function onLock(p) {
  if (p.a === 'start') { const host = peers[p.from] || { dev: p.from, name: p.fromName || 'another device', lk: p }; host.lk = { t0: p.t0, end: p.end, min: p.min, tr: p.tr }; if (!(LW.lockin && LW.lockin.active) && !JOIN && promptedFor !== p.t0) offerJoin(host); }
  if (p.a === 'comms' && JOIN) { JOIN.comms.unshift({ t: Date.now(), text: p.text }); JOIN.comms = JOIN.comms.slice(0, 12); if (JOIN.mode === 'comms') renderJoin(); }
  if (p.a === 'end' && LW.lockin && LW.lockin.active && LW.lockin.state.linked) LW.lockin.stop('done');
  if (p.a === 'end' && JOIN) leaveJoin(p.why === 'broken' ? 'stealth broken' : `complete · ${p.mins || 0} min`);
}
LW.hub = {
  lockin(a, data) { send(Object.assign({ t: 'lk', a, fromName: me().name }, data)); track(); },
  get online() { return online; }, get peers() { return peers; }, me, send, debug: { onMsg, onPresence, setPeers: ps => { peers = ps; LW.sync.fast = Object.keys(ps).length > 0; paint(); const host = Object.values(ps).find(p => p.lk && !p.lk.linked); if (host && !JOIN && promptedFor !== host.lk.t0) offerJoin(host); } }
};
function offerJoin(host) {
  promptedFor = host.lk.t0;
  const m = document.createElement('div'); m.className = 'lkmodal'; m.id = 'hubJoinAsk';
  const lk = host.lk, tr = O.TRACKS[lk.tr] || O.TRACKS.uni;
  m.innerHTML = `<div class="lkbox"><div class="glitch" data-t="LOCK-IN">LOCK-IN</div><p class="mut"><b style="color:#fff">${esc(host.name || 'Another device')}</b> just engaged lock-in · ${lk.min ? lk.min + ' min' : 'open session'} · <span style="color:${tr.c}">${tr.name}</span>. Use this screen as:</p>
    <div class="joingrid"><button class="btn go" data-join="study">⚡ Study here<small>own target, same clock</small></button><button class="btn go" data-join="timer">⏱ Timer<small>big countdown</small></button><button class="btn go" data-join="comms">⌁ Comms<small>live updates</small></button></div><button class="btn" data-join="no" style="margin-top:6px">Not this screen</button></div>`;
  document.body.append(m); sfx('popup');
  m.addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (!b) return; m.remove(); const j = b.dataset.join; if (j === 'study') { LW.lockin && LW.lockin.follow(host.lk, host.name); } else if (j !== 'no') startJoin(j, host); });
}
const xpToday = () => O.TR.reduce((a, t) => a + O.todayXP(t), 0);
function startJoin(mode, host) {
  JOIN = { mode, lk: host.lk, host: host.dev, hostName: host.name, comms: [], xp0: xpToday(), last: xpToday(), items: [] };
  const el = document.createElement('div'); el.className = 'lkjoin'; el.id = 'lkJoin'; document.body.append(el);
  document.body.classList.add('locked-in');
  sfx('uplink'); renderJoin(); loadItems();
  JOIN.tick = setInterval(joinTick, 500); JOIN.feedT = setInterval(loadItems, 30000);
}
async function loadItems() { const j = JOIN; if (!j || !LW.lockin) return; let it = []; try { it = await LW.lockin.items(); } catch (e) {} if (JOIN !== j) return; j.items = it || []; if (j.mode === 'feed') renderJoin(); }
addEventListener('lw-synced', () => { if (JOIN) loadItems(); });
function joinTick() {
  if (!JOIN) return;
  const lk = JOIN.lk, el = $('#lkjTime');
  if (el) { const left = lk.end ? (lk.end - Date.now()) / 1000 : (Date.now() - lk.t0) / 1000; el.textContent = O.fmt(left); const bar = $('#lkjBar'); if (bar && lk.end) bar.style.strokeDashoffset = String(Math.max(0, Math.min(100, (Date.now() - lk.t0) / (lk.end - lk.t0) * 100))); }
  const pill = $('#lkjPill b'); if (pill) pill.textContent = O.fmt(lk.end ? (lk.end - Date.now()) / 1000 : (Date.now() - lk.t0) / 1000);
  const g = $('#lkjGain'); if (g) g.textContent = `+${xpToday() - JOIN.xp0} XP since you joined`;
  const x = xpToday(); if (x > JOIN.last) { pop(`+${x - JOIN.last} XP`); JOIN.last = x; }
  if (lk.end && Date.now() > lk.end + 15000) leaveJoin('time up');
}
function pop(big) { const p = document.createElement('div'); p.className = 'lkpop'; p.innerHTML = `<small>TARGET HIT</small><b>${esc(big)}</b>`; document.body.append(p); setTimeout(() => { p.classList.add('out'); setTimeout(() => p.remove(), 400); }, 2000); }
function renderJoin() {
  const el = $('#lkJoin'); if (!el || !JOIN) return;
  const tr = O.TRACKS[JOIN.lk.tr] || O.TRACKS.uni, mode = JOIN.mode;
  const head = `<header class="lkjh"><span class="lkjtag">⚡ LOCK-IN · ${esc(JOIN.hostName || '')}</span><div class="chips" style="margin:0">${[['timer', '⏱ Timer'], ['comms', '⌁ Comms']].map(([k, l]) => `<button class="chip${mode === k ? ' on' : ''}" data-jm="${k}">${l}</button>`).join('')}</div><span class="sp"></span><button class="btn sm" data-jmin>Minimise</button><button class="btn sm" data-jleave>Leave</button></header>`;
  let body = '';
  if (mode === 'timer') body = `<div class="lkjtimer"><div class="ring"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="1.2"/><circle id="lkjBar" cx="18" cy="18" r="15.9" fill="none" stroke="${tr.c}" stroke-width="1.2" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="0" style="${JOIN.lk.end ? '' : 'opacity:.35'}"/></svg><div><div class="lkjt" id="lkjTime">--:--</div><small style="color:${tr.c}">${tr.name} · ${JOIN.lk.end ? 'remaining' : 'elapsed'}</small></div></div><p class="mut" id="lkjGain"></p><button class="btn red" data-jend>End lock-in on all screens</button></div>`;
  if (mode === 'feed') body = `<div class="lkjfeed">${(JOIN.items || []).map((x, i) => `<button class="lkm" data-jgo="${i}"><b>${esc(x.t)}</b><small>${esc(x.s)}</small><span>ENGAGE ▸</span></button>`).join('') || '<p class="mut">Scanning targets…</p>'}<p class="mut" style="margin-top:10px">Engage opens it on THIS screen and tucks the HUD away.</p></div>`;
  if (mode === 'comms') body = `<div class="lkjcomms">${JOIN.comms.map(c => `<div class="cm"><small>${new Date(c.t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small> ${esc(c.text)}</div>`).join('') || '<p class="mut">Waiting for comms from the host screen…</p>'}</div>`;
  el.innerHTML = head + body; joinTick();
}
document.addEventListener('click', e => {
  if (!JOIN) return;
  const m = e.target.closest('[data-jm]'); if (m) { JOIN.mode = m.dataset.jm; sfx('tick'); return renderJoin(); }
  if (e.target.closest('[data-jmin]')) return minimiseJoin(true);
  if (e.target.closest('#lkjPill')) return minimiseJoin(false);
  if (e.target.closest('[data-jleave]')) return leaveJoin(null);
  const en = e.target.closest('[data-jend]'); if (en) { if (en.dataset.arm !== '1') { en.dataset.arm = '1'; en.textContent = 'Sure? End on every screen'; return; } send({ t: 'lkend', to: JOIN.host }); en.textContent = 'Ending…'; return; }
  const g = e.target.closest('[data-jgo]'); if (g && JOIN.items[+g.dataset.jgo]) { sfx('granted'); JOIN.items[+g.dataset.jgo].go(); minimiseJoin(true); }
});
function minimiseJoin(on) {
  const el = $('#lkJoin'); if (!el) return;
  el.hidden = on;
  let p = $('#lkjPill');
  if (on && !p) { document.body.insertAdjacentHTML('beforeend', '<button class="lkjpill" id="lkjPill">⚡ <b>--:--</b></button>'); }
  if (!on && p) p.remove();
}
function leaveJoin(why) {
  if (!JOIN) return;
  clearInterval(JOIN.tick); clearInterval(JOIN.feedT);
  const el = $('#lkJoin'); if (el) el.remove(); const p = $('#lkjPill'); if (p) p.remove();
  document.body.classList.remove('locked-in');
  if (why) { pop('LOCK-IN ' + why.toUpperCase().split(' · ')[0]); sfx(why === 'stealth broken' ? 'denied' : 'breach'); }
  JOIN = null;
}

// ---------- top-bar chip ----------
function chip() {
  let b = $('#hubBtn');
  if (!b) { const lk = $('#lkBtn') || $('#handBtn'); if (!lk) return; lk.insertAdjacentHTML('beforebegin', '<button class="hbtn hubchip" id="hubBtn" aria-label="Hub: your devices"><i class="hd"></i><span>HUB</span><b>1</b></button>'); b = $('#hubBtn'); b.onclick = () => O.open('hub'); }
  b.hidden = !(LW.sync && LW.sync.on());
  b.classList.toggle('live', online);
  b.querySelector('b').textContent = online ? String(Object.keys(peers).length + 1) : '·';
  b.title = online ? `${Object.keys(peers).length + 1} device(s) online` : 'Hub offline';
}

// ---------- Hub page ----------
function paint() { chip(); if (O.onOp('hub')) O.PAGES.hub.r($('#opBody')); }
O.page('hub', 'Hub', 'Every device signed into your sync, live. Each one does its own thing; changes reach the others in about a second.', body => {
  if (!(LW.sync && LW.sync.on())) { body.innerHTML = '<div class="box"><p class="mut">The Hub runs on your sync account. Sign in under Rig → Sync on each device first.</p><button class="btn go" onclick="LW.go(\'rig\')">Open Rig</button></div>'; return; }
  const m = me(), all = devs().filter(d => d.id !== DEV);
  const on = all.filter(d => peers[d.id]), off = all.filter(d => !peers[d.id]).sort((a, b) => (b.last || 0) - (a.last || 0));
  const card = (d, live) => { const p = peers[d.id]; return `<div class="devc${live ? ' on' : ''}"><div class="dvi">${KICON[d.kind] || KICON.laptop}</div><div class="dvt"><b>${esc(d.name)}</b><small>${live ? `<span class="dot"></span>ONLINE · ${esc((p.loc && p.loc.label) || 'somewhere')}` : `offline · last seen ${ago(d.last)}`}</small></div><div class="row2">${live ? `<button class="btn sm" data-hping="${d.id}">🔔 Ping</button><button class="btn sm go" data-hsend="${d.id}" title="Opens what you were on before the Hub">📤 Send my screen</button>` : `<button class="btn sm" data-hforget="${d.id}">Forget</button>`}</div></div>`; };
  body.innerHTML = `<div class="hubstat ${online ? 'ok' : ''}"><i></i>${online ? `LIVE CHANNEL CONNECTED · ${on.length + 1} device${on.length ? 's' : ''} online · changes sync in about a second` : 'Live channel offline · syncing the normal way (every 2 min / on open). Reconnecting…'}</div>
    <div class="opgrid" style="margin-top:14px"><div class="box"><h3>THIS DEVICE</h3><div class="devc me"><div class="dvi">${KICON[m.kind] || KICON.laptop}</div><div class="dvt"><input class="inp hname" id="hName" value="${esc(m.name)}" maxlength="14" aria-label="Device codename"><small>${esc(m.kind)} · ${esc(locNow().label || '')}</small></div></div>
      <div class="row2" style="margin-top:10px"><button class="btn sm" id="hRoll">🎲 New codename</button><select class="sel" id="hKind">${['laptop', 'tablet', 'phone'].map(k => `<option${m.kind === k ? ' selected' : ''}>${k}</option>`).join('')}</select><button class="btn sm" id="hSelf">🔔 Test ping</button></div></div>
      <div class="box"><h3>ONLINE · ${on.length}</h3>${on.map(d => card(d, true)).join('') || '<p class="mut">No other device online. Open LONEWOLF on your phone or tablet: it appears here within seconds.</p>'}</div>
      <div class="box"><h3>OFFLINE · ${off.length}</h3>${off.map(d => card(d, false)).join('') || '<p class="mut">—</p>'}</div></div>
    <p class="mut" style="margin-top:12px">Opening the same note or tool on two screens makes the other one ping. When a device closes it leaves the Hub; your progress is already synced.</p>`;
  const nm = $('#hName');
  nm.onchange = () => { const v = nm.value.trim().toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 14) || m.name; m.name = v; m.t = Date.now(); LW.save(); track(); paint(); };
  $('#hRoll').onclick = () => { const used = new Set(devs().map(d => d.name)); const free = NAMES.filter(n => !used.has(n)); m.name = free[Math.random() * free.length | 0] || m.name; m.t = Date.now(); LW.save(); track(); sfx('glitch'); paint(); };
  $('#hKind').onchange = e => { m.kind = e.target.value; m.t = Date.now(); LW.save(); track(); paint(); };
  $('#hSelf').onclick = () => flash('PING', null);
});
document.addEventListener('click', e => {
  const p = e.target.closest('[data-hping]'); if (p) { send({ t: 'ping', to: p.dataset.hping, fromName: me().name }); sfx('ping'); return; }
  const s = e.target.closest('[data-hsend]'); if (s) { const nav = Object.assign({}, prevNav); send({ t: 'goto', to: s.dataset.hsend, nav, fromName: me().name }); sfx('whoosh'); LW.toast('Sent'); return; }
  const f = e.target.closest('[data-hforget]'); if (f) { if (f.dataset.arm !== '1') { f.dataset.arm = '1'; f.textContent = 'forget?'; return; } X().devs[f.dataset.hforget] = { del: 1, t: Date.now() }; LW.save(); paint(); }
});

// ---------- boot ----------
LW.on('ready', () => { me(); chip(); connect(); });
setInterval(chip, 5000);
}

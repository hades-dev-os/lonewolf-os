// LONEWOLF OS · GHOST MODE + CLAP COMMAND (v3.4)
// GHOST MODE: silent "awaiting command" screen. Giant neon wolf, glitches, scanlines. Any tap / key wakes it.
// 👏👏 Double clap anywhere (app open) → lock-in + your anthem. Clicking Lock-in never plays the anthem.
// The anthem file stays on THIS device only (IndexedDB). Never uploaded, never in the repo.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, esc = s => LW.esc(s);
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const rnd = n => Math.random() * n | 0;
const devName = () => { try { return LW.hub ? LW.hub.me().name : 'LONEWOLF'; } catch (e) { return 'LONEWOLF'; } };

// ================= GHOST MODE =================
let G = null, last = Date.now(), swallow = 0;
const idleMin = () => { const v = local.get('lw-ghost'); return v == null ? 5 : +v; };
function on() {
  if (G || $('#boot')) return;
  O.visit && O.visit('saver');
  const el = document.createElement('div'); el.className = 'ghost'; el.id = 'ghost'; el.setAttribute('aria-label', 'Ghost mode. Tap or press any key to resume.');
  const logo = n => `<svg class="gl l${n}" viewBox="0 0 200 200" aria-hidden="true"><use href="#wolf"/></svg>`;
  el.innerHTML = `<div class="gh-grid"></div><div class="gh-scan"></div><div class="gh-sweep"></div>
    <div class="gh-logo">${logo(1)}${logo(2)}${logo(0)}<div class="gh-ring"></div></div>
    <div class="gh-c tl">LONEWOLF OS <b>// GHOST MODE</b></div><div class="gh-c tr" id="ghClock"></div>
    <div class="gh-c bl">NODE <b>${esc(devName())}</b> · <span class="gh-live">${Clap.armed() ? '👂 LISTENING' : 'STANDBY'}</span></div><div class="gh-c br">AWAITING COMMAND<i>▮</i></div>
    <div class="gh-dec" id="ghDec"></div><div class="gh-hint">tap · click · any key to resume${Clap.enabled() ? ' · 👏👏 lock in' : ''}</div>`;
  document.body.append(el);
  G = { el, t: [] };
  const tick = () => { const d = new Date(), c = $('#ghClock'); if (c) c.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' · ' + d.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase(); };
  tick(); G.t.push(setInterval(tick, 1000));
  const glitch = () => { if (!G) return; const big = Math.random() < 0.22; el.classList.remove('g1', 'g2', 'g3', 'gx'); void el.offsetWidth; el.classList.add('g' + (1 + rnd(3))); if (big) el.classList.add('gx'); setTimeout(() => el.classList.remove('g1', 'g2', 'g3', 'gx'), big ? 520 : 300); G.t.push(setTimeout(glitch, 1400 + Math.random() * 3800)); };
  G.t.push(setTimeout(glitch, 1600));
  const HEX = '0123456789ABCDEF', LINES = ['DECRYPTING PACKET', 'ROUTING VIA PROXY', 'CTOS NODE PING', 'HANDSHAKE OK', 'SIGNAL TRACE', 'BACKDOOR IDLE', 'ENCRYPTED UPLINK', 'KEYLOG: NULL'];
  const dec = () => { if (!G) return; const d = $('#ghDec'); const hex = Array.from({ length: 4 }, () => '0x' + Array.from({ length: 4 }, () => HEX[rnd(16)]).join('')).join(' ');
    d.style.left = 6 + Math.random() * 60 + '%'; d.style.top = 14 + Math.random() * 70 + '%'; d.textContent = `${LINES[rnd(LINES.length)]} · ${hex}`; d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
    G.t.push(setTimeout(dec, 2500 + Math.random() * 5000)); };
  G.t.push(setTimeout(dec, 3000));
}
function off(quiet, then) {
  if (!G) return; const el = G.el; G.t.forEach(t => { clearTimeout(t); clearInterval(t); }); G = null; last = Date.now();
  if (quiet) { el.remove(); then && then(); return; }
  el.classList.add('out'); el.insertAdjacentHTML('beforeend', '<div class="gh-ok">ACCESS RESTORED</div>');
  setTimeout(() => { el.remove(); then && then(); }, 650);
}
['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach(ev => addEventListener(ev, e => {
  last = Date.now();
  if (G && ev !== 'pointermove' && ev !== 'scroll') { if (ev === 'pointerdown' || ev === 'keydown') e.preventDefault(); swallow = Date.now(); off(); }
}, { capture: true, passive: ['wheel', 'touchstart', 'pointermove', 'scroll'].includes(ev) }));
addEventListener('click', e => { if (Date.now() - swallow < 600) { e.stopPropagation(); e.preventDefault(); } }, true);
const busy = () => (LW.lockin && LW.lockin.active) || (LW.radio && LW.radio.state.playing) || (O.F && O.F.on) || $('#hackQ') || $('.lkmodal') || $('.reader') || $('#lkJoin') || $('#rdBus') || (window.speechSynthesis && speechSynthesis.speaking) || ['breach', 'heist', 'papers', 'focus'].some(p => O.onOp && O.onOp(p)) || Anthem.playing;
setInterval(() => { const m = idleMin(); if (!m || G || document.hidden || $('#boot') || busy()) return; if (Date.now() - last >= m * 60e3) on(); }, 5000);

// ================= ANTHEM (this device only) =================
const Anthem = (() => {
  let p, buf = null, src = null, gain = null, playing = false;
  const db = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('lonewolf-anthem', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const op = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('f', mode), q = fn(t.objectStore('f')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  const meta = () => { try { return JSON.parse(local.get('lw-anthem') || 'null') || {}; } catch (e) { return {}; } };
  const setMeta = m => local.set('lw-anthem', JSON.stringify(m));
  async function load(ctx) { if (buf) return buf; const blob = await op('readonly', s => s.get('song')).catch(() => null); if (!blob) return null; buf = await ctx.decodeAudioData(await blob.arrayBuffer()); return buf; }
  async function save(file) { await op('readwrite', s => s.put(file, 'song')); buf = null; const m = meta(); setMeta(Object.assign({ start: 0, vol: 0.8, delay: 12 }, m, { name: file.name, size: file.size })); }
  async function remove() { await op('readwrite', s => s.delete('song')); buf = null; local.set('lw-anthem', ''); }
  async function play(secs) {
    const ctx = await Clap.ctx(true); if (!ctx) return false;
    const b = await load(ctx).catch(() => null); if (!b) return false;
    stop(true); const m = meta();
    gain = ctx.createGain(); gain.gain.setValueAtTime(0.0001, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(Math.max(0.01, m.vol ?? 0.8), ctx.currentTime + 1.2); gain.connect(ctx.destination);
    src = ctx.createBufferSource(); src.buffer = b; src.connect(gain);
    const at = Math.min(Math.max(0, +m.start || 0), Math.max(0, b.duration - 1));
    src.start(0, at, secs || undefined); playing = true;
    src.onended = () => { playing = false; src = null; };
    return true;
  }
  function stop(now) {
    if (!src || !gain) { playing = false; return; }
    const s = src, g = gain, ctx = g.context; src = null; gain = null; playing = false;
    try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + (now ? 0.05 : 2.5)); s.stop(ctx.currentTime + (now ? 0.06 : 2.6)); } catch (e) {}
  }
  function duck(down) { if (!gain) return; const ctx = gain.context, v = meta().vol ?? 0.8; try { gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime); gain.gain.linearRampToValueAtTime(down ? v * 0.3 : v, ctx.currentTime + 0.4); } catch (e) {} }
  return { meta, setMeta, save, remove, play, stop, duck, get playing() { return playing; }, has: () => !!meta().name };
})();

// ================= CLAP DETECTOR (all on-device, nothing recorded) =================
const Clap = (() => {
  let ctx = null, stream = null, an = null, data = null, timer = 0, floor = 0.01, prev = 0, lastOn = 0, pend = null, claps = [], cool = 0, listeners = [], level = 0;
  const enabled = () => local.get('lw-clap') === '1';
  const sens = () => +(local.get('lw-clap-sens') || 6);
  async function getCtx(make) { if (!ctx && make) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); } if (ctx && ctx.state === 'suspended') { try { await ctx.resume(); } catch (e) {} } return ctx; }
  async function arm() {
    if (!enabled() || stream || document.hidden) return;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      await getCtx(true); const srcN = ctx.createMediaStreamSource(stream); an = ctx.createAnalyser(); an.fftSize = 512; srcN.connect(an); data = new Float32Array(an.fftSize);
      clearInterval(timer); timer = setInterval(poll, 12); paintDot();
    } catch (e) { stream = null; if (e && e.name === 'NotAllowedError') { local.set('lw-clap', '0'); LW.toast('Mic blocked: clap command turned off', true); } paintDot(); }
  }
  function disarm() { clearInterval(timer); timer = 0; if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; an = null; paintDot(); }
  function poll() {
    if (!an || !ctx || ctx.state !== 'running') return;
    an.getFloatTimeDomainData(data); let pk = 0, s = 0; for (let i = 0; i < data.length; i++) { const v = Math.abs(data[i]); if (v > pk) pk = v; s += v * v; }
    const rms = Math.sqrt(s / data.length), now = performance.now(); level = pk;
    const k = sens(), minPk = 0.62 - k * 0.05, ratio = 11 - k * 0.6;   // sens 1..10 → peak 0.57..0.12, rms ratio 10.4..5
    if (pend && now - pend.t > 110) { if (rms < pend.r * 0.38) { claps.push(pend.t); emit('clap'); } pend = null; }   // a clap dies fast; speech/music doesn't
    if (!pend && pk > minPk && rms > floor * ratio && rms > 0.03 && prev < rms * 0.45 && now - lastOn > 140) { pend = { t: now, r: rms }; lastOn = now; }
    else if (!pend && now - lastOn > 300) floor = floor * 0.985 + rms * 0.015;
    prev = rms;
    claps = claps.filter(t => now - t < 1500);
    if (claps.length >= 2 && now > cool) {
      const [a, b] = claps.slice(-2), gap = b - a;
      if (gap > 170 && gap < 750 && now - b > 420) { const third = claps.length > 2 && b - claps[claps.length - 3] < 900; claps = []; if (!third) { cool = now + 4000; emit('double'); } }
    }
  }
  function emit(type) { listeners.forEach(f => { try { f(type); } catch (e) {} }); }
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => { if (enabled()) { getCtx(false); if (!stream) arm(); } }, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) disarm(); else if (enabled()) arm(); });
  function paintDot() {
    let d = $('#clapDot'); const hb = $('#hubBtn') || $('#lkBtn');
    if (!enabled()) { if (d) d.remove(); return; }
    if (!d && hb) { hb.insertAdjacentHTML('beforebegin', '<span class="clapdot" id="clapDot" title="Clap command">👏</span>'); d = $('#clapDot'); }
    if (d) { const live = !!stream && ctx && ctx.state === 'running'; d.classList.toggle('live', live); d.title = live ? 'Listening for a double clap' : 'Tap anywhere to arm the clap command'; }
    const g = $('.gh-live'); if (g) g.textContent = armed() ? '👂 LISTENING' : 'STANDBY';
  }
  const armed = () => !!stream && !!ctx && ctx.state === 'running';
  setInterval(paintDot, 3000);
  return { arm, disarm, enabled, sens, ctx: getCtx, armed, on: f => listeners.push(f), get level() { return level; }, paintDot };
})();

// ================= 👏👏 → LOCK-IN + ANTHEM =================
let peerClapAt = 0, peerClapFrom = '';
const rigOpen = () => !!$('#v-rig.on');
Clap.on(async type => {
  if (type === 'clap') { flashMeter('clap'); return; }
  flashMeter('double');
  if (rigOpen()) return;   // Rig = test bench: detect only
  if ((LW.lockin && LW.lockin.active) || $('#hackQ') || Anthem.playing) return;
  const at = Date.now();
  LW.hub && LW.hub.send({ t: 'clap', at });
  await new Promise(r => setTimeout(r, 650));
  // several devices heard the same clap: only one takes it (the others get the normal "join" offer)
  if (Math.abs(peerClapAt - at) < 1500 && peerClapFrom && peerClapFrom < LW.dev) return;
  fire();
});
async function fire() {
  const go = async () => {
    const f = document.createElement('div'); f.className = 'clapfx'; f.innerHTML = '<div><small>👏👏 COMMAND RECEIVED</small><b>LOCK-IN</b></div>'; document.body.append(f); setTimeout(() => f.remove(), 1600);
    let pref = { min: 50, tr: 'uni' }; try { pref = Object.assign(pref, JSON.parse(local.get('lw-lk-pref') || '{}')); } catch (e) {}
    $$('.lkmodal').forEach(m => { if (m.querySelector('#lkGo')) m.remove(); });
    const song = Anthem.has() && await Anthem.play();
    LW.lockin.start(Object.assign({}, pref, { anthem: !!song, anthemDelay: song ? (+Anthem.meta().delay || 12) : 0 }));
  };
  if (G) off(true, go); else go();
}
LW.ghost = { on, off, peerClap(from) { peerClapAt = Date.now(); peerClapFrom = from || ''; }, get active() { return !!G; } };
LW.anthem = Anthem; LW.clap = Clap;

// ================= Rig panel =================
function rigPanel() {
  const rig = $('#v-rig'); if (!rig) return;
  let el = $('#rigGhost');
  if (!el) { const after = $('#rigTheme') || rig.querySelector('.sub'); if (!after) return; after.insertAdjacentHTML('afterend', '<div class="panel" id="rigGhost" style="padding:18px;margin-bottom:18px;max-width:1100px"></div>'); el = $('#rigGhost'); }
  const m = Anthem.meta(), im = idleMin(); let pref = { min: 50, tr: 'uni' }; try { pref = Object.assign(pref, JSON.parse(local.get('lw-lk-pref') || '{}')); } catch (e) {}
  el.innerHTML = `<h2 style="margin-bottom:6px">Ghost mode &amp; clap command</h2><p class="hint2" style="margin-bottom:14px">This device only.</p>
  <div class="ghgrid">
    <div><h3>👻 GHOST MODE</h3><p class="hint2">Silent "awaiting command" screen. Auto after idle (never during lock-in, Radio, timers, games, papers):</p>
      <div class="chips" id="ghIdle">${[0, 2, 5, 10, 15].map(v => `<button class="chip${v === im ? ' on' : ''}" data-ghi="${v}">${v ? v + ' min' : 'Off'}</button>`).join('')}</div><button class="btn" id="ghNow">Enter ghost mode now</button></div>
    <div><h3>👏👏 CLAP COMMAND</h3><label class="row2"><input type="checkbox" id="clOn" ${Clap.enabled() ? 'checked' : ''}> Double clap anywhere in the app → lock-in + anthem</label>
      <label class="hint2" style="display:block;margin-top:8px">Sensitivity <b id="clSv">${Clap.sens()}</b><input type="range" min="1" max="10" id="clS" value="${Clap.sens()}" style="width:100%"></label>
      <div class="clmeter"><i id="clLvl"></i></div><p class="hint2" id="clSt">${Clap.enabled() ? 'Test here: clap twice. On this page it only detects, nothing starts.' : 'Turn it on, allow the mic. Nothing is recorded: it only measures loudness spikes, on this device.'}</p>
      <p class="hint2">Uses your last lock-in setup: <b>${pref.min ? pref.min + ' min' : 'open'}</b> · <b>${esc(O.TRACKS[pref.tr || 'uni'].name)}</b> (change it once via the Lock-in button). Phones only listen while the app is open on screen.</p></div>
    <div><h3>🎵 LOCK-IN ANTHEM</h3><p class="hint2">Plays only when lock-in starts from a clap. Your own file, kept on this device. Never uploaded, never synced.</p>
      ${m.name ? `<p><b>${esc(m.name)}</b> <small class="hint2">${(m.size / 1048576).toFixed(1)} MB</small></p>
      <div class="row2"><label class="hint2">Start at <input class="inp" id="anS" type="number" min="0" step="1" value="${+m.start || 0}" style="width:80px;display:inline-block;margin:0"> s</label><button class="btn sm" id="anPv">▶ Preview</button><button class="btn sm" id="anSt">■</button></div>
      <label class="hint2" style="display:block;margin-top:8px">Volume <input type="range" min="10" max="100" id="anV" value="${Math.round((m.vol ?? 0.8) * 100)}" style="width:100%"></label>
      <label class="hint2" style="display:block">Cerberus speaks after <b id="anDv">${+m.delay || 12}</b> s <input type="range" min="0" max="40" id="anD" value="${+m.delay || 12}" style="width:100%"></label>
      <div class="row2"><label class="btn sm">Replace<input type="file" accept="audio/*" id="anF" hidden></label><button class="btn sm red" id="anX">Remove</button></div>`
      : `<label class="btn go" style="width:100%">🎵 Pick audio file<input type="file" accept="audio/*" id="anF" hidden></label><p class="hint2" style="margin-top:8px">MP3 / M4A / WAV. Do this once on each device you clap on.</p>`}</div>
  </div>`;
  el.querySelector('#ghIdle').onclick = e => { const b = e.target.closest('[data-ghi]'); if (!b) return; local.set('lw-ghost', b.dataset.ghi); rigPanel(); };
  el.querySelector('#ghNow').onclick = () => setTimeout(on, 120);
  el.querySelector('#clOn').onchange = e => { local.set('lw-clap', e.target.checked ? '1' : '0'); if (e.target.checked) { Clap.ctx(true); Clap.arm(); } else Clap.disarm(); rigPanel(); };
  el.querySelector('#clS').oninput = e => { local.set('lw-clap-sens', e.target.value); $('#clSv').textContent = e.target.value; };
  const f = el.querySelector('#anF'); if (f) f.onchange = async () => { const file = f.files[0]; if (!file) return; if (file.size > 40 * 1048576) return LW.toast('That file is over 40 MB', true); await Anthem.save(file); LW.toast('🎵 Anthem saved on this device'); rigPanel(); };
  const set = (k, v) => { const mm = Anthem.meta(); mm[k] = v; Anthem.setMeta(mm); };
  const s = el.querySelector('#anS'); if (s) s.onchange = () => set('start', Math.max(0, +s.value || 0));
  const v = el.querySelector('#anV'); if (v) v.oninput = () => set('vol', +v.value / 100);
  const dl = el.querySelector('#anD'); if (dl) dl.oninput = () => { set('delay', +dl.value); $('#anDv').textContent = dl.value; };
  const pv = el.querySelector('#anPv'); if (pv) pv.onclick = async () => { if (!await Anthem.play(10)) LW.toast('Could not play that file', true); };
  const st = el.querySelector('#anSt'); if (st) st.onclick = () => Anthem.stop(true);
  const x = el.querySelector('#anX'); if (x) x.onclick = async () => { if (x.dataset.arm !== '1') { x.dataset.arm = '1'; x.textContent = 'Sure?'; return; } Anthem.stop(true); await Anthem.remove(); rigPanel(); };
}
let flashT = 0;
function flashMeter(kind) { const s = $('#clSt'); if (!s || !rigOpen()) return; s.textContent = kind === 'double' ? '👏👏 DOUBLE CLAP: this would start lock-in' : '👏 clap…'; s.classList.toggle('hit', kind === 'double'); clearTimeout(flashT); flashT = setTimeout(() => { if ($('#clSt')) { $('#clSt').textContent = 'Listening… clap twice.'; $('#clSt').classList.remove('hit'); } }, 1800); }
setInterval(() => { const l = $('#clLvl'); if (l && rigOpen()) l.style.width = Math.min(100, Clap.level * 140) + '%'; }, 60);
const vr = $('#v-rig'); if (vr) new MutationObserver(() => { if (vr.classList.contains('on')) setTimeout(rigPanel, 0); }).observe(vr, { attributes: true, attributeFilter: ['class'] });
LW.on('ready', () => { Clap.paintDot(); });
}

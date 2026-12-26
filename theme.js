// LONEWOLF OS · theme engine (v2.9): theme switch (synced), live ticker, stencil graffiti, decrypt hover, glitch bursts.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const THEMES = {
  dedsec: { name: 'DEDSEC NEON', d: 'Neon magenta and cyan on violet-black. Loud, punk, glitchy.', sw: ['#07050c', '#ff2bd6', '#00f0ff', '#ffd23f'] },
  ctos: { name: 'CTOS GRID', d: 'Ice blue and white on navy. Cold surveillance-system feel.', sw: ['#03070c', '#4fd1ff', '#e8f4ff', '#22405c'] },
  classic: { name: 'CLASSIC', d: 'The original signal green. Quiet and minimal.', sw: ['#050607', '#3dff9a', '#ff4258', '#e6ebee'] },
  underworld: { name: 'UNDERWORLD', d: 'Obsidian, blood and lava. Carved Greek letters, rising embers, no glitches. You are Hades.', sw: ['#080405', '#d2102a', '#ff6a12', '#efe2d2'] }
};
// accents repaint any theme. 'auto' = whatever the theme ships with.
const ACCENTS = {
  auto: { n: 'Theme default', c: 'var(--acc)' },
  blood: { n: 'Blood', c: '#c41226' }, crimson: { n: 'Crimson', c: '#e01b3c' },
  lava: { n: 'Lava', c: '#ff5c1a' }, ember: { n: 'Ember', c: '#ff9b2a' }, bone: { n: 'Bone', c: '#e8dcc8' },
  green: { n: 'Signal', c: '#39ff14' }, cyan: { n: 'Cyan', c: '#00f0ff' }, magenta: { n: 'Magenta', c: '#ff2bd6' },
  ice: { n: 'Ice', c: '#4fd1ff' }, violet: { n: 'Violet', c: '#a855f7' }, gold: { n: 'Gold', c: '#e0b45c' }
};
const curAcc = () => { try { return localStorage.getItem('lw-accent') || 'auto'; } catch (e) { return 'auto'; } };
function applyAcc(a, silent) {
  if (!ACCENTS[a]) a = 'auto';
  const h = document.documentElement;
  if (a === 'auto') delete h.dataset.accent; else h.dataset.accent = a;
  try { localStorage.setItem('lw-accent', a); } catch (e) {}
  if (!silent) window.dispatchEvent(new Event('resize'));
}
function setAcc(a) {
  applyAcc(a);
  if (LW.ops) { const u = LW.ops.UI(); u.accent = a; u.t = Date.now(); LW.save(); }
  window.SFX && SFX.play(cur() === 'underworld' ? 'granted' : 'select'); rigPanel();
}
const reduce = () => document.documentElement.classList.contains('rm');
const cur = () => document.documentElement.dataset.theme || 'dedsec';
// what you actually chose in Rig — the Forge borrows the look at DOM level, so cur() is not it
const saved = () => { try { return localStorage.getItem('lw-theme') || 'dedsec'; } catch (e) { return 'dedsec'; } };
function apply(t, silent) {
  if (!THEMES[t]) t = 'dedsec';
  const h = document.documentElement;
  h.dataset.theme = t; h.classList.toggle('hx', t !== 'classic' && t !== 'underworld'); h.classList.toggle('uw', t === 'underworld');
  try { localStorage.setItem('lw-theme', t); } catch (e) {}
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = THEMES[t].sw[0];
  if (!silent) window.dispatchEvent(new Event('resize'));   // canvases re-read the colours
}
function setTheme(t) {
  apply(t);
  if (LW.ops) { const u = LW.ops.UI(); u.theme = t; u.t = Date.now(); LW.save(); }
  window.SFX && SFX.play(t === 'underworld' ? 'granted' : 'glitch'); if (t !== 'underworld') burst(true); rigPanel();
}

// ---------- live ticker in the top bar ----------
function tickerText() {
  const S = LW.S, O = LW.ops, bits = [];
  try {
    bits.push(`operator <b>HADES</b>`);
    if (O) O.TR.filter(t => !O.isPaused(t)).forEach(t => bits.push(`${O.TRACKS[t].name} <b>+${O.todayXP(t)}</b>`));
    (LW.modules() || []).map(m => { const x = LW.nextExam ? LW.nextExam(m.id) : null; return x ? { m, x } : null; })
      .filter(Boolean).sort((a, b) => a.x.d.localeCompare(b.x.d)).slice(0, 3)
      .forEach(({ m, x }) => { const n = Math.ceil((new Date(x.d + 'T09:00') - new Date()) / 864e5); bits.push(`${m.code}${x.n ? ' ' + x.n : ''} <b>${n}d</b>`); });
    if (O) { const op = O.opsState(); bits.push(`daily ops <b>${op.done}/3</b>`); }
    bits.push(`streak <b>${LW.streak()}d</b>`);
  } catch (e) {}
  if (cur() === 'underworld') bits.push('the gate <b>holds</b>', 'souls <b>counted</b>', '<i>no one returns</i>', 'styx <b>running high</b>', '<i>the dead keep your streak.</i>');
  else bits.push('uplink <b>stable</b>', 'cipher <b>aes-256</b>', '<i>no trace</i>', 'node <b>lw-sat/7</b>', '<i>stay hidden. stay sharp.</i>');
  return bits.join('  ·  ') + '  ·  ';
}
function ticker() {
  const top = $('.top'); if (!top) return;
  let t = top.querySelector('.ticker');
  if (!t) { const sp = top.querySelector('.sp'); if (!sp) return; sp.classList.add('ticker'); sp.innerHTML = '<div class="tk"></div>'; t = sp; }
  t.querySelector('.tk').innerHTML = tickerText();
}

// ---------- stencil graffiti on Home ----------
function graffiti() {
  const home = $('#v-home .home'); if (!home || home.querySelector('.graff')) return;
  home.insertAdjacentHTML('afterbegin', '<svg class="graff w" viewBox="0 0 200 200" aria-hidden="true"><use href="#wolf"/></svg><div class="graff t" aria-hidden="true">NO TRACE</div>');
}

// ---------- decrypt-scramble on sidebar hover ----------
const GL = '#$%&*+<>/\\|=?01ABCDEFX';
function scramble(node) {
  if (cur() === 'underworld' || reduce() || !node.parentElement || node.parentElement.dataset.scr) return;
  const txt = node.nodeValue.trim(); if (!txt) return;
  node.parentElement.dataset.scr = 1;
  let i = 0;
  const t = setInterval(() => {
    i += 1;
    node.nodeValue = txt.slice(0, i) + Array.from({ length: Math.max(0, txt.length - i) }, () => GL[Math.random() * GL.length | 0]).join('');
    if (i >= txt.length) { clearInterval(t); node.nodeValue = txt; delete node.parentElement.dataset.scr; }
  }, 28);
}
document.addEventListener('mouseover', e => {
  if (!document.documentElement.classList.contains('hx')) return;
  const tab = e.target.closest('.rail .tab'); if (!tab || tab.contains(e.relatedTarget)) return;
  const span = tab.querySelector('span'); if (span && span.firstChild && span.firstChild.nodeType === 3) scramble(span.firstChild);
});

// ---------- random glitch bursts on the visible heading ----------
function burst(now) {
  if (cur() === 'underworld') return;   // the dead do not stutter
  if (reduce() || !document.documentElement.classList.contains('hx')) return;
  const h = $('.view.on h1:not(.glitch)'); if (!h) return;
  h.classList.remove('gl'); void h.offsetWidth; h.classList.add('gl');
  if (!now && window.SFX && SFX.unlocked() && Math.random() < .3) SFX.play('glitch');
}
(function loop() { setTimeout(() => { if (!document.hidden) burst(); loop(); }, 9000 + Math.random() * 9000); })();

// ---------- Rig: theme picker ----------
function rigPanel() {
  const rig = $('#v-rig'); if (!rig) return;
  let el = $('#rigTheme');
  if (!el) { const sub = rig.querySelector('.sub'); sub.insertAdjacentHTML('afterend', '<div class="panel" id="rigTheme" style="padding:18px;margin-bottom:18px;max-width:1100px"></div>'); el = $('#rigTheme'); }
  el.innerHTML = `<h2 style="margin-bottom:6px">Theme</h2><p class="hint2" style="margin-bottom:12px">Changes the whole look instantly and syncs to your phone.</p><div class="row" style="margin:0 0 12px;gap:8px;flex-wrap:wrap"><span class="hint2" style="margin-right:4px">Motion on this device:</span>${[['full', 'Full (all animations)'], ['auto', 'Follow phone setting'], ['off', 'Minimal']].map(([k, l]) => `<button class="chip${motion() === k ? ' on' : ''}" data-motion="${k}">${l}</button>`).join('')}</div><div class="thgrid">${Object.entries(THEMES).map(([k, t]) => `<button class="thopt${cur() === k ? ' on' : ''}" data-theme-pick="${k}"><div class="sw">${t.sw.map(c => `<i style="background:${c}"></i>`).join('')}</div><b>${t.name}</b><small>${t.d}</small></button>`).join('')}</div>${extraHTML()}`;
}
// accent picker + the underworld's own switches
function extraHTML() {
  const uw = cur() === 'underworld', U = LW.uw;
  const chips = Object.entries(ACCENTS).map(([k, a]) =>
    `<button class="acopt${curAcc() === k ? ' on' : ''}" data-accent-pick="${k}"><i style="background:${a.c}"></i>${a.n}</button>`).join('');
  const tog = (key, on, label, hint) =>
    `<button class="chip${on ? ' on' : ''}" data-uw="${key}">${on ? '✓ ' : ''}${label}</button><span class="hint2">${hint}</span>`;
  return `<h2 style="margin:18px 0 6px">Accent colour</h2>
    <p class="hint2" style="margin-bottom:10px">Repaints whatever theme you are on. Syncs to your phone.</p>
    <div class="acgrid">${chips}</div>
    ${uw && U ? `<h2 style="margin:18px 0 6px">The Underworld</h2>
      <div class="uwrow">${tog('amb', U.amb.get(), 'Whispers of the dead', 'Distant cavern wind. Quiet, and only while the app is open.')}</div>
      <div class="uwrow">${tog('greek', U.greek.get(), 'Greek letterforms', 'Σ Δ Λ Γ Φ in the big titles. Still readable.')}</div>` : ''}`;
}
document.addEventListener('click', e => { const b = e.target.closest('[data-theme-pick]'); if (b) setTheme(b.dataset.themePick); });
document.addEventListener('click', e => { const b = e.target.closest('[data-accent-pick]'); if (b) setAcc(b.dataset.accentPick); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-uw]'); if (!b || !LW.uw) return;
  const k = b.dataset.uw, part = LW.uw[k]; if (!part) return;
  const now = !part.get(); part.set(now); rigPanel();
  if (k === 'amb') LW.toast(now ? 'The dead are whispering.' : 'Silence.');
});
const motion = () => { try { return localStorage.getItem('lw-motion') || 'full'; } catch (e) { return 'full'; } };
function applyMotion() { const m = motion(); document.documentElement.classList.toggle('rm', m === 'off' || (m === 'auto' && matchMedia('(prefers-reduced-motion: reduce)').matches)); }
document.addEventListener('click', e => { const b = e.target.closest('[data-motion]'); if (!b) return; try { localStorage.setItem('lw-motion', b.dataset.motion); } catch (er) {} applyMotion(); rigPanel(); burst(true); LW.toast(b.dataset.motion === 'off' ? 'Minimal motion' : b.dataset.motion === 'auto' ? 'Following the phone setting' : 'Full motion: every glitch on'); });

// ---------- boot ----------
apply(cur(), true); applyAcc(curAcc(), true);
graffiti(); ticker(); rigPanel();
LW.on('ready', () => {
  const u = LW.ops && LW.ops.UI(); if (u && u.theme && u.theme !== cur()) apply(u.theme);
  if (u && u.accent && u.accent !== curAcc()) applyAcc(u.accent);
  ticker(); rigPanel();
});
let tT = 0; LW.on('save', () => { clearTimeout(tT); tT = setTimeout(() => { const u = LW.ops && LW.ops.UI(); if (u && u.theme && u.theme !== cur()) { apply(u.theme); rigPanel(); }
  if (u && u.accent && u.accent !== curAcc()) { applyAcc(u.accent); rigPanel(); } ticker(); }, 400); });
LW.theme = { set: setTheme, THEMES, setAccent: setAcc, ACCENTS, accent: curAcc, cur, saved };
}

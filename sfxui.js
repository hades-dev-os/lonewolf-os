// LONEWOLF OS · UI sound layer (v2.10): hover, clicks, typing, toggles, panels, popups, ambient hum.
// Every sound is synthesized (sfx.js). Each group can be switched off in Rig → Sound.
{
const $ = s => document.querySelector(s);
const play = n => window.SFX && SFX.unlocked() && SFX.play(n);
const HOVER = '.btn,.chip,.tab,.hbtn,.bnode,.brst,.fmode,.tgt,.opt,.pq,.node,.ditem,.opi,.lkm,.thopt,.fopt,.pcard,.bookc,.hub .nd,.hub .seg,[data-wb],.spt,.je,.mod,.sel';
let lastHoverEl = null, lastHover = 0, lastKey = 0, lastSlide = 0;

// hover (mouse only, throttled, once per element)
document.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse') return;
  const el = e.target.closest(HOVER); if (!el || el === lastHoverEl || el.disabled) return;
  lastHoverEl = el;
  const now = performance.now(); if (now - lastHover < 55) return; lastHover = now;
  play('hover');
}, { passive: true });
document.addEventListener('pointerout', e => { if (lastHoverEl && !lastHoverEl.contains(e.relatedTarget)) lastHoverEl = null; }, { passive: true });

// clicks on anything clickable (elements with their own big sounds still get this tiny tick under them)
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('button,a,label,[role=button],summary,.hub .nd,.hub .seg'); if (!el || el.disabled) return;
  if (el.matches('input[type=checkbox],input[type=range]') || el.querySelector('input[type=checkbox]')) return;
  play('click');
}, { passive: true });

// typing: inputs, textareas and the code editors
document.addEventListener('keydown', e => {
  const t = e.target; if (!t.matches || !t.matches('input:not([type=checkbox]):not([type=range]),textarea,[contenteditable]')) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const now = performance.now(); if (now - lastKey < 22) return; lastKey = now;
  if (e.key === 'Backspace' || e.key === 'Delete') play('keyDel');
  else if (e.key === 'Enter') play('enter');
  else if (e.key.length === 1 || e.key === 'Tab') play('key');
}, true);

// toggles, selects, sliders
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches('input[type=checkbox],input[type=radio]')) play(t.checked ? 'toggleOn' : 'toggleOff');
  else if (t.matches('select')) play('select');
}, true);
document.addEventListener('input', e => {
  if (!e.target.matches('input[type=range]')) return;
  const now = performance.now(); if (now - lastSlide < 45) return; lastSlide = now; play('slider');
}, true);

// details / collapsible panels
document.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') play(e.target.open ? 'open' : 'close'); }, true);

// toasts, popups, modals, overlays
const toast = $('#toast');
if (toast) new MutationObserver(() => { if (toast.classList.contains('on')) play(toast.classList.contains('bad') ? 'error' : 'notify'); }).observe(toast, { attributes: true, attributeFilter: ['class'] });
new MutationObserver(ms => ms.forEach(m => {
  m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (n.matches('.lkmodal,.reader,.wake')) play('open'); else if (n.matches('.lkpop')) play('popup'); });
  m.removedNodes.forEach(n => { if (n.nodeType === 1 && n.matches('.lkmodal,.reader')) play('close'); });
})).observe(document.body, { childList: true });
// Ask AI drawer
const hand = $('#hand');
if (hand) new MutationObserver(() => play(hand.classList.contains('on') ? 'whoosh' : 'close')).observe(hand, { attributes: true, attributeFilter: ['class'] });
// sidebar decrypt-scramble gets data blips
document.addEventListener('mouseover', e => { const tab = e.target.closest('.rail .tab'); if (tab && !tab.contains(e.relatedTarget) && document.documentElement.classList.contains('hx')) setTimeout(() => play('scan'), 20); });

// ---------- ambient hum (optional, off by default) ----------
const humOn = () => { try { return JSON.parse(localStorage.getItem('lw-sfx') || '{}').hum === true; } catch (e) { return false; } };
let humming = false;
function hum() {
  const A = LW.ops && LW.ops.Amb; if (!A) return;
  const want = humOn() && SFX.on && SFX.unlocked() && !document.hidden;
  if (want && !A.on) { A.start(); humming = true; }
  if (!want && humming && A.on && !(LW.ops.F && LW.ops.F.on) && !(LW.lockin && LW.lockin.active)) { A.stop(); humming = false; }
}
document.addEventListener('visibilitychange', hum);
addEventListener('pointerdown', () => setTimeout(hum, 50), { once: true });

// ---------- Rig → Sound: per-group switches ----------
const GROUPS = [['hover', 'Hover blips'], ['click', 'Click ticks'], ['keys', 'Keyboard clicks while typing'], ['ui', 'Toggles, panels, popups, alerts']];
function rigPanel() {
  const vol = $('#sfxVol'); if (!vol) return;
  const host = vol.closest('.panel') || vol.parentElement.parentElement; if (!host) return;
  let el = $('#sfxUI'); if (!el) { host.insertAdjacentHTML('beforeend', '<div id="sfxUI" style="margin-top:12px"></div>'); el = $('#sfxUI'); }
  const c = (() => { try { return JSON.parse(localStorage.getItem('lw-sfx') || '{}'); } catch (e) { return {}; } })();
  el.innerHTML = `<p class="hint2" style="margin:0 0 8px">Interface sounds</p><div class="fgrid">${GROUPS.map(([k, l]) => `<label class="fopt"><input type="checkbox" data-sg="${k}" ${(c.ui || {})[k] === false ? '' : 'checked'}> ${l}</label>`).join('')}<label class="fopt"><input type="checkbox" data-sg="hum" ${c.hum ? 'checked' : ''}> Ambient hum (always on)</label></div>
    <div class="row" style="margin-top:10px;flex-wrap:wrap">${['hover', 'click', 'key', 'enter', 'toggleOn', 'open', 'popup', 'notify', 'error', 'scan', 'whoosh'].map(n => `<button class="btn sm" data-sfx2="${n}">${n}</button>`).join('')}</div>`;
}
document.addEventListener('change', e => {
  const c = e.target.closest('[data-sg]'); if (!c) return;
  const k = c.dataset.sg;
  if (k === 'hum') { SFX.set({ hum: c.checked }); hum(); return; }
  const ui = Object.assign({}, (JSON.parse(localStorage.getItem('lw-sfx') || '{}').ui) || {}); ui[k] = c.checked; SFX.set({ ui });
});
document.addEventListener('click', e => { const b = e.target.closest('[data-sfx2]'); if (b) { SFX.ac(); SFX.play(b.dataset.sfx2); } });
LW.on('ready', () => { rigPanel(); hum(); });
new MutationObserver(() => { if ($('#v-rig').classList.contains('on')) rigPanel(); }).observe($('#v-rig'), { attributes: true, attributeFilter: ['class'] });
}

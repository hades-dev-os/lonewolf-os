// LONEWOLF OS · UNDERWORLD engine (v6.3)
// Rising embers + falling ash, the whispers of the dead, Greek letterforms, and the accent picker.
// Nothing glitches down here. It burns.
{
const $ = s => document.querySelector(s);
const H = document.documentElement;
const isUW = () => H.dataset.theme === 'underworld';
const rm = () => H.classList.contains('rm');
const local = {
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
};

// ---------------------------------------------------------------- embers & ash
let fire = null, raf = 0;
function stopFire() { cancelAnimationFrame(raf); raf = 0; if (fire) { fire.remove(); fire = null; } }
function startFire() {
  if (fire || !isUW() || rm()) return;
  const c = document.createElement('canvas'); c.id = 'uwFire'; document.body.append(c); fire = c;
  const x = c.getContext('2d');
  let W = 0, H2 = 0, P = [];
  const fit = () => {
    const d = Math.min(2, devicePixelRatio || 1);
    W = innerWidth; H2 = innerHeight; c.width = W * d; c.height = H2 * d; x.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.round(Math.min(70, W / 14));
    P = Array.from({ length: n }, () => spawn(true));
  };
  // ash drifts down, embers climb up out of the dark
  const spawn = (any) => {
    const ember = Math.random() < .55;
    return {
      e: ember,
      x: Math.random() * W,
      y: any ? Math.random() * H2 : (ember ? H2 + 10 : -10),
      r: ember ? .7 + Math.random() * 1.6 : .6 + Math.random() * 1.3,
      v: (ember ? -1 : 1) * (6 + Math.random() * 20),
      d: (Math.random() - .5) * 10,
      a: .25 + Math.random() * .6,
      p: Math.random() * 6.3
    };
  };
  let last = performance.now();
  const draw = (now) => {
    if (!fire || !isUW()) return stopFire();
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (document.hidden) { raf = requestAnimationFrame(draw); return; }
    x.clearRect(0, 0, W, H2);
    for (const p of P) {
      p.y += p.v * dt; p.p += dt * 1.6;
      p.x += (p.d + Math.sin(p.p) * 9) * dt;
      const off = p.e ? p.y < -20 : p.y > H2 + 20;
      if (off || p.x < -30 || p.x > W + 30) Object.assign(p, spawn(false));
      const fade = p.e ? Math.max(0, Math.min(1, p.y / H2)) : 1;
      x.globalAlpha = p.a * fade * (p.e ? .9 : .45);
      x.fillStyle = p.e ? (Math.random() < .5 ? '#ff8c1a' : '#ff5a1a') : '#cbb9b0';
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
    raf = requestAnimationFrame(draw);
  };
  fit(); addEventListener('resize', fit); raf = requestAnimationFrame(draw);
}

// ---------------------------------------------------------------- whispers of the dead
// Cavern wind (filtered noise) + rare, very quiet falling tones. Opt-in, low, never sudden.
let amb = null;
const ambOn = () => local.get('lw-uw-amb') === '1';
function ac() { try { return window.SFX && typeof SFX.ac === 'function' ? SFX.ac() : null; } catch (e) { return null; } }
function stopAmb() {
  if (!amb) return;
  try { amb.g.gain.cancelScheduledValues(amb.c.currentTime); amb.g.gain.linearRampToValueAtTime(0, amb.c.currentTime + 1.2); } catch (e) {}
  const a = amb; amb = null;
  setTimeout(() => { try { a.src.stop(); a.timer && clearInterval(a.timer); } catch (e) {} }, 1500);
}
function startAmb() {
  if (amb || !isUW() || !ambOn()) return;
  const c = ac(); if (!c || c.state !== 'running') return;
  if ($('#ghost') || $('.reader')) return;             // Ghost mode and the book reader stay silent
  // brown noise = deep cavern wind
  const len = c.sampleRate * 4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let v = 0;
  for (let i = 0; i < len; i++) { v = (v + (Math.random() * 2 - 1) * .02) * .996; d[i] = v * 3.2; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 340; lp.Q.value = .6;
  const g = c.createGain(); g.gain.value = 0;
  src.connect(lp).connect(g).connect(c.destination); src.start();
  const vol = () => Math.max(.0001, .05 * (window.SFX ? SFX.volume() : 1));
  g.gain.linearRampToValueAtTime(vol(), c.currentTime + 3);
  // a soul passes: two detuned tones, slow in, slow out, sliding down. Quiet and far away.
  const soul = () => {
    if (!amb || document.hidden || $('#ghost') || $('.reader')) return;
    const t = c.currentTime, base = 150 + Math.random() * 190, sg = c.createGain();
    sg.gain.setValueAtTime(.0001, t);
    sg.gain.exponentialRampToValueAtTime(vol() * .5, t + 2.2);
    sg.gain.exponentialRampToValueAtTime(.0001, t + 7);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
    [0, 3].forEach(det => {
      const o = c.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(base + det, t);
      o.frequency.exponentialRampToValueAtTime(base * .62 + det, t + 7);
      o.connect(sg); o.start(t); o.stop(t + 7.2);
    });
    sg.connect(f).connect(c.destination);
  };
  const timer = setInterval(() => { if (Math.random() < .45) soul(); }, 11000);
  amb = { c, src, g, timer };
  setTimeout(soul, 4000);
}

// ---------------------------------------------------------------- Greek letterforms
// Only the five that stay readable: S Δ Λ Γ Φ. Titles only, and the original is kept so it restores.
const GK = { S: 'Σ', D: 'Δ', L: 'Λ', G: 'Γ', F: 'Φ' };
const SEL = '.brand b,.brand strong,#opTitle,.view > .sub > h1,#v-home h1';
const greekOn = () => local.get('lw-uw-greek') !== '0';
const toGreek = s => s.replace(/[SDLGF]/g, ch => GK[ch] || ch);
function paintGreek() {
  const want = isUW() && greekOn();
  document.querySelectorAll(SEL).forEach(el => {
    if (el.querySelector('input,textarea')) return;
    if (want) {
      const now = el.textContent, had = el.dataset.uwOrig;
      // the app rewrote this title (new page): forget the old one, or we'd paint the wrong name back
      if (had == null || (now !== had && now !== toGreek(had) && now !== toGreek(had.toUpperCase()))) el.dataset.uwOrig = now;
      // titles the CSS already shouts: carve the whole word, not just its first letter
      const upper = getComputedStyle(el).textTransform === 'uppercase';
      const g = toGreek(upper ? el.dataset.uwOrig.toUpperCase() : el.dataset.uwOrig);
      if (el.textContent !== g) el.textContent = g;
    } else if (el.dataset.uwOrig != null) {
      el.textContent = el.dataset.uwOrig; delete el.dataset.uwOrig;
    }
  });
}

// ---------------------------------------------------------------- wiring
function refresh() {
  if (isUW()) { startFire(); startAmb(); } else { stopFire(); stopAmb(); }
  paintGreek();
}
new MutationObserver(refresh).observe(H, { attributes: true, attributeFilter: ['data-theme', 'class'] });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAmb(); else setTimeout(refresh, 400); });
['click', 'keydown'].forEach(ev => addEventListener(ev, () => setTimeout(refresh, 60), { passive: true }));
LW.on && LW.on('ready', () => setTimeout(refresh, 300));
addEventListener('load', () => setTimeout(refresh, 600));

LW.uw = {
  refresh, isUW,
  amb: { get: ambOn, set: v => { local.set('lw-uw-amb', v ? '1' : '0'); v ? startAmb() : stopAmb(); } },
  greek: { get: greekOn, set: v => { local.set('lw-uw-greek', v ? '1' : '0'); paintGreek(); } }
};
}

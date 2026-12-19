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

// ---------------------------------------------------------------- THE GATE · five rivers
// Replaces the Base hero in the Underworld. Each river is one of your tracks:
// the more you did today, the wider and brighter it runs toward the gate.
const RIVERS = [
  { k: 'uni',   n: 'STYX',       c: [210, 16, 42] },
  { k: 'gym',   n: 'PHLEGETHON', c: [255, 106, 18] },
  { k: 'read',  n: 'LETHE',      c: [255, 155, 74] },
  { k: 'write', n: 'ACHERON',    c: [216, 27, 96] },
  { k: 'life',  n: 'COCYTUS',    c: [255, 176, 32] }
];
function gate(canvas, opts) {
  opts = opts || {}; const BEAST = !!opts.beast;   // the Forge gets the bigger, heavier hound
  const x = canvas.getContext('2d'); let alive = true, raf = 0, W = 0, H2 = 0, dpr = 1;
  const O = LW.ops;
  const fit = () => {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = canvas.clientWidth || 320; H2 = canvas.clientHeight || 200;
    canvas.width = W * dpr; canvas.height = H2 * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fit();
  const label = s2 => (greekOn() ? toGreek(s2) : s2);
  // how much ran through each river today
  const flow = r => {
    try {
      if (!O) return 0;
      if (O.isPaused && O.isPaused(r.k)) return -1;          // -1 = a dry bed (UNI during the holidays)
      return Math.max(0, O.todayXP ? O.todayXP(r.k) : 0);
    } catch (e) { return 0; }
  };
  let t0 = performance.now();
  function frame(now) {
    if (!alive || !canvas.isConnected) return;
    if (canvas.clientWidth !== W) fit();
    const t = (now - t0) / 1000;
    x.clearRect(0, 0, W, H2);
    const gx = W / 2, u = Math.min(W, H2 * .82) / 100 * (BEAST ? 1.22 : 1), base = H2 * (BEAST ? .80 : .74);
    const body = BEAST ? 'rgba(30,10,7,.98)' : 'rgba(8,3,4,.98)', rim = BEAST ? 'rgba(255,150,70,.85)' : 'rgba(255,140,60,.5)';
    // the cavern mouth behind him
    const glow = x.createRadialGradient(gx, base - u * 26, 4, gx, base - u * 26, u * 62);
    glow.addColorStop(0, 'rgba(255,106,18,.26)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = glow; x.fillRect(0, 0, W, H2);

    // ---- the five rivers, running up to his feet ----
    let total = 0;
    RIVERS.forEach((r, i) => {
      const v = flow(r), dry = v < 0, strength = dry ? 0 : Math.min(1, v / 90);
      if (!dry) total += v;
      const sx = W * (.08 + i * .21), sy = H2 + 6, mx = gx + (sx - gx) * .18, my = base + u * 2;
      const cxp = sx + (gx - sx) * .25, cyp = base + (H2 - base) * .55;
      const [cr, cg, cb] = r.c;
      const g = x.createLinearGradient(sx, sy, mx, my);
      g.addColorStop(0, `rgba(${cr},${cg},${cb},${dry ? .10 : .18 + strength * .22})`);
      g.addColorStop(1, `rgba(${cr},${cg},${cb},${dry ? .14 : .5 + strength * .45})`);
      x.strokeStyle = g; x.lineWidth = dry ? 1.2 : 2 + strength * 8; x.lineCap = 'round';
      x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(cxp, cyp, mx, my); x.stroke();
      if (!dry && !rm()) {                       // embers riding the current
        const n = 1 + Math.round(strength * 4);
        for (let k = 0; k < n; k++) {
          const pp = ((t * (.18 + strength * .3) + k / n + i * .13) % 1), q = 1 - pp;
          const ax = q * q * sx + 2 * q * pp * cxp + pp * pp * mx;
          const ay = q * q * sy + 2 * q * pp * cyp + pp * pp * my;
          x.globalAlpha = Math.sin(pp * Math.PI) * .9; x.fillStyle = `rgb(${cr},${cg},${cb})`;
          x.beginPath(); x.arc(ax, ay, 1.1 + strength * 1.6, 0, 7); x.fill();
        }
        x.globalAlpha = 1;
      }
      x.font = `600 ${Math.max(7, Math.min(10, W / 46))}px 'Cinzel', Georgia, serif`;
      x.textAlign = 'center'; x.textBaseline = 'bottom';
      x.fillStyle = dry ? 'rgba(180,150,145,.35)' : `rgba(${cr},${cg},${cb},${.5 + strength * .5})`;
      x.fillText(label(r.n), Math.max(26, Math.min(W - 26, sx)), H2 - 3);
    });

    // ---- the hound: three heads, six coals. Brighter the more you did today ----
    if (BEAST) {                                   // the furnace floor he is standing on
      const fg = x.createRadialGradient(gx, base + u * 2, 0, gx, base + u * 2, u * 34);
      fg.addColorStop(0, 'rgba(255,140,40,.40)'); fg.addColorStop(.45, 'rgba(190,40,14,.18)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = fg; x.beginPath(); x.ellipse(gx, base + u * 2, u * 34, u * 9, 0, 0, 7); x.fill();
    }
    const burn = (BEAST ? .8 : .55) + Math.min(.45, total / 170), sway = Math.sin(t * (BEAST ? 1.05 : .7)) * (BEAST ? .055 : .035);
    const S = (fn) => { x.fillStyle = body; x.strokeStyle = rim; x.lineWidth = 1.2; fn(); x.fill(); x.stroke(); };
    const coal = (ex, ey, r2) => {
      const pulse = .6 + .4 * Math.sin(t * 2.1 + ex * .7 + ey);
      const g2 = x.createRadialGradient(ex, ey, 0, ex, ey, r2 * 3.2);
      g2.addColorStop(0, `rgba(255,200,130,${(.9 * burn * pulse).toFixed(3)})`);
      g2.addColorStop(.3, `rgba(255,96,20,${(.7 * burn * pulse).toFixed(3)})`);
      g2.addColorStop(1, 'rgba(255,60,10,0)');
      x.fillStyle = g2; x.beginPath(); x.arc(ex, ey, r2 * 3.2, 0, 7); x.fill();
      x.fillStyle = `rgba(255,232,200,${(.95 * burn).toFixed(3)})`;
      x.beginPath(); x.arc(ex, ey, r2, 0, 7); x.fill();
    };
    // shadow
    const sh = x.createRadialGradient(gx, base + u * 2, u, gx, base + u * 2, u * 30);
    sh.addColorStop(0, 'rgba(0,0,0,.8)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = sh; x.beginPath(); x.ellipse(gx, base + u * 2, u * 30, u * 6, 0, 0, 7); x.fill();
    // haunches, then the two front legs, then the chest over them
    [-1, 1].forEach(sd => S(() => { x.beginPath(); x.ellipse(gx + sd * u * 14, base - u * 8, u * 9, u * 8.5, 0, 0, 7); }));
    [-1, 1].forEach(sd => S(() => {
      const lx = gx + sd * u * 5.5;
      x.beginPath(); x.moveTo(lx - u * 2.6, base - u * 19); x.lineTo(lx + u * 2.6, base - u * 19);
      x.lineTo(lx + u * 2.8, base - u * 1.5); x.quadraticCurveTo(lx + u * 3.4, base, lx, base);
      x.quadraticCurveTo(lx - u * 3.4, base, lx - u * 2.8, base - u * 1.5); x.closePath();
    }));
    S(() => {                                   // chest and shoulders
      const bw = BEAST ? 1.3 : 1;
      x.beginPath(); x.moveTo(gx - u * 12 * bw, base - u * 2);
      x.bezierCurveTo(gx - u * 16 * bw, base - u * 14, gx - u * 15 * bw, base - u * 23, gx - u * 8 * bw, base - u * 26);
      x.bezierCurveTo(gx - u * 3, base - u * 29, gx + u * 3, base - u * 29, gx + u * 8 * bw, base - u * 26);
      x.bezierCurveTo(gx + u * 15 * bw, base - u * 23, gx + u * 16 * bw, base - u * 14, gx + u * 12 * bw, base - u * 2);
      x.closePath();
    });
    if (BEAST) {                                   // slabs of muscle, lit from the coals
      x.save(); x.lineCap = 'round';
      x.strokeStyle = 'rgba(255,170,90,.42)'; x.lineWidth = u * 1.6;
      // two pectoral slabs
      [-1, 1].forEach(sd => { x.beginPath(); x.moveTo(gx + sd * u * 1.6, base - u * 20);
        x.bezierCurveTo(gx + sd * u * 9, base - u * 20, gx + sd * u * 11, base - u * 15, gx + sd * u * 6.5, base - u * 12.5); x.stroke(); });
      // the cap of each shoulder
      x.strokeStyle = 'rgba(255,190,110,.5)'; x.lineWidth = u * 1.3;
      [-1, 1].forEach(sd => { x.beginPath(); x.arc(gx + sd * u * 11.5, base - u * 20, u * 5.2, sd < 0 ? Math.PI * .95 : Math.PI * 1.6, sd < 0 ? Math.PI * 1.45 : Math.PI * 2.1); x.stroke(); });
      // a thick forelimb either side
      x.strokeStyle = 'rgba(255,150,70,.3)'; x.lineWidth = u * 1.2;
      [-1, 1].forEach(sd => { x.beginPath(); x.moveTo(gx + sd * u * 12, base - u * 17); x.quadraticCurveTo(gx + sd * u * 13.5, base - u * 8, gx + sd * u * 11, base - u * 2); x.stroke(); });
      x.restore();
    }
    // firelight catching the top of his shoulders
    x.save(); x.beginPath(); x.moveTo(gx - u * 13, base - u * 20);
    x.bezierCurveTo(gx - u * 8, base - u * 27.5, gx + u * 8, base - u * 27.5, gx + u * 13, base - u * 20);
    x.strokeStyle = 'rgba(255,150,70,.35)'; x.lineWidth = u * .9; x.stroke(); x.restore();
    // tail
    x.beginPath(); x.moveTo(gx + u * 19, base - u * 8);
    x.quadraticCurveTo(gx + u * 29, base - u * 14, gx + u * 25, base - u * 24);
    x.lineWidth = u * 2.4; x.strokeStyle = body; x.stroke();
    x.lineWidth = 1; x.strokeStyle = rim; x.stroke();
    // three necks fanning out of the shoulders
    const HEADS = BEAST ? [[-16, -33, -1], [0, -41, 0], [16, -33, 1]] : [[-14, -30, -1], [0, -38, 0], [14, -30, 1]];
    HEADS.forEach(([hx, hy, dir]) => {
      const tx = gx + hx * u, ty = base + hy * u;
      x.beginPath(); x.moveTo(gx + hx * u * .3, base - u * 22);
      x.quadraticCurveTo(gx + hx * u * .7, base + hy * u * .55, tx, ty + u * 4);
      x.lineWidth = u * (dir ? 7 : 8) * (BEAST ? 1.25 : 1); x.strokeStyle = body; x.lineCap = 'round'; x.stroke();
      x.lineWidth = 1; x.strokeStyle = rim; x.stroke();
    });
    // the heads: the outer two in profile, the middle one looking straight at you
    HEADS.forEach(([hx, hy, dir]) => {
      const tx = gx + hx * u, ty = base + hy * u;
      x.save(); x.translate(tx, ty); x.rotate(sway * dir); const hs = (dir ? 1.12 : 1.3) * (BEAST ? 1.12 : 1); x.scale(hs, hs);
      if (dir) {
        x.scale(dir, 1); x.rotate(-.36);
        if (BEAST) {
          S(() => {                                // skull and upper muzzle
            x.beginPath(); x.moveTo(-u * 6.5, u * 1);
            x.bezierCurveTo(-u * 7.5, -u * 5, -u * 3, -u * 8.4, u * 1.2, -u * 7.6);
            x.bezierCurveTo(u * 4.2, -u * 7, u * 5.2, -u * 4.4, u * 9.2, -u * 3.8);
            x.lineTo(u * 10.2, -u * .6); x.lineTo(u * 4.4, u * .4);
            x.bezierCurveTo(u * 1.5, u * .8, -u * 3, u * 1.4, -u * 6.5, u * 1); x.closePath();
          });
          S(() => {                                // the lower jaw, dropped open
            x.beginPath(); x.moveTo(-u * 4.5, u * 1.8);
            x.lineTo(u * 4.2, u * 3.2); x.lineTo(u * 8.4, u * 4.6); x.lineTo(u * 7.4, u * 6);
            x.bezierCurveTo(u * 2, u * 6.4, -u * 3, u * 5.4, -u * 5.6, u * 3.4); x.closePath();
          });
          x.save(); x.strokeStyle = 'rgba(255,200,130,.75)'; x.lineWidth = Math.max(1, u * .22);
          x.beginPath();                            // teeth in the gap
          for (let i = 0; i < 5; i++) { const fx = u * (1.4 + i * 1.7); x.moveTo(fx, u * (.5 + i * .18)); x.lineTo(fx + u * .5, u * (2.1 + i * .3)); }
          x.stroke(); x.restore();
          S(() => {                                // a heavy ear, up and out
            x.beginPath(); x.moveTo(-u * .8, -u * 7.4); x.lineTo(u * 2.2, -u * 14.6); x.lineTo(u * 4.8, -u * 6.2); x.closePath();
          });
        } else {
        S(() => {                                  // skull + muzzle, facing out and up
          x.beginPath(); x.moveTo(-u * 6, u * 1.5);
          x.bezierCurveTo(-u * 7, -u * 4, -u * 3, -u * 7, u * 1, -u * 6.5);
          x.bezierCurveTo(u * 4, -u * 6, u * 5, -u * 4.2, u * 9, -u * 3.4);
          x.lineTo(u * 9.8, -u * .2); x.lineTo(u * 4.6, u * 1.6);
          x.bezierCurveTo(u * 3, u * 3.4, -u * 2, u * 4.2, -u * 6, u * 1.5); x.closePath();
        });
        S(() => { x.beginPath(); x.moveTo(-u * 3.2, -u * 6); x.lineTo(-u * 5.4, -u * 13.5); x.lineTo(u * 1, -u * 7.2); x.closePath(); });
        }
        coal(u * 3.4, -u * 3, u * .9);
      } else {
        S(() => {                                  // face on
          x.beginPath(); x.moveTo(-u * 6.4, -u * 2);
          x.bezierCurveTo(-u * 6.8, -u * 7, -u * 4, -u * 9, 0, -u * 9);
          x.bezierCurveTo(u * 4, -u * 9, u * 6.8, -u * 7, u * 6.4, -u * 2);
          x.bezierCurveTo(u * 6, u * 2.6, u * 3.4, u * 5, 0, u * 5);
          x.bezierCurveTo(-u * 3.4, u * 5, -u * 6, u * 2.6, -u * 6.4, -u * 2); x.closePath();
        });
        [-1, 1].forEach(sd => S(() => {            // ears
          x.beginPath(); x.moveTo(sd * u * 3.6, -u * 8);
          x.lineTo(sd * u * 5.4, -u * 13.5); x.lineTo(sd * u * 6.6, -u * 6.6); x.closePath();
        }));
        S(() => { x.beginPath(); x.moveTo(-u * 2.6, u * 2); x.lineTo(u * 2.6, u * 2); x.lineTo(u * 2, u * 6.4); x.lineTo(-u * 2, u * 6.4); x.closePath(); });
        coal(-u * 2.8, -u * 3.4, u * 1); coal(u * 2.8, -u * 3.4, u * 1);
      }
      x.restore();
      if (BEAST && !dir && !rm()) {                 // breath off the middle head
        for (let i = 0; i < 5; i++) {
          const pp = ((t * .35 + i / 5) % 1);
          x.globalAlpha = (1 - pp) * .3;
          x.fillStyle = 'rgba(255,150,70,1)';
          x.beginPath(); x.arc(tx + u * (2 + pp * 11), ty + u * (5 + pp * 5), u * (1.2 + pp * 3.4), 0, 7); x.fill();
        }
        x.globalAlpha = 1;
      }
    });
    x.lineCap = 'round';
    if (!rm()) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

// ---------------------------------------------------------------- wiring
function refresh() {
  if (isUW()) { startFire(); startAmb(); } else { stopFire(); stopAmb(); }
  paintGreek();
}
let lastTheme = H.dataset.theme;
new MutationObserver(() => {
  refresh();
  if (H.dataset.theme !== lastTheme) {
    lastTheme = H.dataset.theme;
    // the Base hero swaps between the binary wolf and the Gate: redraw it
    try { const O = LW.ops; if (O && O.onOp && O.onOp('oghome')) O.open('oghome'); } catch (e) {}
  }
}).observe(H, { attributes: true, attributeFilter: ['data-theme', 'class'] });
document.addEventListener('visibilitychange', () => { if (document.hidden) stopAmb(); else setTimeout(refresh, 400); });
['click', 'keydown'].forEach(ev => addEventListener(ev, () => setTimeout(refresh, 60), { passive: true }));
LW.on && LW.on('ready', () => setTimeout(refresh, 300));
addEventListener('load', () => setTimeout(refresh, 600));

LW.uw = {
  refresh, isUW, gate,
  amb: { get: ambOn, set: v => { local.set('lw-uw-amb', v ? '1' : '0'); v ? startAmb() : stopAmb(); } },
  greek: { get: greekOn, set: v => { local.set('lw-uw-greek', v ? '1' : '0'); paintGreek(); } }
};
}

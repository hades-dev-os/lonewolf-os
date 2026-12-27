// LONEWOLF OS · CERBERUS 3D circuit view (v5.0) · ES module, loaded only when you open a design
// Everything here is drawn from plain shapes (no downloaded models): boards, breadboard, parts, jumper wires.
// Interactive: orbit / zoom / pan, hover + tap any part or wire, blueprint mode, exploded view, simulation.
import * as THREE from './libs/three/three.module.min.js';
import { OrbitControls } from './libs/three/OrbitControls.js';

const C = LW.circuit;
const mat = (color, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.55, metalness: 0.05 }, o));
const at = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
const cyl = (r1, r2, h, m, seg = 20) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m);
function label(text, { size = 3.2, color = '#e8ffe0', bg = 'rgba(0,0,0,.65)' } = {}) {
  const c = document.createElement('canvas'), x = c.getContext('2d'), fs = 48; x.font = `600 ${fs}px JetBrains Mono, monospace`; const w = Math.ceil(x.measureText(text).width) + 28; c.width = w; c.height = fs + 22;
  x.font = `600 ${fs}px JetBrains Mono, monospace`; x.fillStyle = bg; x.beginPath(); x.roundRect ? x.roundRect(0, 0, w, c.height, 14) : x.rect(0, 0, w, c.height); x.fill(); x.fillStyle = color; x.textBaseline = 'middle'; x.fillText(text, 14, c.height / 2 + 2);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); s.scale.set(size * w / c.height, size, 1); s.renderOrder = 10; return s;
}
const legs = (g, pts, color = 0xbfc4c8) => pts.forEach(([x1, z1, x2, z2, h]) => { const a = new THREE.Vector3(x1, 8.6, z1), b = new THREE.Vector3(x2, h, z2), m = cyl(0.25, 0.25, a.distanceTo(b), mat(color, { metalness: .8, roughness: .3 }), 6); m.position.copy(a).add(b).multiplyScalar(.5); m.lookAt(b); m.rotateX(Math.PI / 2); g.add(m); });

// ---------------------------------------------------------------- builders (one per part type)
function buildBoard(p, d) {
  const B = C.BOARDS[p.key], g = new THREE.Group(), w = B.w, l = B.l;
  g.add(at(box(w, 1.6, l, mat(B.color)), 0, 2.4, 0));
  if (p.key === 'uno') { const ic = box(8, 3, 35, mat(0x111111)); ic.position.set(-2, 4.5, 4); g.add(ic); const usb = box(12, 11, 16, mat(0xb8bcc2, { metalness: .8 })); usb.position.set(-w / 2 + 6, 8, -l / 2 + 8); g.add(usb); }
  else { const sh = box(w * 0.62, 3, 16, mat(0xc9ced4, { metalness: .9, roughness: .25 })); sh.position.set(0, 4.6, -l / 2 + 13); g.add(sh); const ant = box(w * 0.62, 0.6, 6, mat(0x0c2a5a)); ant.position.set(0, 3.5, -l / 2 + 3); g.add(ant); const usb = box(8, 3, 6, mat(0xb8bcc2, { metalness: .8 })); usb.position.set(0, 4.3, l / 2 - 2.5); g.add(usb); const chip = box(5, 1.5, 5, mat(0x111111)); chip.position.set(0, 3.9, 8); g.add(chip); }
  // headers
  const pinM = mat(0xd4af37, { metalness: .9, roughness: .3 }), hdrM = mat(0x0a0a0a);
  [[B.right, 1], [B.left, -1]].forEach(([list, side]) => { const hx = side * (w / 2 - 1.6), n = list.length; const h = box(2.4, 2.4, n * 2.54, hdrM); h.position.set(hx, 4.2, 0); g.add(h);
    list.forEach((name, i) => { const pin = box(0.64, 3, 0.64, pinM); pin.position.set(hx, 5.6, -(n - 1) * 1.27 + i * 2.54); g.add(pin); }); });
  // labels for the pins this design uses
  const used = new Set(d.wires.flatMap(wr => [wr.a, wr.b]).filter(e => e.part === 'board').map(e => e.pin)), done = new Set();
  [[B.right, 1], [B.left, -1]].forEach(([list, side]) => list.forEach((name, i) => { if (!used.has(name) || done.has(name)) return; done.add(name); const s = label(name, { size: 2.6, color: /GND/.test(name) ? '#cfcfcf' : /3V3|VIN|5V/.test(name) ? '#ff8a6a' : '#7cff4f' }); s.position.set(side * (w / 2 + 6), 7, -(list.length - 1) * 1.27 + i * 2.54); g.add(s); s.userData.pinLabel = 1; }));
  const nm = label(B.short, { size: 3, color: '#ffffff', bg: 'rgba(0,0,0,0)' }); nm.position.set(0, 3.4, 2); nm.material.depthTest = true; g.add(nm);
  return g;
}
function buildBreadboard(p) {
  const g = new THREE.Group(), w = p.w, dpt = p.d;
  g.add(at(box(w, 8.5, dpt, mat(0xf2f0ea, { roughness: .8 })), 0, 4.25, 0));
  const groove = box(w - 2, 0.6, 2.2, mat(0xd8d4ca)); groove.position.set(0, 8.4, (p.rails ? -dpt / 2 + 10.5 : -dpt / 2 + 3.5) + 4 * 2.54 + 1.27 + 3.81); g.add(groove);
  // holes (instanced for speed)
  const hole = new THREE.BoxGeometry(1.1, 0.3, 1.1), hm = new THREE.MeshBasicMaterial({ color: 0x262626 }), spots = [];
  for (let c = 0; c < p.cols; c++) for (let r = 0; r < 10; r++) { const [x, z] = p.hole(c, r); spots.push([x, z]); }
  if (p.rails) ['top', 'bot'].forEach(wh => ['-', '+'].forEach(sg => { for (let c = 0; c < p.cols; c++) if (c % 6 !== 5) spots.push([p.holeX(c), p.railZ(wh, sg)]); }));
  const inst = new THREE.InstancedMesh(hole, hm, spots.length), m4 = new THREE.Matrix4(); spots.forEach(([x, z], i) => { m4.makeTranslation(x, 8.55, z); inst.setMatrixAt(i, m4); }); g.add(inst);
  if (p.rails) ['top', 'bot'].forEach(wh => { [['-', 0x2a6bff], ['+', 0xe0302f]].forEach(([sg, col]) => { const z = p.railZ(wh, sg), off = (wh === 'top' ? -1 : 1) * (sg === '-' ? -1.6 : 1.6) * (wh === 'top' ? 1 : 1); const ln = box(w - 6, 0.15, 0.35, new THREE.MeshBasicMaterial({ color: col })); ln.position.set(0, 8.56, z + (sg === '+' ? (wh === 'top' ? 1.6 : -1.6) : (wh === 'top' ? -1.6 : 1.6))); g.add(ln); }); });
  return g;
}
function buildLED(p, d) { const g = new THREE.Group(), L = p.legs, col = new THREE.Color(p.color || '#ff2a2a');
  const body = cyl(2.5, 2.5, 5.4, mat(col, { transparent: true, opacity: .78, emissive: col, emissiveIntensity: .08 })); body.position.set((L.A.x + L.K.x) / 2, 15.5, L.A.z); g.add(body); const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), body.material); dome.position.set(body.position.x, 18.2, L.A.z); g.add(dome); const rim = cyl(2.9, 2.9, 1, body.material); rim.position.set(body.position.x, 13.2, L.A.z); g.add(rim);
  legs(g, [[L.A.x, L.A.z, body.position.x - .8, L.A.z, 12.8], [L.K.x, L.K.z, body.position.x + .8, L.K.z, 12.8]]);
  // resistor
  const rx = (L.R1.x + L.R2.x) / 2, rz = L.R1.z, rb = cyl(1.1, 1.1, 6.5, mat(0xd9c39a), 14); rb.rotation.z = Math.PI / 2; rb.position.set(rx, 11, rz); g.add(rb);
  const bands = p.res === 220 ? [0xe0302f, 0xe0302f, 0x6b3a1e] : p.res === 330 ? [0xff8800, 0xff8800, 0x6b3a1e] : p.res === 150 ? [0x6b3a1e, 0x2ecc40, 0x6b3a1e] : [0x6b3a1e, 0x111111, 0x6b3a1e];
  [...bands, 0xd4af37].forEach((c, i) => { const b = cyl(1.15, 1.15, .55, mat(c), 14); b.rotation.z = Math.PI / 2; b.position.set(rx - 2 + i * 1.3, 11, rz); g.add(b); });
  legs(g, [[L.R1.x, rz, rx - 3.2, rz, 11], [L.R2.x, rz, rx + 3.2, rz, 11]]);
  g.userData.glow = body; return g; }
function buildButton(p) { const g = new THREE.Group(), L = p.legs, cx = (L.A.x + L.B.x) / 2, cz = (L.A.z + L.C.z) / 2; const b = box(6.4, 3.5, 6.4, mat(0x222222)); b.position.set(cx, 10.4, cz); g.add(b); const k = cyl(1.8, 1.8, 1.6, mat(0x111111)); k.position.set(cx, 12.9, cz); g.add(k); g.userData.press = k; return g; }
function buildBuzzer(p) { const g = new THREE.Group(), L = p.legs, cx = (L.P.x + L.N.x) / 2; const b = cyl(6, 6, 9, mat(0x111111), 28); b.position.set(cx, 13.2, L.P.z); g.add(b); const t = cyl(1, 1, .3, mat(0x333333)); t.position.set(cx, 17.8, L.P.z); g.add(t); const s = label('+', { size: 2.4 }); s.position.set(L.P.x, 19, L.P.z); g.add(s); return g; }
function buildPot(p) { const g = new THREE.Group(), L = p.legs; const b = box(10, 6, 9.5, mat(0x1f5fbf)); b.position.set(L.W.x, 12, L.W.z + 3); g.add(b); const k = cyl(3, 3, 6, mat(0xdddddd)); k.position.set(L.W.x, 18, L.W.z + 3); g.add(k); g.userData.knob = k; return g; }
function pcb(p, color, h = 1.6) { const g = new THREE.Group(); const b = box(p.w, h, p.l, mat(color)); b.position.y = h / 2 + 1; g.add(b); return g; }
function hdrRow(g, p, n, facing, y = 3.2) { const hm = mat(0x0a0a0a), pm = mat(0xd4af37, { metalness: .9 }); const h = box(n * 2.54, 2.4, 2.4, hm); h.position.set(0, y, facing * (p.l / 2 - 2)); g.add(h); for (let i = 0; i < n; i++) { const q = box(.64, 4.5, .64, pm); q.position.set(-(n - 1) * 1.27 + i * 2.54, y + 1.6, facing * (p.l / 2 - 2)); g.add(q); } }
function buildL298N(p) { const g = pcb(p, 0xb3171d); for (let i = 0; i < 9; i++) { const f = box(1.2, 16, 18, mat(0x111111, { metalness: .6 })); f.position.set(-10 + i * 2.5, 10.5, -4); g.add(f); } const ch = box(15, 9, 4, mat(0x222222)); ch.position.set(0, 6, 6); g.add(ch);
  [[-p.w / 2 + 3.5, -6, 2], [p.w / 2 - 3.5, -6, 2], [-3, p.l / 2 - 3.5, 3]].forEach(([x, z, n], k) => { const t = box(k < 2 ? 7 : 15, 9, k < 2 ? 10 : 7, mat(0x1b5fd6)); t.position.set(k < 2 ? x : -3, 5.5, k < 2 ? -3.5 : z); g.add(t); });
  hdrRow(g, p, 6, -1); const cap = cyl(3, 3, 9, mat(0x1d1d6b)); cap.position.set(14, 6.5, 12); g.add(cap); return g; }
// printed silkscreen text lying flat on a board
function decal(text, w, h, { color = '#ffffff', font = 'bold 44px Arial', align = 'center' } = {}) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(32, Math.round(512 * h / w)); const x = c.getContext('2d');
  x.fillStyle = color; x.font = font; x.textAlign = align; x.textBaseline = 'middle'; const ln = String(text).split('\n');
  ln.forEach((t, i) => x.fillText(t, align === 'center' ? 256 : 8, c.height * (i + .5) / ln.length));
  const tx = new THREE.CanvasTexture(c); tx.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; return m; }
// your red 1-channel module: screw terminals DC+/DC-/IN (control, toward the breadboard) and NC/COM/NO (switch side), H/L trigger jumper
function screwBlock(labels) { const g = new THREE.Group(); const b = box(15.5, 9, 8, mat(0x1f6fe0)); b.position.y = 6.5; g.add(b);
  labels.forEach((_, i) => { const x = (i - 1) * 5; const hole = cyl(1.9, 1.9, .6, mat(0x0d2d66), 16); hole.position.set(x, 11.1, 1.2); g.add(hole); const sc = cyl(1.6, 1.6, .9, mat(0xc9ced4, { metalness: .9, roughness: .25 }), 16); sc.position.set(x, 11.2, 1.2); g.add(sc); const sl = box(2.6, .4, .45, mat(0x555a60)); sl.position.set(x, 11.7, 1.2); sl.rotation.y = .7; g.add(sl); const mouth = box(3.4, 2.6, .6, mat(0x0d2d66)); mouth.position.set(x, 5, -4.1); g.add(mouth); });
  return g; }
function buildRelay1(p) { const g = new THREE.Group(), W = p.w, L = p.l;
  const b = box(W, 1.6, L, mat(0xb81d1d, { roughness: .6 })); b.position.y = 1.8; g.add(b);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const r = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.6, 18), mat(0xf2f2f2)); r.rotation.x = -Math.PI / 2; r.position.set(sx * (W / 2 - 3), 2.65, sz * (L / 2 - 3)); g.add(r); });
  const ctl = screwBlock(['IN', 'DC-', 'DC+']); ctl.position.set(0, 2.6, -L / 2 + 6); ctl.rotation.y = Math.PI; g.add(ctl);
  const ld = screwBlock(['NO', 'COM', 'NC']); ld.position.set(0, 2.6, L / 2 - 6); g.add(ld);
  const rel = box(19, 15.5, 15, mat(0x1d5fcf)); rel.position.set(0, 10.4, 4); g.add(rel);
  const rt = decal('5VDC\nJQC-3FF-S-Z', 15, 9, { font: 'bold 70px Arial' }); rt.position.set(0, 18.2, 4); g.add(rt);
  const opto = box(5, 3, 6.5, mat(0x161616)); opto.position.set(-2, 4.1, -10); g.add(opto);
  const jh = box(2.6, 4, 7.6, mat(0x111111)); jh.position.set(-W / 2 + 4, 4.6, -10); g.add(jh); const jc = box(2.8, 3, 3.4, mat(0x222222)); jc.position.set(-W / 2 + 4, 6.4, -12); g.add(jc);
  const hl = decal('L       H', 7.5, 3, { font: 'bold 120px Arial' }); hl.rotation.z = Math.PI / 2; hl.position.set(-W / 2 + 7, 2.7, -10); g.add(hl);
  const led = cyl(.9, .9, 1, mat(0x330000, { emissive: 0xff0000, emissiveIntensity: 0 })); led.position.set(4, 3.2, -10); g.add(led);
  const pwr = cyl(.9, .9, 1, mat(0x330000, { emissive: 0xff2020, emissiveIntensity: 1.4 })); pwr.position.set(W / 2 - 3.5, 3.2, -8); g.add(pwr);
  const t1 = decal('IN   DC-   DC+', 14.5, 2.6, { font: 'bold 72px Arial' }); t1.position.set(0, 2.7, -L / 2 + 1.5); g.add(t1);
  const t2 = decal('NO   COM   NC', 14.5, 2.6, { font: 'bold 72px Arial' }); t2.position.set(0, 2.7, L / 2 - 1.5); g.add(t2);
  const t3 = decal('LED1  PWR', 12, 2.4, { font: 'bold 90px Arial' }); t3.position.set(5, 2.7, -6.4); g.add(t3);
  g.userData.leds = [led]; return g; }
function buildRelay(p) { if ((p.chan || 1) === 1) return buildRelay1(p); const g = pcb(p, 0x0b4a8c); for (let i = 0; i < p.chan; i++) { const x = -p.w / 2 + 10 + i * ((p.w - 14) / Math.max(1, p.chan)) + 2; const r = box(10, 15, 19, mat(0x1f6fe0)); r.position.set(x, 10, -4); g.add(r); const t = box(10, 9, 7, mat(0x1b5fd6)); t.position.set(x, 5.5, -p.l / 2 + 4); g.add(t); const led = cyl(.9, .9, 1, mat(0x330000, { emissive: 0xff0000, emissiveIntensity: 0 })); led.position.set(x, 3, 12); g.add(led); (g.userData.leds ||= []).push(led); } hdrRow(g, p, p.chan + 2, 1); return g; }
function buildULN(p) { const g = pcb(p, 0x1d6b2f); const ic = box(7, 3, 19, mat(0x111111)); ic.position.set(-6, 3.5, 0); g.add(ic); const s = box(13, 7, 6, mat(0xf2f2f2)); s.position.set(p.w / 2 - 9, 5, p.l / 2 - 4); g.add(s); for (let i = 0; i < 4; i++) { const l = cyl(1, 1, 1.4, mat(0x330000, { emissive: 0xff0000, emissiveIntensity: 0 })); l.position.set(6 + (i % 2) * 4, 3.2, -6 + Math.floor(i / 2) * 4); g.add(l); (g.userData.leds ||= []).push(l); } hdrRow(g, p, 6, -1); return g; }
function buildServo(p) { const g = new THREE.Group(); const b = box(23, 22, 12.5, mat(0x1f5fbf)); b.position.y = 12; g.add(b); const t = box(32, 2.5, 12.5, mat(0x1f5fbf)); t.position.y = 17; g.add(t); const s = cyl(2.6, 2.6, 4, mat(0xf2f2f2)); s.position.set(-5, 25, 0); g.add(s); const horn = new THREE.Group(); const hb = box(20, 1.6, 4, mat(0xf2f2f2)); hb.position.x = 6; horn.add(hb); horn.position.set(-5, 27.5, 0); g.add(horn); g.userData.horn = horn; return g; }
function buildSonar(p) { const g = pcb(p, 0x1f5fbf); [-13, 13].forEach(x => { const c = cyl(8, 8, 12, mat(0xc9ced4, { metalness: .8 }), 28); c.rotation.x = Math.PI / 2; c.position.set(x, 7, -3); g.add(c); const m = cyl(6.5, 6.5, .5, mat(0x222222)); m.rotation.x = Math.PI / 2; m.position.set(x, 7, -9.3); g.add(m); }); hdrRow(g, p, 4, -1); return g; }
function buildDHT(p) { const g = new THREE.Group(); const b = box(p.w, 7, p.l, mat(0x2a7bd6)); b.position.y = 4.5; g.add(b); for (let i = 0; i < 4; i++) { const s = box(p.w - 3, .5, 1, mat(0x174a8c)); s.position.set(0, 8.1, -4 + i * 2.6); g.add(s); } hdrRow(g, p, 3, 1, 2.5); return g; }
function buildOLED(p) { const g = pcb(p, 0x1f3f8f); const s = box(25, .8, 14, mat(0x050505, { emissive: 0x39ff14, emissiveIntensity: 0 })); s.position.set(0, 2.8, -2); g.add(s); g.userData.screen = s; hdrRow(g, p, 4, 1); return g; }
// mini 5V fan: square frame standing upright, blades spin around x (same axis as the wheel)
function buildFan(p) { const outer = new THREE.Group(), g = new THREE.Group(), dark = mat(0x1c1c1f), fr = new THREE.Group(); g.rotation.y = Math.PI / 2; outer.add(g);
  [[0, 15, 0, 30, 2.5], [0, -15, 0, 30, 2.5]].forEach(([, y, , w, h]) => { const b = box(8, h, w, dark); b.position.set(0, 16 + y, 0); fr.add(b); });
  [[-15], [15]].forEach(([z]) => { const b = box(8, 30, 2.5, dark); b.position.set(0, 16, z); fr.add(b); });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(13, 1, 8, 40), dark); ring.rotation.y = Math.PI / 2; ring.position.y = 16; fr.add(ring); g.add(fr);
  const sh = new THREE.Group(); const hub = cyl(4.5, 4.5, 6, mat(0x2a2a2e), 18); hub.rotation.z = Math.PI / 2; sh.add(hub);
  const st = new THREE.Mesh(new THREE.CircleGeometry(3.6, 18), mat(0xe0b45c)); st.position.x = 3.1; st.rotation.y = Math.PI / 2; sh.add(st);
  for (let i = 0; i < 7; i++) { const bl = box(1, 9, 4.5, mat(0x3a3a40)); bl.position.y = 7.5; const arm = new THREE.Group(); arm.add(bl); bl.rotation.y = .5; arm.rotation.x = i / 7 * Math.PI * 2; sh.add(arm); }
  sh.position.y = 16; g.add(sh); outer.userData.spin = sh; return outer; }
// 113 kHz atomizer: small driver PCB + leads to a piezo disc sitting on a wicked glass vial. Fog rises in Simulate when the relay is ON.
function buildAtomizer(p) { const g = new THREE.Group();
  const pcbM = box(p.w, 1.6, p.l, mat(0x14532d)); pcbM.position.y = 1; g.add(pcbM);
  const coil = cyl(3.2, 3.2, 4, mat(0x2a2a2a), 16); coil.position.set(-6, 3.8, 2); g.add(coil);
  const ic = box(5, 1.2, 4, mat(0x111111)); ic.position.set(4, 2.4, 3); g.add(ic);
  const cap = cyl(2.4, 2.4, 5, mat(0x2140a0), 14); cap.position.set(9, 4.3, -4); g.add(cap);
  const term = box(7, 5, 5, mat(0x1f6fe0)); term.position.set(-p.w / 2 + 5, 3.5, -p.l / 2 + 4); g.add(term);
  // the vial with wick + disc, beside the board
  const vial = new THREE.Group(); vial.position.set(p.w / 2 + 16, 0, 0); g.add(vial);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 26, 28, 1, true), new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, transparent: true, opacity: .28, roughness: .05, metalness: 0, side: THREE.DoubleSide })); glass.position.y = 13; vial.add(glass);
  const water = cyl(7.6, 7.6, 15, new THREE.MeshStandardMaterial({ color: 0x6fc3ff, transparent: true, opacity: .45 }), 24); water.position.y = 7.6; vial.add(water);
  const wick = cyl(2.2, 2.2, 24, mat(0xf3efe6, { roughness: 1 }), 12); wick.position.y = 13; vial.add(wick);
  const ring = cyl(9.6, 9.6, 1.2, mat(0xc9a14e, { metalness: .8, roughness: .3 }), 32); ring.position.y = 26.6; vial.add(ring);
  const disc = cyl(7.4, 7.4, 1.3, mat(0xd7dbe0, { metalness: .9, roughness: .25 }), 32); disc.position.y = 27.2; vial.add(disc);
  const mesh = cyl(2.6, 2.6, 1.4, mat(0x888888, { metalness: .6 }), 18); mesh.position.y = 27.4; vial.add(mesh);
  [-1, 1].forEach(sd => { const pts = [new THREE.Vector3(-p.w / 2 - 16 + p.w - 4, 2, sd * 3), new THREE.Vector3(-10, 14, sd * 3), new THREE.Vector3(-8, 27, sd * 3)]; const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, .5, 6), mat(sd < 0 ? 0xdd2222 : 0x222222)); vial.add(tube); });
  // fog: soft particles above the disc
  const fogG = new THREE.Group(); fogG.position.y = 28; fogG.visible = false;
  for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1.2 + Math.random() * 2.2, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .4, depthWrite: false })); m.position.set((Math.random() - .5) * 4, Math.random() * 40, (Math.random() - .5) * 4); fogG.add(m); }
  vial.add(fogG); g.userData.mist = fogG;
  if (p.press) { const btn = box(6, 2.4, 6, mat(0xdddddd)); btn.position.set(8, 2.8, 4); g.add(btn); const capb = cyl(1.8, 1.8, 1.2, mat(0x222222), 14); capb.position.set(8, 4.4, 4); g.add(capb);
    const usb = box(6, 3, 8, mat(0xb8bcc2, { metalness: .8, roughness: .3 })); usb.position.set(-4, 3, p.l / 2 + 2); g.add(usb);
    const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-4, 3, p.l / 2 + 6), new THREE.Vector3(-2, 2, p.l / 2 + 22), new THREE.Vector3(8, 1.5, p.l / 2 + 40)]), 20, 1.3, 8), mat(0x111111)); g.add(cab);
    const plug = box(12, 4, 8, mat(0x1a1a1a)); plug.position.set(14, 2.5, p.l / 2 + 44); g.add(plug); }
  return g; }
function buildMotor(p) { if (p.fan) return buildFan(p); const g = new THREE.Group(); const gb = box(22, 18, 37, mat(0xf2c200)); gb.position.y = 10; g.add(gb); const m = cyl(10, 10, 26, mat(0xc9ced4, { metalness: .8 }), 24); m.rotation.x = Math.PI / 2; m.position.set(0, 12, -27); g.add(m); const sh = new THREE.Group(); const wheel = cyl(16, 16, 7, mat(0x1a1a1a), 30); wheel.rotation.z = Math.PI / 2; sh.add(wheel); const hub = cyl(5, 5, 7.4, mat(0xf2c200), 14); hub.rotation.z = Math.PI / 2; sh.add(hub); for (let i = 0; i < 6; i++) { const sp = box(7.6, 1.5, 24, mat(0x333333)); sp.rotation.x = i * Math.PI / 6; sh.add(sp); } sh.position.set(p.x < 0 ? -16 : 16, 12, 6); g.add(sh); g.userData.spin = sh; return g; }
function buildStepper(p) { const g = new THREE.Group(); const b = cyl(14, 14, 19, mat(0xc9ced4, { metalness: .75 }), 32); b.position.y = 10; g.add(b); const cap = cyl(14.2, 14.2, 2, mat(0x2e57c7), 32); cap.position.y = 20.5; g.add(cap); const sh = new THREE.Group(); const s1 = cyl(2.5, 2.5, 9, mat(0xdddddd)); s1.position.y = 4.5; sh.add(s1); const f = box(5, 7, 1.5, mat(0xdddddd)); f.position.y = 8; sh.add(f); sh.position.set(0, 21, 7); g.add(sh); const ears = box(42, 1, 7, mat(0xc9ced4, { metalness: .8 })); ears.position.y = 20; g.add(ears); g.userData.spinY = sh; return g; }
function buildBattery(p) { const g = new THREE.Group(); const h = box(p.w, 12, p.l, mat(0x111111)); h.position.y = 6; g.add(h); [-9.5, 9.5].forEach(z => { if (Math.abs(z) > p.l / 2) return; }); for (let i = 0; i < 2; i++) { const c = cyl(9, 9, 34, mat(i ? 0x2e57c7 : 0x1f8a4c), 24); c.rotation.z = Math.PI / 2; c.position.set(0, 12, -5 + i * 10); c.scale.set(1, 1, .55); g.add(c); } const s = label(p.kind.replace(/ \(.*/, ''), { size: 3 }); s.position.set(0, 24, 0); g.add(s); return g; }
function buildCustom(p) { const g = pcb(p, 0x5b2a86); hdrRow(g, p, Math.max(1, p.pins.length), p.side === 'top' ? 1 : -1); const s = label(p.name, { size: 2.8 }); s.position.set(0, 9, 0); g.add(s); return g; }
const BUILD = { atomizer: buildAtomizer, board: buildBoard, breadboard: buildBreadboard, led: buildLED, button: buildButton, buzzer: buildBuzzer, pot: buildPot, l298n: buildL298N, relay: buildRelay, uln2003: buildULN, servo: buildServo, hcsr04: buildSonar, dht11: buildDHT, oled: buildOLED, dcmotor: buildMotor, stepper: buildStepper, battery: buildBattery, custom: buildCustom };

// ---------------------------------------------------------------- wires: arched jumpers, height staggered so they never clip each other
function buildWire(w, i, da, db) {
  const a = new THREE.Vector3(w.a.x + (da ? da.x : 0), w.a.y || 8, w.a.z + (da ? da.z : 0)), b = new THREE.Vector3(w.b.x + (db ? db.x : 0), w.b.y || 8, w.b.z + (db ? db.z : 0)), dist = a.distanceTo(b);
  const lift = w.kind === 'MM' && dist < 30 ? 3 + dist * .08 : 10 + Math.min(28, dist * .22) + (i % 6) * 1.6;
  const pts = [a, a.clone().add(new THREE.Vector3(0, lift * .55, 0)), a.clone().lerp(b, .5).add(new THREE.Vector3(0, lift, 0)), b.clone().add(new THREE.Vector3(0, lift * .55, 0)), b];
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), g = new THREE.Group();
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, w.kind === 'lead' || w.kind === 'cable' ? .55 : .45, 8), mat(new THREE.Color(w.color), { roughness: .45 }));
  g.add(tube); g.userData.tube = tube;
  // dupont housings at the ends (female = longer black sleeve)
  [[a, w.kind === 'FF' || (w.kind === 'MF' && w.a.part !== 'bb' && !w.a.part.startsWith('led'))], [b, w.kind === 'FF']].forEach(([p, fem]) => { if (w.kind === 'lead' || w.kind === 'cable') return; const h = box(2.5, fem ? 7 : 5, 2.5, mat(0x111111)); h.position.copy(p).add(new THREE.Vector3(0, fem ? 3.2 : 2.6, 0)); g.add(h); });
  g.userData.curve = curve; return g;
}

// ---------------------------------------------------------------- the viewer
export function mount(host, d, onPick) {
  const W0 = () => host.clientWidth, H0 = () => host.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W0(), H0()); renderer.shadowMap.enabled = false; host.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), BG = new THREE.Color(0x05080a), BP = new THREE.Color(0x0b2a5c); scene.background = BG;
  const cam = new THREE.PerspectiveCamera(40, W0() / H0(), 1, 4000);
  scene.add(new THREE.HemisphereLight(0xdfffe0, 0x10140f, 1.1)); const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(-120, 260, 160); scene.add(sun); const rim = new THREE.DirectionalLight(0x39ff14, .35); rim.position.set(200, 80, -200); scene.add(rim);
  const grid = new THREE.GridHelper(1200, 120, 0x1a3a1a, 0x0f1f0f); grid.position.y = -0.2; scene.add(grid);
  const root = new THREE.Group(); scene.add(root);
  const objs = [], parts = {}, wires = [];
  d.parts.forEach(p => { const f = BUILD[p.type]; if (!f) return; const g = f(p, d); if (p.type !== 'led' && p.type !== 'button' && p.type !== 'buzzer' && p.type !== 'pot') g.position.set(p.x || 0, 0, p.z || 0); g.userData.part = p; g.userData.base = g.position.clone(); g.traverse(o => { if (o.isMesh) { o.userData.pick = g; objs.push(o); } }); root.add(g); parts[p.id] = g; });
  d.wires.forEach((w, i) => { const g = buildWire(w, i); g.userData.wire = w; g.traverse(o => { if (o.isMesh) { o.userData.pick = g; objs.push(o); } }); root.add(g); wires.push(g); });
  // camera fit
  const bb = new THREE.Box3().setFromObject(root), ctr = bb.getCenter(new THREE.Vector3()), size = bb.getSize(new THREE.Vector3()).length();
  cam.position.set(ctr.x - size * .08, ctr.y + size * .95, ctr.z + size * .9); const controls = new OrbitControls(cam, renderer.domElement); controls.target.copy(ctr); controls.enableDamping = true; controls.dampingFactor = .08; controls.maxPolarAngle = Math.PI * .49; controls.minDistance = 30; controls.maxDistance = size * 3; controls.update();
  // ---- picking
  const ray = new THREE.Raycaster(), mv = new THREE.Vector2(); let hover = null, sel = null;
  const tint = (g, on, c = 0x39ff14) => g && g.traverse(o => { if (o.isMesh && o.material && 'emissive' in o.material && !o.userData.keepE) { o.userData.e0 ??= o.material.emissive.getHex(); o.userData.ei0 ??= o.material.emissiveIntensity; o.material = o.material.clone(); o.material.emissive.setHex(on ? c : o.userData.e0); o.material.emissiveIntensity = on ? .45 : o.userData.ei0; } });
  const pickAt = (cx, cy) => { const r = renderer.domElement.getBoundingClientRect(); mv.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, cam); const hit = ray.intersectObjects(objs, false)[0]; return hit ? hit.object.userData.pick : null; };
  const dim = on => { root.children.forEach(g => g.traverse(o => { if (o.isMesh && o.material) { o.material.transparent = on || o.userData.wasT || false; } })); };
  function focus(g) {
    if (sel) tint(sel, false); sel = g; wires.forEach(w => w.userData.tube.material.opacity = 1);
    if (!g) { root.traverse(o => { if (o.isMesh && o.material && o.userData.op0 != null) { o.material.opacity = o.userData.op0; o.material.transparent = o.userData.tr0; } }); onPick && onPick(null); return; }
    tint(g, true);
    // fade everything not connected to the selection
    const P = g.userData.part, Wd = g.userData.wire, keep = new Set([g]);
    if (P) wires.forEach(w => { const x = w.userData.wire; if (x.a.part === P.id || x.b.part === P.id) { keep.add(w); keep.add(parts[x.a.part]); keep.add(parts[x.b.part]); } });
    if (Wd) { keep.add(parts[Wd.a.part]); keep.add(parts[Wd.b.part]); }
    root.children.forEach(c => c.traverse(o => { if (!o.isMesh || !o.material) return; if (o.userData.op0 == null) { o.userData.op0 = o.material.opacity; o.userData.tr0 = o.material.transparent; } const k = keep.has(c) || c.userData.part && c.userData.part.type === 'breadboard'; o.material = o.material.clone(); o.material.transparent = !k || o.userData.tr0; o.material.opacity = k ? o.userData.op0 : .12; }));
    onPick && onPick(P ? { kind: 'part', part: P, wires: d.wires.filter(x => x.a.part === P.id || x.b.part === P.id) } : { kind: 'wire', wire: Wd });
  }
  // ---- smooth camera fly-to
  let fly = null; const flyTo = (pt, dist) => { const dir = cam.position.clone().sub(controls.target).normalize(); fly = { t0: performance.now(), from: controls.target.clone(), to: pt.clone(), cFrom: cam.position.clone(), cTo: pt.clone().add(dir.multiplyScalar(dist)) }; };
  const centerOf = g => new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
  // ---- moving parts: drag a module / board / motor / battery; its wires follow
  const MOVABLE = new Set(['atomizer', 'board', 'l298n', 'relay', 'uln2003', 'servo', 'hcsr04', 'dht11', 'oled', 'joystick', 'dcmotor', 'stepper', 'battery', 'custom']);
  const off = {}; const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function rewire(pid) { wires.forEach((wg, i) => { const w = wg.userData.wire; if (w.a.part !== pid && w.b.part !== pid) return; const ng = buildWire(w, i, off[w.a.part], off[w.b.part]); const old = wg.userData.tube, nt = ng.userData.tube; old.geometry.dispose(); old.geometry = nt.geometry; const ends = wg.children.filter(c => c !== old); ends.forEach((c, k) => { const nc = ng.children.filter(c2 => c2 !== nt)[k]; if (nc) c.position.copy(nc.position); }); wg.userData.curve = ng.userData.curve; }); }
  let drag = null, down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; const g = pickAt(e.clientX, e.clientY), p = g && g.userData.part;
    if (p && MOVABLE.has(p.type)) { const r = renderer.domElement.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, cam); ray.ray.intersectPlane(plane, hitP); drag = { g, p, start: hitP.clone(), base: g.position.clone(), moved: false, id: e.pointerId }; } });
  renderer.domElement.addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return; if (!drag.moved) { drag.moved = true; controls.enabled = false; renderer.domElement.setPointerCapture(e.pointerId); renderer.domElement.style.cursor = 'grabbing'; }
    const r = renderer.domElement.getBoundingClientRect(); mv.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mv, cam); if (!ray.ray.intersectPlane(plane, hitP)) return;
    const dx = hitP.x - drag.start.x, dz = hitP.z - drag.start.z; drag.g.position.x = drag.base.x + dx; drag.g.position.z = drag.base.z + dz; drag.g.userData.base.x = drag.g.position.x; drag.g.userData.base.z = drag.g.position.z;
    off[drag.p.id] = { x: drag.g.position.x - (drag.p.x || 0), z: drag.g.position.z - (drag.p.z || 0) }; rewire(drag.p.id); });
  const endDrag = () => { if (drag && drag.moved) { controls.enabled = true; renderer.domElement.style.cursor = ''; down = null; } const was = drag && drag.moved; drag = null; return was; };
  renderer.domElement.addEventListener('pointercancel', endDrag);
  renderer.domElement.addEventListener('pointerup', e => { if (endDrag()) return; if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return; const g = pickAt(e.clientX, e.clientY);
    if (sim && g && g.userData.part && poke(g)) return; focus(g && g !== sel && !(g.userData.part && g.userData.part.type === 'breadboard') ? g : null); });
  renderer.domElement.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const g = pickAt(e.clientX, e.clientY); if (g === hover) return; if (hover && hover !== sel) tint(hover, false); hover = g && !(g.userData.part && g.userData.part.type === 'breadboard') ? g : null; if (hover && hover !== sel) tint(hover, true, 0x1e88ff); renderer.domElement.style.cursor = hover ? 'pointer' : 'grab'; });
  // ---- modes
  let explode = 0, explodeT = 0, sim = false, bp = false, flowOn = false; const edges = [];
  // tap things while simulating: button presses light the LEDs, LEDs toggle, relays click, motors reverse, the pot turns
  const st = { pressed: false, ledOff: {}, relay: {}, dir: {}, pot: .5 };
  function poke(g) { const p = g.userData.part, u = g.userData; let msg = '';
    if (p.type === 'button') { st.pressed = !st.pressed; msg = st.pressed ? 'Pressed: the pin reads LOW' : 'Released: the pin reads HIGH (pull-up)'; }
    else if (p.type === 'led') { st.ledOff[p.id] = !st.ledOff[p.id]; msg = st.ledOff[p.id] ? 'LED off: pin LOW' : 'LED on: pin HIGH / PWM'; }
    else if (p.type === 'atomizer') { st.fog = !st.fog; msg = st.fog ? 'Fog ON: the disc shakes 113,000×/s and throws droplets off the wet wick (in the real build, the relay switches this)' : 'Fog OFF'; }
    else if (p.type === 'relay') { st.relay[p.id] = ((st.relay[p.id] || 0) + 1) % ((p.chan || 1) + 1); msg = st.relay[p.id] ? `Relay ${st.relay[p.id]} ON (IN${st.relay[p.id]} LOW): click, COM→NO closed` : 'All relays OFF'; }
    else if (p.type === 'dcmotor') { st.dir[p.id] = -(st.dir[p.id] || 1); msg = p.fan ? (st.dir[p.id] > 0 ? 'Fan blowing toward you: IN1 HIGH, IN2 LOW (the puff)' : 'Fan reversed: IN1 LOW, IN2 HIGH (pulls air away)') : st.dir[p.id] > 0 ? 'Forward: IN1 HIGH, IN2 LOW' : 'Reverse: IN1 LOW, IN2 HIGH'; }
    else if (p.type === 'pot') { st.pot = (st.pot + .25) % 1.25; msg = `Wiper at ${Math.round(st.pot * 100)}%: analogRead ≈ ${Math.round(st.pot * 1023)}`; }
    else return false;
    onPick && onPick({ kind: 'part', part: p, state: msg, wires: d.wires.filter(x => x.a.part === p.id || x.b.part === p.id) }); return true; }
  // ---- current flow: little sparks running along every wire (power red/orange, ground back, signals in their colour)
  const sparks = []; function makeFlow() { if (sparks.length) return; wires.forEach((wg, i) => { const w = wg.userData.wire, n = Math.max(2, Math.round(wg.userData.curve.getLength() / 18)), m = new THREE.InstancedMesh(new THREE.SphereGeometry(.8, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(w.net === 'GND' ? '#7cff4f' : w.color) }), n); m.userData.w = wg; m.userData.n = n; m.userData.rev = w.net === 'GND'; m.userData.speed = w.net === 'sig' ? .35 : w.net === 'MOTOR' || w.net === 'VMOT' ? .6 : .25; m.visible = false; root.add(m); sparks.push(m); }); }
  function blueprint(on) { bp = on; scene.background = on ? BP : BG; grid.material.color && (grid.visible = !on);
    if (on && !edges.length) root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.geometry && !o.userData.isEdge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, 30), new THREE.LineBasicMaterial({ color: 0xcfe6ff, transparent: true, opacity: .85 })); e.userData.isEdge = 1; o.add(e); edges.push(e); } });
    edges.forEach(e => e.visible = on);
    root.traverse(o => { if (o.isMesh && o.material && !o.userData.isEdge) { if (on) { o.userData.m0 ??= o.material; o.material = new THREE.MeshBasicMaterial({ color: o.userData.wireTube ? 0xffffff : 0x6fa8ff, transparent: true, opacity: o.isInstancedMesh ? .5 : .14 }); } else if (o.userData.m0) { o.material = o.userData.m0; delete o.userData.m0; } } });
    wires.forEach(w => { if (on) { w.userData.tube.userData.m0 ??= w.userData.tube.material; w.userData.tube.material = new THREE.MeshBasicMaterial({ color: new THREE.Color(w.userData.wire.color).lerp(new THREE.Color(0xffffff), .35) }); } });
  }
  const labels = []; root.traverse(o => { if (o.isSprite && o.parent && o.parent.userData) labels.push(o); });
  const clock = new THREE.Clock(); let raf = 0, alive = true;
  function tick() {
    if (!alive) return; raf = requestAnimationFrame(tick); const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
    explodeT += (explode - explodeT) * Math.min(1, dt * 6);
    Object.values(parts).forEach(g => { const p = g.userData.part, tier = p.type === 'board' || p.type === 'breadboard' ? 0 : p.side ? 1.6 : 1; g.position.y = (g.userData.base ? g.userData.base.y : 0) + explodeT * 26 * tier; });
    if (sim) { Object.values(parts).forEach(g => { const u = g.userData, p = u.part;  if (u.spinY) u.spinY.rotation.y += dt * 1.5; if (u.horn) u.horn.rotation.y = Math.sin(t * 1.6) * 1.4; if (u.leds && p.type !== 'relay') u.leds.forEach((l, i) => { l.material.emissiveIntensity = (Math.floor(t * 2) + i) % 2 ? 2 : 0; }); if (u.screen) u.screen.material.emissiveIntensity = .7;  }); }
    if (flowOn) { const m4 = new THREE.Matrix4(); sparks.forEach(m => { const c = m.userData.w.userData.curve, n = m.userData.n; for (let i = 0; i < n; i++) { let k = (t * m.userData.speed + i / n) % 1; if (m.userData.rev) k = 1 - k; const p = c.getPointAt(k); m4.makeTranslation(p.x, p.y + explodeT * 0, p.z); m.setMatrixAt(i, m4); } m.instanceMatrix.needsUpdate = true; }); }
    if (sim) Object.values(parts).forEach(g => { const p = g.userData.part, u = g.userData; if (u.glow) u.glow.material.emissiveIntensity = st.ledOff[p.id] ? 0 : st.pressed ? 2.2 : 1.2 * (.6 + .4 * Math.sin(t * 3)); if (u.spin) u.spin.rotation.x += dt * 9 * (st.dir[p.id] || 1); if (u.mist) { const on = !!st.fog || Object.values(st.relay || {}).some(Boolean); u.mist.visible = on; if (on) u.mist.children.forEach((m, i) => { m.position.y += dt * (10 + (i % 5) * 3); m.position.x += Math.sin(t * 1.7 + i) * dt * 4; m.position.z += Math.cos(t * 1.3 + i) * dt * 3; const s2 = 1 + m.position.y / 18; m.scale.setScalar(s2); if (m.position.y > 44) { m.position.set((Math.random() - .5) * 4, 0, (Math.random() - .5) * 4); } m.material.opacity = .45 * (1 - m.position.y / 44); }); } if (u.leds && p.type === 'relay') u.leds.forEach((l, i) => { l.material.emissiveIntensity = st.relay[p.id] === i + 1 ? 2.5 : 0; }); if (u.knob) u.knob.rotation.y = st.pot * Math.PI * 1.6; if (u.press) u.press.position.y = st.pressed ? 12.1 : 12.9; });
    if (fly) { const k = Math.min(1, (performance.now() - fly.t0) / 650), e = 1 - Math.pow(1 - k, 3); controls.target.lerpVectors(fly.from, fly.to, e); cam.position.lerpVectors(fly.cFrom, fly.cTo, e); if (k >= 1) fly = null; }
    controls.update(); renderer.render(scene, cam);
  }
  tick();
  const ro = new ResizeObserver(() => { renderer.setSize(W0(), H0()); cam.aspect = W0() / Math.max(1, H0()); cam.updateProjectionMatrix(); }); ro.observe(host);
  return {
    focusPart: id => { focus(parts[id] || null); if (parts[id]) flyTo(centerOf(parts[id]), Math.max(110, size * .45)); },
    focusWire: (i, go) => { const w = wires[i]; focus(w || null); if (w && go) { const c = w.userData.curve, mid = c.getPointAt(.5), len = c.getLength(); flyTo(mid, Math.max(90, len * 1.6)); } },
    clear: () => focus(null),
    flow: on => { makeFlow(); flowOn = on; sparks.forEach(m => { m.visible = on; }); },
    resetLayout: () => { Object.keys(off).forEach(id => { const g = parts[id], p = g.userData.part; g.position.x = p.x || 0; g.position.z = p.z || 0; g.userData.base.x = g.position.x; g.userData.base.z = g.position.z; delete off[id]; rewire(id); }); sparks.forEach(m => { m.userData.w = m.userData.w; }); },
    blueprint: on => blueprint(on), explode: on => { explode = on ? 1 : 0; }, simulate: on => { sim = on; if (!on) Object.values(parts).forEach(g => { if (g.userData.glow) g.userData.glow.material.emissiveIntensity = .08; if (g.userData.leds) g.userData.leds.forEach(l => l.material.emissiveIntensity = 0); if (g.userData.screen) g.userData.screen.material.emissiveIntensity = 0; }); },
    labels: on => labels.forEach(s => { s.visible = on; }),
    view: k => { const s2 = size; if (k === 'top') { cam.position.set(ctr.x, s2 * 1.25, ctr.z + .01); } else if (k === 'front') { cam.position.set(ctr.x, s2 * .35, ctr.z + s2 * 1.05); } else cam.position.set(ctr.x - s2 * .08, ctr.y + s2 * .95, ctr.z + s2 * .9); controls.target.copy(ctr); controls.update(); },
    snapshot: () => { renderer.render(scene, cam); return renderer.domElement.toDataURL('image/png'); },
    dispose: () => { alive = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }); renderer.domElement.remove(); }
  };
}

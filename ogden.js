// LONEWOLF OS · THE DEN (v4.3): the OFF-GRID base as a wheel, in the style of the UNI Network.
// Each segment is a part of your break; each node is a real thing from today (a task, a habit, a build…).
// Tap a segment or node → the wheel spins it to the top, zooms in, and a card lets you act on it.
{
const $ = s => document.querySelector(s);
const O = LW.ops, X = () => O.X(), esc = s => LW.esc(s), sfx = n => O.sfx(n), OG = () => LW.og;
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const live = k => O.live(X()[k] || {}).map(([id, v]) => Object.assign({ id }, v));
const today = () => LW.today();

const CX = 500, CY = 500, RI = 150, RO = 240;
const pol = (r, deg) => { const a = deg * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; };
// node layouts (radius, angle offset) and edges (-1 = the ring)
const LAY = {
  1: { p: [[300, 0]], e: [[-1, 0]] },
  2: { p: [[300, 0], [372, 0]], e: [[-1, 0], [0, 1]] },
  3: { p: [[300, 0], [372, -9], [372, 9]], e: [[-1, 0], [0, 1], [0, 2]] },
  4: { p: [[300, 0], [368, -10], [368, 10], [436, -12]], e: [[-1, 0], [0, 1], [0, 2], [1, 3]] },
  5: { p: [[300, 0], [368, -10], [368, 10], [436, -13], [436, 13]], e: [[-1, 0], [0, 1], [0, 2], [1, 3], [2, 4]] },
  6: { p: [[300, 0], [368, -10], [368, 10], [432, -14], [432, 14], [436, 0]], e: [[-1, 0], [0, 1], [0, 2], [1, 3], [2, 4], [0, 5]] },
  7: { p: [[296, 0], [364, -11], [366, 0], [364, 11], [430, -14], [436, 0], [430, 14]], e: [[-1, 0], [0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [3, 6]] },
  8: { p: [[296, -6], [296, 6], [364, -12], [366, 0], [364, 12], [430, -15], [436, 0], [430, 15]], e: [[-1, 0], [-1, 1], [0, 2], [0, 3], [1, 4], [2, 5], [3, 6], [4, 7]] }
};
const P = d => `<path class="ic" d="${d}"/>`;
const ICON = {
  plan: P('M3.5 5.5h17v15h-17z M3.5 10h17 M8 3v4 M16 3v4 M8 14h3'),
  habits: P('M4 12.5l5 5L20 6.5'),
  gym: P('M3 10v4 M6 7.5v9 M18 7.5v9 M21 10v4 M6 12h12'),
  read: P('M3.5 5h6.5a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3.5z M20.5 5H14a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6.5z'),
  write: P('M4 20l4-1L19 8l-3-3L5 16z M14 7l3 3'),
  shop: P('M7 7h10v10H7z M9.5 3v4 M14.5 3v4 M9.5 17v4 M14.5 17v4 M3 9.5h4 M3 14.5h4 M17 9.5h4 M17 14.5h4'),
  drop: P('M12 3l7 7-7 11-7-11z'),
  sys: P('M4 18a8 8 0 0 1 16 0 M7.5 18a4.5 4.5 0 0 1 9 0 M12 18v.01 M12 3v3 M4.2 7.5l2 2 M19.8 7.5l-2 2')
};
// ---------- the branches, built from your real data ----------
function branches() {
  const T = today(), og = OG(), B = [];
  // PLAN
  const ts = og.tasksOn(T, 'og'), tu = og.tasksOn(T, 'uni'), pn = ts.slice(0, 5).map(t => { const d = og.isDone(t, T); return { n: t.title, d: `${t.time ? t.time + ' · ' : ''}${t.rep && t.rep.k !== 'none' ? '🔁 repeats · ' : ''}${d ? 'done' : 'to do today'}`, st: d ? 'today' : 'never', w: 1, act: d ? 'Undo' : '✓ Done', run: () => og.toggle(t.id, T) }; });
  if (!pn.length) pn.push({ n: 'Nothing planned for today', d: 'Add something, or enjoy the day.', st: 'info', act: 'Open Plan', run: () => O.open('plan') });
  if (tu.length) pn.push({ n: `🟣 ${tu.length} UNI task${tu.length > 1 ? 's' : ''} today`, d: tu.map(t => t.title).slice(0, 3).join(' · '), st: 'info', act: 'Open Plan', run: () => O.open('plan') });
  pn.push({ n: '🌙 Plan tomorrow', d: 'Lay out tomorrow in one minute', q: 1, act: 'Plan', run: () => og.planTomorrow() });
  B.push({ id: 'plan', name: 'PLAN', sub: 'today · tomorrow', nodes: pn.slice(0, 8), open: 'plan' });
  // HABITS
  const hs = og.habitsFor(T, 'og').filter(h => og.hState(h, T).sched !== false);
  const hn = hs.slice(0, 8).map(h => { const s = og.hState(h, T); return { n: h.name, d: s.excused ? `excused · ${s.excused}` : s.auto ? `ticks itself · ${s.v} so far` : s.inverse ? (s.done ? 'clean so far' : 'slipped today') : s.done ? 'done' : 'not yet', st: s.excused ? 'info' : s.done ? 'today' : 'never', w: !s.excused, act: s.done ? 'Untick' : '✓ Tick', run: () => og.hTap(h.id, T) }; });
  if (!hn.length) hn.push({ n: 'No habits yet', d: 'Add them on the Habits page', st: 'info', act: 'Open Habits', run: () => O.open('oghabits') });
  B.push({ id: 'habits', name: 'HABITS', sub: 'ticks · streaks', nodes: hn, open: 'oghabits' });
  // GYM
  const sp = og.split()[og.wd(T)] || 'Rest Day', rest = /rest/i.test(sp), gH = og.gymHabit(), trained = og.metric('gym', T) > 0 || !!(gH && og.hState(gH, T).done);
  const mon = og.addDays(T, -((og.wd(T) + 6) % 7)), wk = [0, 1, 2, 3, 4, 5, 6].map(i => og.addDays(mon, i)), wDone = wk.filter(d => og.metric('gym', d) > 0).length, wPlan = wk.filter(d => !/rest/i.test(og.split()[og.wd(d)] || 'rest')).length;
  const lastW = live('weights').sort((a, b) => a.d < b.d ? 1 : -1)[0];
  B.push({ id: 'gym', name: 'GYM', sub: sp.length > 22 ? 'today\'s split' : sp, open: 'body', nodes: [
    { n: '💪 ' + sp, d: rest ? 'Rest day. It doesn\'t count against you.' : trained ? 'Trained today ✓' : 'Not logged yet', st: rest ? 'info' : trained ? 'today' : 'never', w: !rest, act: rest ? 'Open Gym' : trained ? 'Open Gym' : 'Log it', run: () => rest || trained ? O.open('body') : og.askGym(T) },
    { n: `This week · ${wDone}/${wPlan}`, d: 'Sessions against your split', st: wDone ? 'seen' : 'never', act: 'Open Gym', run: () => O.open('body') },
    { n: lastW ? `⚖ ${lastW.kg} kg` : '⚖ Weight', d: lastW ? 'last logged ' + og.nice(lastW.d) : 'Optional. Log it on the Gym page', st: 'info', act: 'Open Gym', run: () => O.open('body') }] });
  // READ
  const bk = og.cur(), pages = og.metric('read', T), rp = og.readPlan(bk);
  const rn = bk ? [{ n: '📗 ' + clip(bk.title, 40), d: `page ${bk.page || 1}${bk.total ? ' of ' + bk.total : ''} · ${pages} pages today${rp ? ` · finish ~${og.nice(rp.eta)}` : ''}`, st: pages ? 'today' : 'never', w: 1, act: '▶ Read', run: () => { const b = document.createElement('button'); b.dataset.bread = bk.id; b.hidden = true; document.body.append(b); b.click(); b.remove(); } }] : [];
  live('books').filter(b => !b.done && (!bk || b.id !== bk.id)).slice(0, 2).forEach(b => rn.push({ n: clip(b.title, 40), d: `page ${b.page || 1}${b.total ? ' of ' + b.total : ''}`, st: 'seen', act: 'Open Read', run: () => O.open('library') }));
  rn.push({ n: 'Library', d: 'All your books', st: 'info', act: 'Open', run: () => O.open('library') });
  B.push({ id: 'read', name: 'READ', sub: `${pages} pages today`, nodes: rn, open: 'library' });
  // WRITE
  const words = og.metric('write', T), N = X().novel || {}, bkN = N.books && N.books[N.cur], drafts = live('chaps').filter(c => (c.book || 'b1') === (N.cur || 'b1') && !c.moved).sort((a, b) => (b.u || b.t) - (a.u || a.t)).slice(0, 3);
  B.push({ id: 'write', name: 'WRITE', sub: `${words} words today`, open: 'novel', nodes: [
    { n: `✍ ${words} words today`, d: 'Counts toward the Writing habit', st: words ? 'today' : 'never', w: 1, act: 'Write sprint', run: () => LW.ogx.sprint() },
    ...drafts.map(d => ({ n: d.name || 'Untitled draft', d: `last edited ${og.nice(O.dkey(new Date(d.u || d.t)))}`, st: 'seen', act: 'Continue', run: () => LW.ogx.editor(d.id) })),
    { n: 'Where I left off', d: (bkN && bkN.left) ? clip(bkN.left, 90) : 'Nothing noted yet', st: 'info', act: 'Open Write', run: () => O.open('novel') }] });
  // WORKSHOP
  const bs = LW.shop ? LW.shop.builds().filter(p => p.stage === 'prototype' || p.stage === 'parts').sort((a, b) => (b.blocked ? 1 : 0) - (a.blocked ? 1 : 0) || (b.u || b.t) - (a.u || a.t)).slice(0, 4) : [], stk = LW.shop ? LW.shop.streak() : { n: 0 };
  const sn = bs.map(p => ({ n: p.name, d: p.blocked ? `⛔ blocked${p.why ? ' · ' + p.why : ''}` : p.next ? '→ ' + p.next : 'no next step yet', st: (p.days || {})[T] ? 'today' : p.blocked ? 'never' : 'seen', act: 'Open', run: () => LW.shop.open(p.id) }));
  sn.push({ n: `🔧 ${stk.n}-day build streak`, d: stk.today ? 'You built today ✓' : 'Tap "I worked on it today" in a build', st: stk.today ? 'today' : 'info', act: 'Open Workshop', run: () => O.open('shop') });
  B.push({ id: 'shop', name: 'WORKSHOP', sub: bs.length ? `${bs.length} build${bs.length > 1 ? 's' : ''} going` : 'builds · showcase', nodes: sn, open: 'shop' });
  // DEAD DROP
  const ds = live('drops').sort((a, b) => b.t - a.t).slice(0, 3);
  B.push({ id: 'drop', name: 'DEAD DROP', sub: 'notes w/ context', open: 'drop', nodes: [
    { n: '◆ New drop', d: 'Catch an idea before it\'s gone', q: 1, act: 'Drop', run: () => LW.drop.compose() },
    ...ds.map(d => ({ n: clip(d.text.replace(/\s+/g, ' '), 46), d: `${og.nice(O.dkey(new Date(d.t)))}${d.ctx && d.ctx.doing ? ' · ' + clip(d.ctx.doing, 40) : ''}`, st: O.dkey(new Date(d.t)) === T ? 'today' : 'seen', act: 'Open', run: () => LW.drop.card(d.id) }))] });
  // SIGNAL: integrity, goals, wrapped, notifications
  const V = og.vac(), left = V.end ? Math.ceil((new Date(V.end + 'T00:00') - new Date(T + 'T00:00')) / 864e5) : null;
  B.push({ id: 'sys', name: 'SIGNAL', sub: `integrity ${og.integrity()}%`, open: 'ogwrap', nodes: [
    { n: `☣ System integrity ${og.integrity()}%`, d: 'Your last 7 days of habits. Skips make the screen rot.', st: 'info', act: 'Open Habits', run: () => O.open('oghabits') },
    { n: left != null ? `🎯 Vacation goals · ${left}d left` : '🎯 Vacation goals', d: V.goals.length ? V.goals.map(g => `${g.label} ${og.goalProgress(g)}/${g.n}`).join(' · ') : 'Set targets and the uni restart date', st: 'info', act: 'Set goals', run: () => og.vacSetup() },
    { n: '📼 Week wrapped', d: 'Your last 7 days off the grid', st: 'info', act: 'Open', run: () => O.open('ogwrap') },
    { n: '🔔 Notifications', d: '6 AM briefing · 9 PM plan tomorrow', st: 'info', act: 'Open', run: () => O.open('ognotify') }] });
  return B;
}
// ---------- the wheel ----------
let BR = [], SEL = 0, ZOOM = null, ROT = 0;
function render(host) {
  BR = branches(); const N = BR.length, STEP = 360 / N, GAP = N > 8 ? 1.2 : 1.6;
  SEL = Math.max(0, BR.findIndex(b => b.id === local.get('lw-den')));
  let svg = `<svg class="hub" viewBox="28 28 944 944" role="group" aria-label="The Den"><g class="rot">`;
  svg += `<circle class="ring2" cx="${CX}" cy="${CY}" r="${RO + 20}"/><circle class="ring2" cx="${CX}" cy="${CY}" r="470"/>`;
  BR.forEach((b, i) => {
    const th = -90 + i * STEP, L = LAY[Math.min(8, b.nodes.length)], sc = Math.min(1, STEP / 40), pts = L.p.map(([r, d]) => pol(r, th + d * sc));
    svg += `<g class="br" data-br="${i}">`;
    L.e.forEach(([f, t]) => { const a = f < 0 ? pol(RO, th) : pts[f], z = pts[t]; svg += `<line class="edge${b.nodes[t].st === 'today' ? ' lit' : ''}" x1="${a[0]}" y1="${a[1]}" x2="${z[0]}" y2="${z[1]}"/>`; });
    b.nodes.slice(0, 8).forEach((n, j) => { const [x, y] = pts[j]; svg += `<g class="nd ${n.st || 'never'}${n.q ? ' qk' : ''}" data-b="${i}" data-n="${j}" tabindex="0" role="button" aria-label="${esc(n.n)}"><circle class="hit" cx="${x}" cy="${y}" r="31"/><circle class="h" cx="${x}" cy="${y}" r="26"/><circle class="c" cx="${x}" cy="${y}" r="15"/><g class="upr" style="transform-origin:${x}px ${y}px"><text class="nnum ${n.st}" x="${x}" y="${y + 6}" text-anchor="middle">${n.q ? '⚡' : n.st === 'info' ? 'i' : j + 1}</text></g><title>${esc(n.n)}: ${esc(n.d)}</title></g>`; });
    svg += '</g>';
  });
  BR.forEach((b, i) => {
    const th = -90 + i * STEP, a0 = th - STEP / 2 + GAP, a1 = th + STEP / 2 - GAP, [x1, y1] = pol(RO, a0), [x2, y2] = pol(RO, a1), [x3, y3] = pol(RI, a1), [x4, y4] = pol(RI, a0), [ix, iy] = pol((RI + RO) / 2, th), isc = 1.7;
    svg += `<g class="seg" data-seg="${i}" tabindex="0" role="button" aria-label="${b.name}"><path d="M${x1} ${y1}A${RO} ${RO} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${RI} ${RI} 0 0 0 ${x4} ${y4}Z"/><g class="upr" style="transform-origin:${ix}px ${iy}px"><g transform="translate(${ix - 12 * isc} ${iy - 12 * isc}) scale(${isc})">${ICON[b.id]}</g></g></g>`;
  });
  svg += `</g><circle class="ctr" cx="${CX}" cy="${CY}" r="${RI - 12}"/><text class="cname" x="${CX}" y="${CY - 6}" text-anchor="middle"></text><text class="csub csub1" x="${CX}" y="${CY + 22}" text-anchor="middle"></text><text class="csub csub2" x="${CX}" y="${CY + 46}" text-anchor="middle"></text></svg>`;
  const T = today(), og = OG(), ts = og.tasksOn(T, 'og'), low = local.get('lw-lowe-' + T) === '1';
  host.innerHTML = `<div class="hubw"><div class="hubz">${svg}</div><div class="zcard"></div><p class="zhint">Tap a segment or a node to zoom in</p></div>
    <div class="hubside"><div class="hud"><h3>TODAY · ${ts.filter(t => og.isDone(t, T)).length}/${ts.length}${low ? ' · 🪫 EASY' : ''}</h3>${og.gymLine(T)}<div class="denlist">${ts.map(t => og.taskRow(t, T)).join('') || '<p class="mut">Nothing planned.</p>'}</div>
      <div class="row2" style="margin-top:8px;flex-wrap:wrap"><button class="btn sm" id="denPlan">📅 Add / edit in Plan →</button><button class="btn sm" id="denLow">${low ? '⚡ Normal mode' : '🪫 Low-energy day'}</button><button class="btn sm go" id="denTmr">🌙 Plan tomorrow</button></div></div>
      <div class="hud"><h3>LEGEND</h3><div class="hubleg"><span><i style="background:var(--go)"></i>done today</span><span><i style="background:#f4f7f9"></i>in progress</span><span><i style="background:#050607"></i>not yet</span><span><i class="lgi"></i>info</span><span>⚡ instant action</span></div></div></div>`;
  $('#denPlan').onclick = () => LW.ops.open('plan');
  $('#denLow').onclick = () => { local.set('lw-lowe-' + T, low ? '0' : '1'); sfx('tick'); og.refresh(); };
  $('#denTmr').onclick = () => og.planTomorrow();
  apply(false);
}
function cardHTML() {
  if (!ZOOM) return ''; const B = BR[ZOOM.b]; if (!B) return '';
  const work = B.nodes.filter(n => n.w), done = work.filter(n => n.st === 'today').length;
  return `<div class="zhead"><button class="btn sm" data-dzout>◂ Zoom out</button><div><b>${B.name}</b><small>${esc(B.sub)}${work.length ? ` · ${done}/${work.length} done today` : ''}</small></div><div class="row2"><button class="btn sm" data-dzstep="-1" aria-label="Previous">◂</button><button class="btn sm" data-dzstep="1" aria-label="Next">▸</button><button class="btn sm go" data-dopen>Open ${B.name.toLowerCase()} →</button></div></div>
    <div class="zlist">${B.nodes.map((n, j) => `<div class="znode${ZOOM.n === j ? ' focus' : ''}${n.q ? ' qk' : ''}" data-dzn="${j}"><i class="dt ${n.st || 'never'}">${n.q ? '⚡' : n.st === 'info' ? 'i' : j + 1}</i><div class="zt"><b>${esc(n.n)}</b><span>${esc(n.d)}</span></div><div class="za"><button class="btn sm${n.st === 'today' ? '' : ' go'}" data-drun="${j}">${esc(n.act)}</button></div></div>`).join('')}</div>`;
}
function apply(animate) {
  const w = $('#ogDen .hubw'); if (!w) return; const N = BR.length, STEP = 360 / N;
  if (!animate) w.classList.add('notrans');
  if (ZOOM) { let target = -ZOOM.b * STEP; while (target - ROT > 180) target -= 360; while (target - ROT < -180) target += 360; ROT = target; } else ROT = Math.round(ROT / 360) * 360;
  const rot = w.querySelector('.rot'); if (rot) rot.style.transform = `rotate(${ROT}deg)`;
  w.querySelectorAll('.seg').forEach((g, i) => g.classList.toggle('on', ZOOM ? i === ZOOM.b : i === SEL));
  w.querySelectorAll('.br').forEach((g, i) => g.classList.toggle('on', ZOOM ? i === ZOOM.b : i === SEL));
  w.querySelectorAll('.nd').forEach(g => g.classList.toggle('focus', !!ZOOM && +g.dataset.b === ZOOM.b && +g.dataset.n === ZOOM.n));
  w.querySelectorAll('.upr').forEach(g => { g.style.transform = `rotate(${-ROT}deg)`; });
  w.classList.toggle('zoom', !!ZOOM);
  const card = w.querySelector('.zcard'); card.innerHTML = cardHTML(); card.classList.toggle('on', !!ZOOM);
  const B = BR[ZOOM ? ZOOM.b : SEL], work = B.nodes.filter(n => n.w), done = work.filter(n => n.st === 'today').length;
  w.querySelector('.cname').textContent = B.name; w.querySelector('.csub1').textContent = clip(B.sub, 24);
  const s2 = w.querySelector('.csub2'); s2.textContent = work.length ? `${done}/${work.length} done today` : 'open →'; s2.style.fill = done ? 'var(--go)' : '#7d8c99';
  if (ZOOM && ZOOM.n != null) { const f = card.querySelector('.znode.focus'); if (f) card.scrollTop = Math.max(0, f.offsetTop - 70); }
  if (!animate) requestAnimationFrame(() => requestAnimationFrame(() => w.classList.remove('notrans')));
}
function zoomTo(b, n) { const was = !!ZOOM; b = (b + BR.length) % BR.length; ZOOM = { b, n: n == null ? null : n }; SEL = b; local.set('lw-den', BR[b].id); sfx(was ? 'tick' : 'whoosh'); apply(true); }
function zoomOut() { if (!ZOOM) return; ZOOM = null; sfx('close'); apply(true); }
// after an action, rebuild the data but stay zoomed where you were
function redraw() { const host = $('#ogDen'); if (!host) return; const z = ZOOM; render(host); if (z) { ZOOM = z; apply(false); } }
document.addEventListener('click', e => {
  if (!e.target.closest('#ogDen')) return;
  if (e.target.closest('[data-dzout]')) return zoomOut();
  const st = e.target.closest('[data-dzstep]'); if (st && ZOOM) return zoomTo(ZOOM.b + +st.dataset.dzstep);
  if (e.target.closest('[data-dopen]') && ZOOM) { const B = BR[ZOOM.b]; ZOOM = null; return O.open(B.open); }
  const run = e.target.closest('[data-drun]'); if (run && ZOOM) { const n = BR[ZOOM.b].nodes[+run.dataset.drun]; if (!n) return; const z = ZOOM; n.run(); setTimeout(() => { if ($('#ogDen') && O.onOp('oghome')) { ZOOM = z; redraw(); } }, 60); return; }
  const zn = e.target.closest('[data-dzn]'); if (zn && ZOOM) { ZOOM.n = +zn.dataset.dzn; return apply(true); }
  const s = e.target.closest('svg [data-seg]'); if (s) return zoomTo(+s.dataset.seg);
  const n = e.target.closest('svg [data-n]'); if (n) return zoomTo(+n.dataset.b, +n.dataset.n);
  if (ZOOM && e.target.closest('.hubz')) zoomOut();
});
(window.LWBACK ||= []).push(() => { if (!ZOOM || !(LW.ops.CUR && LW.ops.CUR.id === 'oghome' && document.querySelector('#v-op.on'))) return false; zoomOut(); return true; });
document.addEventListener('keydown', e => {
  if (!$('#ogDen') || !O.onOp('oghome') || e.target.matches('input,textarea,select') || document.querySelector('.lkmodal,.ogsheet,.ogbrief,.sprint,.reader,.ddsheet')) return;
  if (e.key === 'Escape' && ZOOM) { e.preventDefault(); return zoomOut(); }
  if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); ZOOM ? zoomTo(ZOOM.b + 1) : (SEL = (SEL + 1) % BR.length, local.set('lw-den', BR[SEL].id), sfx('tick'), apply(true)); }
  if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); ZOOM ? zoomTo(ZOOM.b - 1) : (SEL = (SEL - 1 + BR.length) % BR.length, local.set('lw-den', BR[SEL].id), sfx('tick'), apply(true)); }
});
// leaving Base always comes back zoomed-out
new MutationObserver(() => { if (!O.onOp('oghome')) ZOOM = null; }).observe($('#v-op'), { attributes: true, attributeFilter: ['class'] });
let sig = '';
const stamp = () => { try { const x = X(), T = today(); return JSON.stringify([x.hlog && x.hlog[T], Object.keys(x.tasks || {}).length, O.sessOn(T, () => true).length, Object.values(x.tasks || {}).map(t => (t.t || 0)).reduce((a, b) => Math.max(a, b), 0)]); } catch (e) { return ''; } };
setInterval(() => { if (!$('#ogDen') || !O.onOp('oghome') || document.hidden || document.querySelector('.lkmodal,.ogsheet,.ddsheet,.sprint')) return; const s2 = stamp(); if (s2 !== sig) { sig = s2; redraw(); } }, 4000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && $('#ogDen') && O.onOp('oghome')) { sig = stamp(); redraw(); } });
LW.den = { render: host => { ZOOM = null; sig = stamp(); render(host); }, redraw };
}

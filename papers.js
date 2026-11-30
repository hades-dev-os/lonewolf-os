// LONEWOLF OS · Papers update (v2.8)
// Past exam papers (Forge import → practice with mark schemes → timed Exam Sim), Workbench (Terminal + Blackbook
// as one tool), and Rig → Show / hide features. No AI inside: answers and mark schemes come from the pack.
{
const O = LW.ops, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => LW.esc(s), day = () => LW.today(), X = () => O.X(), sfx = n => O.sfx(n);
const local = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }, del: k => { try { localStorage.removeItem(k); } catch (e) {} } };
const MD = new marked.Marked({ gfm: true, breaks: true });
const md = t => MD.parse(String(t || ''));
const page = O.page, openOp = O.open, PAGES = () => O.PAGES;
const live = o => O.live(o).map(([id, v]) => Object.assign({ id }, v));
const papers = mod => live(X().papers).filter(p => !mod || p.mod === mod);
const attempts = pid => live(X().pat).filter(a => !pid || a.paper === pid).sort((a, b) => b.t - a.t);
const modName = id => { const m = LW.modules().find(x => x.id === id); return m ? m.code : id; };
const sumMarks = qs => qs.reduce((a, q) => a + (+q.marks || 0), 0);

// ================= pack format + validation =================
const SPEC = `{
  "format": "lwpaper",
  "v": 1,
  "paper": { "id": "algc-2024-may", "title": "ALG&C Final Exam · May 2024", "year": "2024", "duration": 120, "instructions": "Answer ALL questions." },
  "questions": [
    {
      "id": "q1a", "n": "1(a)", "section": "Section A",
      "q": "Question text in markdown. Keep given code in \`\`\`java fences. Tables as markdown. Diagrams as [Diagram: short description].",
      "marks": 4,
      "node": "optional node id from the list",
      "answer": "Model answer in markdown, written like a top student in the exam. Show steps for calculations / code.",
      "scheme": [ { "p": "Defines X correctly", "m": 1 }, { "p": "Gives a valid example", "m": 1 }, { "p": "Explains why Y", "m": 2 } ]
    }
  ]
}`;
async function promptFor(modId) {
  let nodes = ''; try { const mod = await LW.getModule(modId); nodes = mod.nodes.map(n => `${n.id} = ${n.code} ${n.name}`).join('\n'); } catch (e) {}
  const m = LW.modules().find(x => x.id === modId) || { code: modId, name: '' };
  return `Convert the past exam paper I'm attaching into a LONEWOLF OS paper pack.

Module: ${m.code} · ${m.name}
Node ids you can tag questions with:
${nodes || '(none: leave "node" out)'}

Rules:
1. Transcribe EVERY question exactly, keeping the numbering (1(a)(ii)…). Each part that carries marks is its own entry.
2. Keep given code in fenced code blocks, tables as markdown, and describe diagrams as [Diagram: …].
3. Write a model answer for each, the way a top student would in this exam: correct, concise, exam-style. Show working for calculations, traces and code.
4. Write a mark scheme for each: short points with marks that add up to the question's marks. If the paper shows no marks, estimate them sensibly.
5. Tag each question with the best-matching node id from the list (or omit "node").
6. Multiple-choice questions: put the options in "q", and in "answer" give the correct option + one line why.
7. "duration" is the exam time in minutes (estimate if not printed). Make "id" short, lowercase, unique, e.g. "${modId}-2024-may".
8. Output ONLY the JSON below, nothing before or after it.

${SPEC}`;
}
function validatePaper(text) {
  let raw = String(text || '').trim();
  if (!raw.startsWith('{')) { const m = raw.match(/```(?:json)?\s*([\s\S]*?)```/); if (m) raw = m[1].trim(); }
  let j; try { j = JSON.parse(raw); } catch (e) { throw new Error('Not valid JSON: ' + e.message); }
  if (j.format !== 'lwpaper') throw new Error('Missing "format": "lwpaper". Is this a paper pack?');
  const P = j.paper || {}, Q = j.questions;
  if (!Array.isArray(Q) || !Q.length) throw new Error('No questions in the pack');
  const warn = [], seen = new Set();
  const qs = Q.map((q, i) => {
    if (!q || !String(q.q || '').trim()) throw new Error(`Question ${i + 1} has no text`);
    let id = String(q.id || 'q' + (i + 1)).replace(/[^\w-]/g, '').slice(0, 40) || 'q' + (i + 1);
    while (seen.has(id)) id += 'x'; seen.add(id);
    const marks = Math.max(0, Math.round(+q.marks || 0));
    const scheme = Array.isArray(q.scheme) ? q.scheme.filter(s => s && String(s.p || '').trim()).map(s => ({ p: String(s.p).trim(), m: Math.max(0, +s.m || 0) })) : [];
    const ss = scheme.reduce((a, s) => a + s.m, 0);
    if (!marks) warn.push(`${q.n || id}: no marks given`);
    if (scheme.length && ss !== marks) warn.push(`${q.n || id}: scheme adds to ${ss}, question is worth ${marks}`);
    if (!String(q.answer || '').trim()) warn.push(`${q.n || id}: no model answer`);
    return { id, n: String(q.n || i + 1), section: String(q.section || ''), q: String(q.q), marks, node: q.node ? String(q.node) : '', answer: String(q.answer || ''), scheme };
  });
  const title = String(P.title || 'Past paper').slice(0, 120);
  const pid = String(P.id || title.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/[^\w-]/g, '').slice(0, 60) || 'paper-' + Date.now().toString(36);
  return { pid, title, year: String(P.year || ''), dur: Math.max(5, Math.round(+P.duration || 0)) || Math.max(10, Math.round(sumMarks(qs) * 1.2)), instr: String(P.instructions || ''), qs, warn };
}

// ================= importer (used in Forge and in Papers) =================
function mountImporter(el, modId) {
  const mods = LW.modules();
  const cur = modId || (LW.MOD && LW.MOD.id) || (mods[0] || {}).id;
  el.innerHTML = `<div class="pimp">
    <label class="mut">Module</label><select class="sel pimMod" style="width:100%">${mods.map(m => `<option value="${esc(m.id)}"${m.id === cur ? ' selected' : ''}>${esc(m.code)} · ${esc(m.name)}</option>`).join('')}</select>
    <ol class="psteps"><li><button class="btn sm go pimCopy">📋 Copy the prompt</button> <span class="mut">(it includes this module's node list)</span></li>
      <li>In your <b>Claude Project</b>: paste the prompt, attach the paper (photos of the printed pages, the PDF, or the text the lecturer sent), send.</li>
      <li>Paste Claude's JSON reply below (or drop the .json file), then <b>Check</b>.</li></ol>
    <textarea class="inp pimTxt" placeholder='{"format":"lwpaper", ...}' style="min-height:120px;font-size:12.5px"></textarea>
    <div class="row2" style="margin-top:8px"><button class="btn pimChk">Check pack</button><label class="btn sm">or load .json<input type="file" accept=".json,application/json,text/plain" hidden class="pimFile"></label></div>
    <div class="pimOut"></div></div>`;
  const q = s => el.querySelector(s);
  q('.pimCopy').onclick = async () => LW.copyText(await promptFor(q('.pimMod').value), 'Prompt copied. Paste it in your Claude Project with the paper.');
  q('.pimFile').onchange = async e => { const f = e.target.files[0]; if (f) { q('.pimTxt').value = await f.text(); q('.pimChk').click(); } };
  const ta = q('.pimTxt');
  ta.addEventListener('dragover', e => e.preventDefault());
  ta.addEventListener('drop', async e => { const f = e.dataTransfer.files[0]; if (f) { e.preventDefault(); ta.value = await f.text(); q('.pimChk').click(); } });
  q('.pimChk').onclick = () => {
    const out = q('.pimOut');
    let r; try { r = validatePaper(ta.value); } catch (er) { sfx('denied'); out.innerHTML = `<p class="perr">✕ ${esc(er.message)}</p>`; return; }
    const exists = X().papers[r.pid] && !X().papers[r.pid].del;
    const secs = [...new Set(r.qs.map(x => x.section).filter(Boolean))];
    out.innerHTML = `<div class="pprev"><b>${esc(r.title)}</b><span class="mut">${r.qs.length} questions · ${sumMarks(r.qs)} marks · ${r.dur} min${secs.length ? ' · ' + secs.map(esc).join(', ') : ''}</span>
      ${r.warn.length ? `<details class="pwarn"><summary>${r.warn.length} warning${r.warn.length > 1 ? 's' : ''} (you can still import)</summary>${r.warn.map(w => `<div>• ${esc(w)}</div>`).join('')}</details>` : '<span class="pill go">pack looks clean</span>'}
      <button class="btn go pimGo" style="margin-top:8px">${exists ? '↻ Update existing paper' : '＋ Import paper'}</button></div>`;
    sfx('granted');
    out.querySelector('.pimGo').onclick = () => {
      X().papers[r.pid] = { mod: q('.pimMod').value, title: r.title, year: r.year, dur: r.dur, instr: r.instr, qs: r.qs, t: Date.now(), added: day() };
      O.visit('pimport'); LW.save(); sfx('deploy'); LW.toast(`Paper imported: ${r.title}`);
      openOp('papers');
    };
  };
}

// ================= best score per module (feeds Exam Boss HP) =================
LW.papersBest = mod => { const ids = papers(mod).map(p => p.id); const a = attempts().filter(x => ids.includes(x.paper)); return a.length ? Math.max(...a.map(x => x.pct)) : null; };

// ================= PAPERS page =================
const pdKey = (pid, qid) => `lw-pd:${pid}:${qid}`;
const practiceGot = (pid, qid) => { const r = (X().pdone || {})[pid + ':' + qid]; return r && r.m != null && !(r.sid && !(X().sess[r.sid] && !X().sess[r.sid].del)) ? r : null; };
function paperCard(p) {
  const at = attempts(p.id), best = at.length ? Math.max(...at.map(a => a.pct)) : null, max = sumMarks(p.qs);
  const prac = p.qs.filter(q => practiceGot(p.id, q.id)).length;
  return `<div class="pcard"><div class="row2" style="justify-content:space-between"><span class="pill">${esc(modName(p.mod))}${p.year ? ' · ' + esc(p.year) : ''}</span>${best != null ? `<span class="pill ${best >= 70 ? 'go' : best >= 50 ? '' : 'red'}">best ${best}%</span>` : ''}</div>
    <b>${esc(p.title)}</b><span class="mut">${p.qs.length} questions · ${max} marks · ${p.dur} min</span>
    <div class="bar3"><i style="width:${prac / p.qs.length * 100}%;background:var(--amber)"></i></div><span class="mut">practised ${prac}/${p.qs.length} · ${at.length} exam sim${at.length === 1 ? '' : 's'}</span>
    <div class="row2" style="margin-top:auto"><button class="btn go sm" data-pprac="${p.id}">Practice</button><button class="btn sm" data-psim="${p.id}">⏱ Exam Sim</button><button class="btn sm" data-phist="${p.id}">History</button><button class="btn sm" data-pdel="${p.id}">✕</button></div>
    <div class="phist" hidden>${at.map(a => `<div class="srow"><i></i><span class="sd">${esc(a.d.slice(5))}</span><span class="sw">${a.got}/${a.max} marks · ${a.pct}% · ${a.mins} min</span><span class="sx">${a.xp ? '+' + a.xp + ' XP' : ''}</span><button class="btn sm" data-padel="${a.id}">✕</button></div>`).join('') || '<p class="mut">No exam sims yet.</p>'}</div></div>`;
}
page('papers', 'Past Papers', 'Your lecturers\' past exams, with model answers and mark schemes. Practise question by question, or sit the whole paper under the real timer. You mark yourself against the scheme: honest marks, honest progress.', (body, arg) => {
  if (arg && arg.practice) return practiceView(body, arg.practice, arg.q || 0);
  if (arg && arg.sim) return simView(body, arg.sim);
  if (SIM && !SIM.done && arg !== 'import') return simView(body, SIM.pid);
  const filt = local.get('lw-pmod') || '', list = papers(filt || null).sort((a, b) => (b.t || 0) - (a.t || 0));
  const mods = [...new Set(papers().map(p => p.mod))];
  body.innerHTML = `${arg === 'sim' ? '<div class="hban exm">⏱ <b>EXAM SIM</b> · pick a paper below and hit Exam Sim. The timer is the real exam time.</div>' : ''}
    <div class="chips"><button class="chip${!filt ? ' on' : ''}" data-pf="">All modules</button>${mods.map(m => `<button class="chip${filt === m ? ' on' : ''}" data-pf="${esc(m)}">${esc(modName(m))}</button>`).join('')}</div>
    <div class="opgrid"><div class="box"><details ${arg === 'import' || !papers().length ? 'open' : ''}><summary><h3 style="display:inline">IMPORT A PAPER</h3></summary><div id="pImp" style="margin-top:10px"></div></details></div>
    ${list.map(paperCard).join('') || '<div class="box"><p class="mut">No papers yet. Import your first one: printed papers work too, just photograph the pages.</p></div>'}</div>`;
  mountImporter($('#pImp'), filt || null);
  body.querySelector('.chips').onclick = e => { const c = e.target.closest('[data-pf]'); if (c) { local.set('lw-pmod', c.dataset.pf); PAGES().papers.r(body); } };
});
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pprac],[data-psim],[data-phist],[data-pdel],[data-padel]'); if (!t) return;
  if (t.dataset.pprac) return openOp('papers', { practice: t.dataset.pprac, q: 0 });
  if (t.dataset.psim) return openOp('papers', { sim: t.dataset.psim });
  if (t.dataset.phist) { const h = t.closest('.pcard').querySelector('.phist'); h.hidden = !h.hidden; return; }
  if (t.dataset.pdel) { if (t.dataset.arm !== '1') { t.dataset.arm = '1'; t.textContent = 'delete?'; return; } X().papers[t.dataset.pdel] = { del: 1, t: Date.now() }; LW.save(); return PAGES().papers.r($('#opBody')); }
  if (t.dataset.padel) { if (t.dataset.arm !== '1') { t.dataset.arm = '1'; t.textContent = 'undo?'; return; } const a = X().pat[t.dataset.padel]; if (a && a.sid) O.delSession(a.sid); X().pat[t.dataset.padel] = { del: 1, t: Date.now() }; LW.save(); return PAGES().papers.r($('#opBody')); }
});
function schemeHTML(q, prefix, preset) {
  if (q.scheme.length) return `<div class="scheme">${q.scheme.map((s, i) => `<label class="spt"><input type="checkbox" data-sp="${prefix}" data-m="${s.m}" ${preset && preset.pts && preset.pts.includes(i) ? 'checked' : ''}><span>${esc(s.p)}</span><b>${s.m}</b></label>`).join('')}</div>`;
  return `<div class="row2"><label class="mut">Marks you earned</label><input class="inp" type="number" min="0" max="${q.marks}" value="${preset ? preset.m : 0}" data-sm="${prefix}" style="width:90px;margin:0"><span class="mut">/ ${q.marks}</span></div>`;
}
function readScheme(root, prefix, q) {
  if (q.scheme.length) { const pts = []; let m = 0; root.querySelectorAll(`[data-sp="${prefix}"]`).forEach((c, i) => { if (c.checked) { pts.push(i); m += +c.dataset.m; } }); return { m: Math.min(q.marks || m, m), pts }; }
  const v = root.querySelector(`[data-sm="${prefix}"]`); return { m: Math.max(0, Math.min(q.marks, Math.round(+v.value || 0))), pts: [] };
}

// ---------- practice ----------
function practiceView(body, pid, qi) {
  const p = X().papers[pid]; if (!p || p.del) return PAGES().papers.r(body);
  qi = Math.max(0, Math.min(p.qs.length - 1, qi));
  const q = p.qs[qi], got = practiceGot(pid, q.id);
  const tot = p.qs.reduce((a, x) => { const g = practiceGot(pid, x.id); return g ? [a[0] + g.m, a[1] + x.marks] : a; }, [0, 0]);
  body.innerHTML = `<div class="row2" style="justify-content:space-between;margin-bottom:10px"><button class="btn sm" data-pback>◂ All papers</button><b>${esc(p.title)}</b><span class="mut">practice score ${tot[0]}/${tot[1]} marks</span></div>
    <div class="pwrap"><nav class="pqlist">${p.qs.map((x, i) => { const g = practiceGot(pid, x.id); return `<button class="pq${i === qi ? ' on' : ''}${g ? (g.m >= x.marks ? ' full' : ' part') : ''}" data-pq="${i}"><span>${esc(x.n)}</span><small>${g ? g.m + '/' : ''}${x.marks}</small></button>`; }).join('')}</nav>
    <div class="pmain box"><div class="row2" style="justify-content:space-between"><span class="mut">${esc(q.section)}</span><span class="pill">${q.marks} mark${q.marks === 1 ? '' : 's'}</span></div>
      <h2 class="pqn">Question ${esc(q.n)}</h2><div class="md pmd">${md(q.q)}</div>
      <label class="mut">Your answer (or write it on paper)</label><textarea class="inp" id="pAns" style="min-height:160px;font-family:var(--read)">${esc(local.get(pdKey(pid, q.id)))}</textarea>
      <div class="row2" style="margin-top:10px"><button class="btn go" id="pRev">${got ? 'Show model answer again' : 'Reveal model answer & mark scheme'}</button></div>
      <div id="pSol" hidden><div class="psol"><h3>MODEL ANSWER</h3><div class="md pmd">${md(q.answer || '_No model answer in this pack._')}</div></div>
        <div class="psol"><h3>MARK YOURSELF</h3>${schemeHTML(q, 'pr', got)}<div class="row2" style="margin-top:10px;justify-content:space-between"><b id="pLive"></b><button class="btn go" id="pSave">${got ? 'Update marks' : 'Save marks'}</button></div></div></div>
      <div class="row2" style="margin-top:14px;justify-content:space-between"><button class="btn" data-pq="${qi - 1}" ${qi ? '' : 'disabled'}>◂ Previous</button><button class="btn" data-pq="${qi + 1}" ${qi < p.qs.length - 1 ? '' : 'disabled'}>Next ▸</button></div></div></div>`;
  const live_ = () => { const r = readScheme(body, 'pr', q); $('#pLive').textContent = `${r.m} / ${q.marks} marks`; };
  $('#pAns').oninput = e => local.set(pdKey(pid, q.id), e.target.value);
  $('#pRev').onclick = () => { $('#pSol').hidden = false; $('#pRev').hidden = true; live_(); $('#pSol').scrollIntoView({ behavior: 'smooth', block: 'start' }); sfx('flip'); };
  body.onchange = e => { if (e.target.matches('[data-sp],[data-sm]')) live_(); };
  body.oninput = e => { if (e.target.matches('[data-sm]')) live_(); };
  $('#pSave').onclick = () => {
    const r = readScheme(body, 'pr', q), k = pid + ':' + q.id, old = (X().pdone || {})[k];
    if (old && old.sid) O.delSession(old.sid, true);
    const sid = r.m ? O.addSession('uni', 0, r.m, 'paper', { note: `${clip(p.title, 24)} ${q.n} · ${r.m}/${q.marks}` }, `${q.n}: ${r.m}/${q.marks} marks`) : null;
    (X().pdone ||= {})[k] = { m: r.m, pts: r.pts, sid, t: Date.now() };
    O.visit('papers'); LW.save(); sfx(r.m >= q.marks ? 'breach' : r.m ? 'granted' : 'denied');
    if (!r.m) LW.toast(`${q.n}: 0/${q.marks}. Read the model answer once more, then try it blind.`, true);
    practiceView(body, pid, qi < p.qs.length - 1 ? qi + 1 : qi);
  };
  body.onclick = e => {
    const b = e.target.closest('[data-pq]'); if (b && !b.disabled) { O.CUR.arg = { practice: pid, q: +b.dataset.pq }; return practiceView(body, pid, +b.dataset.pq); }
    if (e.target.closest('[data-pback]')) { O.CUR.arg = null; PAGES().papers.r(body); }
  };
  if (got) { $('#pSol').hidden = false; $('#pRev').hidden = true; live_(); }
}
const clip = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

// ---------- exam sim ----------
let SIM = null;   // { pid, end, start, ans:{}, phase:'write'|'mark'|'result', marks:{}, done }
function simView(body, pid) {
  const p = X().papers[pid]; if (!p || p.del) { SIM = null; return PAGES().papers.r(body); }
  if (!SIM || SIM.pid !== pid || SIM.done) {
    if (SIM && !SIM.done && SIM.pid !== pid) return LW.toast('Finish or abandon the running Exam Sim first', true);
    body.innerHTML = `<div class="box" style="max-width:640px"><h3>EXAM SIM · ${esc(p.title)}</h3><p class="mut">${p.qs.length} questions · ${sumMarks(p.qs)} marks · <b>${p.dur} minutes</b>. No model answers until you submit. You can move around the app; the clock keeps running.</p>${p.instr ? `<div class="md pmd" style="margin:10px 0">${md(p.instr)}</div>` : ''}<div class="row2"><button class="btn go" id="sGo">⏱ Start the exam</button><button class="btn" data-pback2>Cancel</button></div></div>`;
    $('#sGo').onclick = () => { SIM = { pid, start: Date.now(), end: Date.now() + p.dur * 60e3, ans: {}, phase: 'write', marks: {} }; sfx('uplink'); simView(body, pid); };
    body.querySelector('[data-pback2]').onclick = () => { O.CUR.arg = null; PAGES().papers.r(body); };
    return;
  }
  if (SIM.phase === 'write') {
    body.innerHTML = `<div class="simbar"><b>${esc(p.title)}</b><span id="sClock" class="simclock">--:--</span><button class="btn go sm" id="sSub">Submit paper</button><button class="btn sm red" id="sAb">Abandon</button></div>
      <div class="simqs">${p.qs.map(q => `<div class="box simq"><div class="row2" style="justify-content:space-between"><b>${esc(q.n)}</b><span class="mut">${esc(q.section)} · ${q.marks} marks</span></div><div class="md pmd">${md(q.q)}</div><textarea class="inp" data-sa="${q.id}" placeholder="Your answer…" style="min-height:${Math.min(260, 70 + q.marks * 18)}px;font-family:var(--read)">${esc(SIM.ans[q.id] || '')}</textarea></div>`).join('')}</div>`;
    body.oninput = e => { const t = e.target.closest('[data-sa]'); if (t && SIM) SIM.ans[t.dataset.sa] = t.value; };
    $('#sSub').onclick = () => { const b = $('#sSub'); if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Sure? Submit'; return; } submitSim(); };
    $('#sAb').onclick = () => { const b = $('#sAb'); if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Abandon? (no record)'; return; } SIM = null; sfx('denied'); O.CUR.arg = null; PAGES().papers.r(body); };
    clock();
    return;
  }
  if (SIM.phase === 'mark') {
    body.innerHTML = `<div class="simbar"><b>MARKING · ${esc(p.title)}</b><span class="mut">Compare your answer with the model answer, tick what you earned. Be the strict examiner.</span></div>
      <div class="simqs">${p.qs.map(q => `<div class="box simq"><div class="row2" style="justify-content:space-between"><b>${esc(q.n)}</b><span class="mut">${q.marks} marks</span></div><div class="md pmd">${md(q.q)}</div>
        <div class="mgrid"><div><h3>YOUR ANSWER</h3><div class="out" style="white-space:pre-wrap">${esc(SIM.ans[q.id] || '— (blank)')}</div></div><div><h3>MODEL ANSWER</h3><div class="md pmd psol">${md(q.answer || '_none in pack_')}</div></div></div>
        ${schemeHTML(q, 's-' + q.id, SIM.marks[q.id])}</div>`).join('')}</div>
      <button class="btn go" id="sFin" style="width:100%;margin-top:10px">Finish marking → see result</button>`;
    $('#sFin').onclick = () => { p.qs.forEach(q => { SIM.marks[q.id] = readScheme(body, 's-' + q.id, q); }); finishSim(body, p); };
    return;
  }
  resultView(body, p);
}
function clock() {
  clearInterval(SIM && SIM.ct);
  if (!SIM || SIM.phase !== 'write') return;
  const tick = () => {
    if (!SIM || SIM.phase !== 'write') return clearInterval(SIM && SIM.ct);
    const left = (SIM.end - Date.now()) / 1000, el = $('#sClock');
    if (el) { el.textContent = O.fmt(left); el.classList.toggle('low', left < 300); }
    if (left <= 0) { sfx('denied'); LW.toast('TIME. Pens down, Sir.', true); submitSim(); }
  };
  SIM.ct = setInterval(tick, 500); tick();
}
function submitSim() {
  if (!SIM || SIM.phase !== 'write') return;
  clearInterval(SIM.ct); SIM.used = Math.round((Math.min(Date.now(), SIM.end) - SIM.start) / 60e3); SIM.phase = 'mark'; sfx('breach');
  if (O.onOp('papers')) simView($('#opBody'), SIM.pid);
}
function finishSim(body, p) {
  const max = sumMarks(p.qs), got = p.qs.reduce((a, q) => a + (SIM.marks[q.id] || { m: 0 }).m, 0), pct = max ? Math.round(got / max * 100) : 0;
  const xp = Math.round(pct * 0.6) + 20;
  const sid = O.addSession('uni', SIM.used, xp, 'paper', { note: `Exam Sim · ${clip(p.title, 26)} · ${pct}%` }, `EXAM SIM · ${pct}%`);
  const aid = O.uid();
  X().pat[aid] = { paper: SIM.pid, d: day(), got, max, pct, mins: SIM.used, xp, sid, marks: Object.fromEntries(p.qs.map(q => [q.id, (SIM.marks[q.id] || { m: 0 }).m])), t: Date.now() };
  O.visit('examsim'); O.visit('papers'); LW.save();
  SIM.phase = 'result'; SIM.aid = aid;
  sfx(pct >= 70 ? 'rankup' : pct >= 50 ? 'granted' : 'denied');
  resultView(body, p);
}
async function resultView(body, p) {
  const a = X().pat[SIM.aid]; let mod = null; try { mod = await LW.getModule(p.mod); } catch (e) {}
  const by = {};
  p.qs.forEach(q => { const k = q.node || q.section || 'General'; (by[k] ||= { g: 0, m: 0 }); by[k].g += a.marks[q.id] || 0; by[k].m += q.marks; });
  const rows = Object.entries(by).map(([k, v]) => { const n = mod && mod.nodes.find(x => x.id === k); return { k, label: n ? `${n.code} ${n.name}` : k, node: !!n, pct: v.m ? Math.round(v.g / v.m * 100) : 0, v }; }).sort((x, y) => x.pct - y.pct);
  SIM.done = true;
  body.innerHTML = `<div class="opgrid"><div class="box"><h3>RESULT · ${esc(p.title)}</h3><div class="big" style="color:${a.pct >= 70 ? 'var(--go)' : a.pct >= 50 ? 'var(--amber)' : 'var(--red)'}">${a.pct}%</div><p class="mut">${a.got}/${a.max} marks · ${a.mins} of ${p.dur} min · +${a.xp} UNI XP</p><p class="mut">${a.pct >= 70 ? 'Exam-ready on this paper. Try another one.' : a.pct >= 50 ? 'Pass territory. Patch the weak topics, then re-sit.' : 'Below the line. Practise the weak topics question by question first.'}</p><div class="row2" style="margin-top:10px"><button class="btn go" data-pprac="${p.id}">Practice mode</button><button class="btn" data-pback3>All papers</button></div></div>
    <div class="box"><h3>BY TOPIC (weakest first)</h3>${rows.map(r => `<div class="row2" style="justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)"><span>${esc(clip(r.label, 44))}</span><span class="row2"><span class="pill ${r.pct >= 70 ? 'go' : r.pct >= 50 ? '' : 'red'}">${r.v.g}/${r.v.m}</span>${r.node && r.pct < 70 ? `<button class="btn sm" data-pnode="${esc(r.k)}" data-pmod="${esc(p.mod)}">Open intel</button>` : ''}</span></div>`).join('')}</div></div>`;
  body.querySelector('[data-pback3]').onclick = () => { O.CUR.arg = null; PAGES().papers.r(body); };
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-pnode]'); if (!b) return; await LW.loadModule(b.dataset.pmod); LW.openNode(b.dataset.pnode); });
// keep the exam clock alive (and warn) while you move around the app
setInterval(() => { if (SIM && SIM.phase === 'write' && Date.now() >= SIM.end && !O.onOp('papers')) { submitSim(); LW.toast('EXAM SIM: time is up. Open Papers to mark it.', true); } }, 5000);
LW.papersHome = () => {
  if (O.hidden('papers')) return '';
  const all = papers(); if (!all.length) return '';
  if (SIM && SIM.phase === 'write') return `<div class="box"><h3>⏱ EXAM SIM RUNNING</h3><p class="mut">${esc(X().papers[SIM.pid].title)} · ${O.fmt((SIM.end - Date.now()) / 1000)} left</p><button class="btn go" onclick="LW.ops.open('papers',{sim:'${SIM.pid}'})">Back to the exam</button></div>`;
  const ex = LW.S.exams || {}, next = LW.modules().filter(m => ex[m.id] && ex[m.id] >= day() && all.some(p => p.mod === m.id)).sort((a, b) => ex[a.id].localeCompare(ex[b.id]))[0];
  const show = next ? all.filter(p => p.mod === next.id) : all.slice(0, 3);
  return `<div class="box"><div class="row2" style="justify-content:space-between"><h3 style="margin:0">PAST PAPERS${next ? ' · ' + esc(next.code) : ''}</h3><button class="btn sm" onclick="LW.ops.open('papers')">All</button></div>${show.slice(0, 3).map(p => { const at = attempts(p.id), best = at.length ? Math.max(...at.map(a => a.pct)) + '%' : 'not sat'; return `<div class="row2" style="justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)"><span>${esc(clip(p.title, 32))}</span><span class="row2"><span class="mut">${best}</span><button class="btn sm" data-psim="${p.id}">⏱</button></span></div>`; }).join('')}</div>`;
};

// ================= WORKBENCH (Terminal + Blackbook as one tool) =================
function wbBar(view) {
  const m = LW.MOD, ch = LW.CH, mode = view === 'blackbook' ? 'drill' : ch && ch.id === 'scratch' ? 'run' : 'missions';
  const st = m ? (LW.S.mods[m.id] || {}) : {}, cl = m ? m.challenges.filter(c => (st.chal || {})[c.id]).length : 0, dr = m ? m.drills.filter(d => ((st.drills || {})[d.id] || 0) >= 90).length : 0;
  return `<div class="wbbar"><b>WORKBENCH</b><div class="chips" style="margin:0"><button class="chip${mode === 'run' ? ' on' : ''}" data-wb="run">▸ Run code</button><button class="chip${mode === 'missions' ? ' on' : ''}" data-wb="missions">◎ Missions ${m ? `${cl}/${m.challenges.length}` : ''}</button><button class="chip${mode === 'drill' ? ' on' : ''}" data-wb="drill">✎ Blind drill ${m ? `${dr}/${m.drills.length}` : ''}</button></div></div>`;
}
function paintWB(view) {
  const sec = $('#v-' + view); if (!sec) return;
  let el = sec.querySelector('.wbhost'); if (!el) { sec.insertAdjacentHTML('afterbegin', '<div class="wbhost"></div>'); el = sec.querySelector('.wbhost'); }
  el.innerHTML = wbBar(view);
  $$('.tab').forEach(t => { if (t.dataset.v === 'terminal') t.setAttribute('aria-selected', 'true'); });
}
LW.onView('terminal', () => setTimeout(() => paintWB('terminal'), 0));
LW.onView('blackbook', () => setTimeout(() => paintWB('blackbook'), 0));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wb]');
  if (b) { const m = b.dataset.wb; if (m === 'run') LW.openScratch(); else if (m === 'drill') LW.go('blackbook'); else { const mod = LW.MOD; const c = mod && (mod.challenges.find(x => !((LW.S.mods[mod.id] || {}).chal || {})[x.id]) || mod.challenges[0]); if (c) LW.openChal(c.id); else LW.toast('No missions in this module', true); } setTimeout(() => paintWB(m === 'drill' ? 'blackbook' : 'terminal'), 30); return; }
  if (e.target.closest('#chals [data-c]')) setTimeout(() => paintWB('terminal'), 30);
});

// ================= SHOW / HIDE FEATURES (Rig) + sidebar =================
function applyUI() {
  const tabOf = {}; O.FEATURES.forEach(([f, , tab]) => { if (tab) tabOf[tab] = f; });
  $$('.rail .tab').forEach(t => {
    const v = t.dataset.v;
    if (v === 'blackbook') { t.hidden = true; return; }               // merged into the Workbench tab
    if (tabOf[v]) t.hidden = O.hidden(tabOf[v]);
  });
  const wt = $('.rail .tab[data-v="terminal"] span'); if (wt && !wt.dataset.wb) { wt.dataset.wb = 1; wt.innerHTML = 'Workbench<small>run · missions · drill</small>'; }
}
function rigPanel() {
  const rig = $('#v-rig'); if (!rig) return;
  let el = $('#rigHide'); if (!el) { rig.insertAdjacentHTML('beforeend', '<div class="panel" id="rigHide" style="padding:18px;margin-top:18px;max-width:1100px"></div>'); el = $('#rigHide'); }
  el.innerHTML = `<h2 style="margin-bottom:6px">Show / hide features</h2><p class="hint2" style="margin-bottom:12px">Untick what you don't use. It disappears from the sidebar, the Network wheel, Home and Daily Ops. Nothing is deleted, and it syncs to your phone.</p>
    <div class="fgrid">${O.FEATURES.map(([f, label]) => `<label class="fopt"><input type="checkbox" data-feat="${f}" ${O.hidden(f) ? '' : 'checked'}> ${esc(label)}</label>`).join('')}</div>`;
}
document.addEventListener('change', e => {
  const c = e.target.closest('[data-feat]'); if (!c) return;
  const u = O.UI(); u.hide ||= {};
  if (c.checked) delete u.hide[c.dataset.feat]; else u.hide[c.dataset.feat] = 1;
  u.t = Date.now(); LW.save(); applyUI(); sfx('tick');
});
// Forge: past-paper import lives here too
function forgePanel() {
  const f = $('#v-forge'); if (!f || $('#forgePaper')) return;
  const sub = f.querySelector('.sub');
  sub.insertAdjacentHTML('afterend', '<details class="panel" id="forgePaper" style="padding:16px 18px;margin-bottom:18px;max-width:1100px"><summary style="cursor:pointer"><b style="font:15px var(--wide)">📝 Past exam paper</b> <span class="mut">· turn a lecturer\'s paper (printed, PDF or text) into a practice pack</span></summary><div id="fpImp" style="margin-top:12px"></div></details>');
  $('#forgePaper').addEventListener('toggle', e => { if (e.target.open) mountImporter($('#fpImp')); });
}
applyUI(); forgePanel();
LW.on('ready', () => { applyUI(); rigPanel(); });
let rT = 0; LW.on('save', () => { clearTimeout(rT); rT = setTimeout(() => { applyUI(); if ($('#v-rig').classList.contains('on') && !document.activeElement.matches('[data-feat]')) rigPanel(); }, 300); });
const rigObs = new MutationObserver(() => { if ($('#v-rig').classList.contains('on')) rigPanel(); });
rigObs.observe($('#v-rig'), { attributes: true, attributeFilter: ['class'] });
}

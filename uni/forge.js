// LONEWOLF OS Forge (v2.9): one place, four jobs. New module · Update module · Past paper · Vault.
// Packs are made in your Claude Project from a copied prompt, then pasted here, checked, previewed and deployed.
{
const $ = s => document.querySelector(s);
const esc = s => LW.esc(s);
const slug = s => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 32);
const LANGS = ['none', 'php', 'python', 'java', 'csharp', 'sql', 'javascript'];
const LNAME = { none: 'No code (theory)', php: 'PHP', python: 'Python', java: 'Java', csharp: 'C#', sql: 'SQL', javascript: 'JavaScript' };
let PENDING = null, MODE = 'new';

const SPEC = `LWPACK FORMAT (JSON, version 1)
{
  "format": "lwpack",
  "version": 1,
  "module": { "id": "lowercase-slug", "code": "SHORT CODE", "name": "Full module name", "lang": "php|python|java|csharp|sql|javascript|none" },
  "replace": false,
  "nodes": [ { "id": "op-01", "code": "OP-01", "name": "Topic title", "md": "Markdown notes" } ],
  "cards": [ { "id": "k1", "node": "op-01", "q": "Question", "a": "Answer" } ],
  "drills": [ { "id": "op-01-d1", "node": "op-01", "title": "What to write", "lang": "php", "code": "code to memorise" } ],
  "challenges": [ { "id": "c1", "node": "op-01", "title": "Short title", "lang": "php", "task": "What to build", "starter": "starter code", "solution": "full solution", "expect": "exact output of the solution" } ]
}`;
const RULES = `RULES
- Output ONLY valid JSON for one lwpack (no commentary). If you can attach files, also attach it as <module-id>.lwpack.json.
- Items are matched by "id": reuse an existing id to UPDATE that item, use a new id to ADD. Never delete; "replace" stays false.
- One node per lecture topic. Node "md" is exam-ready Markdown, written as a mission card with these bold labels: **Objective:**, **Intel** (key facts as bullets and small tables), **Exploit** (code in fenced blocks with a language tag, if the topic has code), **Trace risks** (common mistakes that cost marks), **Decrypt check** (2-3 self-test questions). Explain the lecturer's reasoning, not just facts. No emoji.
- Cards: 4-10 per node, short question, precise answer, mostly definitions, comparisons and "why" questions likely in the exam.
- Drills: the code blocks or definitions worth writing from memory (4+ lines each).
- Challenges: only if the language is php or python. Small programs that print text; "expect" must be the EXACT output of "solution" (no input, no files, no databases).
- Use plain ASCII quotes in code. Escape newlines inside JSON strings as \\n.`;

// ---------- validation ----------
function validate(raw) {
  const errors = [], warnings = [];
  let p = raw;
  if (typeof raw === 'string') {
    let txt = raw.trim();
    if (!txt.startsWith('{')) { const fence = txt.match(/```json\s*([\s\S]*?)```/i); if (fence) txt = fence[1]; }
    const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
    if (a < 0 || b < a) return { errors: ['No JSON object found.'], warnings };
    try { p = JSON.parse(txt.slice(a, b + 1)); } catch (e) { return { errors: ['JSON is broken: ' + e.message + '. Ask the AI to resend valid JSON (it may have been cut off).'], warnings }; }
  }
  if (!p || typeof p !== 'object') return { errors: ['Not a pack.'], warnings };
  if (p.format === 'lonewolf-backup') return { errors: ['This is a backup file. Restore it from the Rig tab.'], warnings };
  if (p.format && p.format !== 'lwpack') warnings.push(`Unknown format "${p.format}", reading it as a pack.`);
  const m = p.module || {};
  const mod = {
    id: slug(m.id || m.code || m.name),
    code: String(m.code || m.id || '').toUpperCase().slice(0, 12),
    name: String(m.name || m.code || '').slice(0, 80),
    lang: LANGS.includes(String(m.lang || '').toLowerCase()) ? String(m.lang).toLowerCase() : 'none'
  };
  if (!mod.id) errors.push('module.id (or code) is missing.');
  if (!mod.name) errors.push('module.name is missing.');
  if (m.lang && !LANGS.includes(String(m.lang).toLowerCase())) warnings.push(`Language "${m.lang}" not supported; set to none.`);
  const seen = new Set();
  const uid = (id, pre, i) => { let v = slug(id) || `${pre}${i + 1}`; while (seen.has(v)) v += 'x'; seen.add(v); return v; };
  const nodes = (Array.isArray(p.nodes) ? p.nodes : []).map((n, i) => ({
    id: uid(n.id, 'n-', i), code: String(n.code || `${mod.code}-${String(i + 1).padStart(2, '0')}`).slice(0, 14),
    name: String(n.name || n.title || `Node ${i + 1}`).slice(0, 120), md: String(n.md || n.notes || '')
  })).filter(n => { if (!n.md.trim()) { warnings.push(`Node "${n.name}" has no notes, skipped.`); return false; } return true; });
  const nodeIds = new Set(nodes.map(n => n.id));
  const fixNode = (x, what) => { if (x.node && !nodeIds.has(x.node) && !(EXIST && EXIST.nodes.some(n => n.id === x.node))) { warnings.push(`${what} points to unknown node "${x.node}".`); } return x; };
  const cards = (Array.isArray(p.cards) ? p.cards : []).map((c, i) => fixNode({ id: uid(c.id, 'k', i), node: slug(c.node) || (nodes[0] || {}).id || '', q: String(c.q || c.question || '').trim(), a: String(c.a || c.answer || '').trim() }, 'A card')).filter(c => c.q && c.a);
  const drills = (Array.isArray(p.drills) ? p.drills : []).map((d, i) => fixNode({ id: uid(d.id, 'd', i), node: slug(d.node) || (nodes[0] || {}).id || '', title: String(d.title || 'Drill').slice(0, 70), lang: String(d.lang || mod.lang).toLowerCase(), code: String(d.code || '') }, 'A drill')).filter(d => d.code.trim().split('\n').length >= 2);
  const challenges = (Array.isArray(p.challenges) ? p.challenges : []).map((c, i) => fixNode({ id: uid(c.id, 'c', i), node: slug(c.node) || (nodes[0] || {}).id || '', title: String(c.title || 'Mission').slice(0, 60), lang: String(c.lang || mod.lang).toLowerCase(), task: String(c.task || ''), starter: String(c.starter || ''), solution: String(c.solution || ''), expect: c.expect == null ? '' : String(c.expect) }, 'A mission')).filter(c => c.task);
  if (!nodes.length && !cards.length && !drills.length && !challenges.length) errors.push('The pack is empty.');
  challenges.forEach(c => { if (!LW.RUNTIMES[c.lang]) warnings.push(`Mission "${c.title}" is ${c.lang}: no in-browser runtime, it will be a written mission.`); });
  return { errors, warnings, pack: { module: mod, replace: !!p.replace, nodes, cards, drills, challenges } };
}

// ---------- diff + merge ----------
let EXIST = null;
function mergeList(oldL, newL, replace) {
  if (replace) return newL.slice();
  const map = new Map(oldL.map(x => [x.id, x]));
  newL.forEach(x => map.set(x.id, Object.assign({}, map.get(x.id) || {}, x)));
  return [...map.values()];
}
function merged(pack, exist) {
  const base = exist || { nodes: [], cards: [], drills: [], challenges: [] };
  return {
    id: pack.module.id, code: pack.module.code, name: pack.module.name, lang: pack.module.lang,
    nodes: mergeList(base.nodes, pack.nodes, pack.replace),
    cards: mergeList(base.cards, pack.cards, pack.replace),
    drills: mergeList(base.drills, pack.drills, pack.replace),
    challenges: mergeList(base.challenges, pack.challenges, pack.replace)
  };
}
function diffCount(oldL, newL) {
  const ids = new Set((oldL || []).map(x => x.id));
  let add = 0, upd = 0; newL.forEach(x => ids.has(x.id) ? upd++ : add++);
  return { add, upd };
}

// ---------- prompt for the Claude Project ----------
function buildPrompt(t) {
  const ex = t.exist;
  const existing = ex ? `\nTHIS IS AN UPDATE. Existing module "${ex.id}" already has:\n- nodes: ${ex.nodes.map(n => `${n.id} (${n.name})`).join('; ')}\n- ${ex.cards.length} cards (highest id ${ex.cards.map(c => c.id).slice(-1)[0] || 'none'}), ${ex.drills.length} drills, ${ex.challenges.length} missions.\nImprove existing topics by REUSING their node ids (same id = update). Add new topics as new nodes. Give new cards, drills and missions new ids that don't clash. Only include what is new or changed.` : '\nTHIS IS A NEW MODULE.';
  return `You are building a study pack for LONEWOLF OS, my personal revision app. Convert my lecture notes (attached to this message) into ONE lwpack JSON.\n\nMODULE: id "${t.mod.id}", code "${t.mod.code}", name "${t.mod.name}", language "${t.mod.lang}".${existing}\n\n${SPEC}\n\n${RULES}`;
}

// ---------- files ----------
const readText = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsText(f); });
function download(name, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  LW.toast('Saved ' + name);
}
LW.download = download;
const toPack = mod => ({ format: 'lwpack', version: 1, module: { id: mod.id, code: mod.code, name: mod.name, lang: mod.lang }, replace: false, nodes: mod.nodes, cards: mod.cards, drills: mod.drills, challenges: mod.challenges });

// ---------- UI ----------
const MODES = [['new', '＋', 'New module', 'Lecture notes → a brand-new module'], ['update', '↻', 'Update module', 'New or better notes → merged into Intel, cards, drills'], ['paper', '✎', 'Past paper', 'Lecturer\'s exam → practice + Exam Sim'], ['vault', '▤', 'Vault', 'Modules & papers: open, export, delete']];
const steps = (one) => `<div class="fstep"><span class="fn">01</span><div>${one}</div></div>
  <div class="fstep"><span class="fn">02</span><div><b>In Claude → LONEWOLF Forge project → new session:</b> paste the prompt, attach the notes (PDF, Word, photos), send.</div></div>
  <div class="fstep"><span class="fn">03</span><div><b>Paste Claude's JSON reply</b> (or load the .json file), then check it.
    <textarea class="ta" id="fPackText" placeholder='{"format":"lwpack", ...}' aria-label="Pack JSON"></textarea>
    <div class="row"><button class="btn go" id="fPackCheck">Check pack</button><label class="btn" for="fPackFile">Load .json file</label><input type="file" id="fPackFile" accept=".json,.lwpack,application/json" hidden></div></div></div>
  <div id="fPreview"></div>`;
function render() {
  $('#fModes').innerHTML = MODES.map(([k, ic, t, d]) => `<button class="fmode${MODE === k ? ' on' : ''}" data-fm="${k}"><i>${ic}</i><b>${t}</b><small>${d}</small></button>`).join('');
  const body = $('#fBody'); PENDING = null;
  if (MODE === 'new') {
    body.innerHTML = steps(`<b>Name the module, then copy the prompt.</b><div class="grid2" style="margin-top:8px">
      <label>Code<input class="inp" id="fCode" placeholder="e.g. FLOGIC" maxlength="12"></label>
      <label>Module name<input class="inp" id="fName" placeholder="e.g. Formal Logic"></label>
      <label>Code language<select class="inp" id="fLang">${LANGS.map(l => `<option value="${l}">${LNAME[l]}</option>`).join('')}</select></label></div>
      <div class="row"><button class="btn go" id="fPrompt">⧉ Copy prompt</button></div>`);
  } else if (MODE === 'update') {
    const mods = LW.modules();
    if (!mods.length) { body.innerHTML = '<p class="empty">No modules yet. Use New module first.</p>'; return; }
    const cur = (LW.MOD && LW.MOD.id) || mods[0].id;
    body.innerHTML = steps(`<b>Pick the module, then copy the prompt</b> (it lists everything the module already has, so Claude updates instead of duplicating).
      <div class="row" style="margin-top:8px"><select class="inp" id="fTarget" style="flex:1;margin:0">${mods.map(m => `<option value="${esc(m.id)}"${m.id === cur ? ' selected' : ''}>${esc(m.code)} · ${esc(m.name)}</option>`).join('')}</select><button class="btn go" id="fPrompt">⧉ Copy prompt</button></div>
      <p class="hint2" style="margin-top:6px">Your progress (read, hacked, card boxes) is kept. Same id = updated, new id = added. Changes show in Intel straight away.</p>`);
  } else if (MODE === 'paper') {
    body.innerHTML = '<div id="fPaper"></div>';
    if (LW.papers) LW.papers.mountImporter($('#fPaper'));
  } else renderVault();
}
async function targetInfo() {
  if (MODE === 'new') {
    const code = ($('#fCode').value || '').trim().toUpperCase(), name = ($('#fName').value || '').trim();
    if (!code || !name) { LW.toast('Fill in Code and Module name first', true); return null; }
    if (LW.modules().some(m => m.id === slug(code))) { LW.toast(`${code} already exists: use Update module`, true); return null; }
    return { mod: { id: slug(code), code, name, lang: $('#fLang').value }, exist: null };
  }
  const exist = await LW.getModule($('#fTarget').value);
  return { mod: { id: exist.id, code: exist.code, name: exist.name, lang: exist.lang }, exist };
}
async function preview(result, source) {
  const box = $('#fPreview'); if (!box) return;
  if (result.errors.length) {
    PENDING = null; window.SFX && SFX.play('denied');
    box.innerHTML = `<div class="fprev bad"><b>✕ Pack rejected</b>${result.errors.map(e => `<p class="hint2">${esc(e)}</p>`).join('')}</div>`; return;
  }
  EXIST = await LW.getModule(result.pack.module.id);
  const fresh = validate(Object.assign({ format: 'lwpack' }, result.pack));
  const p = fresh.pack; PENDING = p;
  const warn = fresh.warnings.slice();
  if (MODE === 'update' && $('#fTarget') && p.module.id !== $('#fTarget').value) warn.unshift(`This pack is for "${p.module.code}", not the module you picked. Deploying will ${EXIST ? 'update ' + p.module.code : 'create a NEW module'}.`);
  if (MODE === 'new' && EXIST) warn.unshift(`${p.module.code} already exists: this will UPDATE it.`);
  const rows = [['Nodes', p.nodes, EXIST && EXIST.nodes], ['Cards', p.cards, EXIST && EXIST.cards], ['Drills', p.drills, EXIST && EXIST.drills], ['Missions', p.challenges, EXIST && EXIST.challenges]];
  box.innerHTML = `<div class="fprev"><div class="row" style="justify-content:space-between"><b>${esc(p.module.code)} · ${esc(p.module.name)}</b><span class="pill ${EXIST ? '' : 'go'}">${EXIST ? 'UPDATE' : 'NEW MODULE'}</span></div>
    <p class="hint2">${esc(source)} · ${esc(LNAME[p.module.lang] || p.module.lang)}${p.replace ? ' · <span class="warn">replace mode: old items are dropped</span>' : ''}</p>
    <div class="grid"><table><thead><tr><th></th><th>New</th><th>Updated</th><th>After deploy</th></tr></thead><tbody>${rows.map(([k, l, old]) => { const d = diffCount(old, l); const total = p.replace ? l.length : (old ? old.length : 0) + d.add; return `<tr><td>${k}</td><td>+${d.add}</td><td>${d.upd}</td><td>${total}</td></tr>`; }).join('')}</tbody></table></div>
    ${warn.length ? `<details ${warn.length < 3 ? 'open' : ''}><summary class="warn">${warn.length} warning${warn.length > 1 ? 's' : ''}</summary>${warn.slice(0, 40).map(w => `<p class="hint2">⚠ ${esc(w)}</p>`).join('')}</details>` : ''}
    <div class="plist">${p.nodes.map(n => `<div><span class="pill">${esc(n.code)}</span>${esc(n.name)}</div>`).join('')}</div>
    <div class="row"><button class="btn go" id="fDeploy">⇪ Deploy</button><button class="btn" id="fDiscard">Discard</button></div></div>`;
  window.SFX && SFX.play('granted');
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function renderVault() {
  const mods = LW.modules(), papers = (LW.papers && LW.papers.list()) || [];
  $('#fBody').innerHTML = `<h3 class="fh">MODULES · ${mods.length}</h3><div id="fVault">${mods.map(m => `<div class="vrow"><div><b>${esc(m.code)}</b> ${esc(m.name)}<small>${m.src === 'vault' ? (LW.VAULT[m.id] && LW.VAULT[m.id].updated ? 'forged · updated ' + new Date(LW.VAULT[m.id].updated).toLocaleDateString() : 'forged') : 'built-in'}</small></div>
    <div class="row"><button class="btn sm" data-open="${esc(m.id)}">Open</button><button class="btn sm" data-exp="${esc(m.id)}">Export</button>${m.src === 'vault' ? `<button class="btn sm red" data-del="${esc(m.id)}">Delete</button>` : ''}</div></div>`).join('') || '<p class="empty">No modules.</p>'}</div>
    <h3 class="fh">PAST PAPERS · ${papers.length}</h3><div>${papers.map(p => `<div class="vrow"><div><b>${esc(p.code)}</b> ${esc(p.title)}<small>${p.qs} questions · ${p.marks} marks</small></div><div class="row"><button class="btn sm" data-popen="${esc(p.id)}">Open</button><button class="btn sm red" data-pdel2="${esc(p.id)}">Delete</button></div></div>`).join('') || '<p class="empty">No papers yet.</p>'}</div>
    <p class="hint2" style="margin-top:12px">Restoring a module from an exported file? Use New module → step 03 → Load .json file.</p>`;
}

// ---------- events ----------
document.addEventListener('click', async e => {
  if (!e.target.closest('#v-forge')) return;
  const m = e.target.closest('[data-fm]'); if (m) { MODE = m.dataset.fm; window.SFX && SFX.play('tick'); return render(); }
  const id = e.target.id, b = e.target.closest('button');
  if (id === 'fPrompt') { const t = await targetInfo(); if (!t) return; await LW.copyText(buildPrompt(t), `Prompt copied. Paste it in a new LONEWOLF Forge session${t.exist ? '' : ' with your notes'}.`); return; }
  if (id === 'fPackCheck') { const t = $('#fPackText').value.trim(); if (!t) return LW.toast('Paste a pack first', true); return preview(validate(t), 'Pasted pack'); }
  if (id === 'fDiscard') { PENDING = null; $('#fPreview').innerHTML = ''; return; }
  if (id === 'fDeploy' && PENDING) {
    const mod = merged(PENDING, EXIST);
    await LW.putModule(mod);
    window.SFX && SFX.play('deploy');
    LW.addXP(20, `${mod.code} DEPLOYED`); LW.save();
    PENDING = null; $('#fPackText').value = '';
    $('#fPreview').innerHTML = `<div class="fprev"><b>✓ ${esc(mod.code)} deployed</b><p class="hint2">${mod.nodes.length} nodes · ${mod.cards.length} cards · ${mod.drills.length} drills · ${mod.challenges.length} missions. It's live in Intel and the module menu.</p><div class="row"><button class="btn go" data-open="${esc(mod.id)}">Open in Intel</button></div></div>`;
    return;
  }
  if (!b) return;
  if (b.dataset.open) { $('#modSel').value = b.dataset.open; $('#modSel').dispatchEvent(new Event('change')); LW.go('intel'); }
  if (b.dataset.exp) { const mm = await LW.getModule(b.dataset.exp); download(`${mm.id}.lwpack.json`, toPack(mm)); }
  if (b.dataset.del) { if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Confirm delete'; return; } await LW.deleteModule(b.dataset.del); LW.toast('Module deleted'); renderVault(); }
  if (b.dataset.popen) LW.ops.open('papers', { practice: b.dataset.popen, q: 0 });
  if (b.dataset.pdel2) { if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Confirm delete'; return; } LW.papers.remove(b.dataset.pdel2); renderVault(); }
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'fPackFile') return;
  const f = e.target.files[0]; if (!f) return;
  const txt = await readText(f);
  $('#fPackText').value = txt.length > 200000 ? '' : txt;
  preview(validate(txt), f.name); e.target.value = '';
});
LW.onView('forge', () => { if (MODE === 'vault') renderVault(); });
LW.on('ready', render);
LW.on('module', () => { if (MODE === 'vault') renderVault(); });
LW.forge = { validate, SPEC, open: m => { MODE = m; render(); LW.go('forge'); } };
}

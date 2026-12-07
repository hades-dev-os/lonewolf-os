// LONEWOLF OS · CODE (v3.5): your project, line by line. Intel → 💻 Code.
// Import a project .zip → read every file with colours, tap a LINE for plain English, tap a WORD for its meaning,
// see which files are linked, the site map (what code does what) and Defense mode (lecturer questions).
// Explanations: your explanation pack (.json, written for the project) first, then the built-in explainer + glossary.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, X = () => O.X(), sfx = n => O.sfx(n), R = () => LW.radio, G = () => window.LW_GLOSS || {};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const TEXT = /\.(php|phtml|inc|js|mjs|ts|css|scss|html?|sql|md|txt|json|xml|py|java|cs|c|cpp|h|rb|go|yml|yaml|ini|env\.example|htaccess)$|(^|\/)\.htaccess$/i;
const SKIP = /(^|\/)(node_modules|vendor|\.git|\.idea|\.vs|__MACOSX)\//i;
const MODID = () => LW.MOD && LW.MOD.id;
const projects = mod => O.live(X().codes || {}).filter(([, p]) => !mod || p.mod === mod).map(([id, p]) => Object.assign({ id }, p)).sort((a, b) => (b.t || 0) - (a.t || 0));

// ================= state =================
let P = null;            // { id, name, files:{path:text}, pack, idx (symbols), links }
let FILE = null, SEL = null, MODE = local.get('lw-cx-mode') || 'code';
const wrapOn = () => local.get('lw-cx-wrap') == null ? innerWidth < 900 : local.get('lw-cx-wrap') === '1';
const hideC = () => local.get('lw-cx-hidec') === '1';

// ================= zip import =================
async function unzipAll(buf) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {}, dec = new TextDecoder();
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('That is not a valid .zip file');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), usize = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)).replace(/\\/g, '/'); p += 46 + nl + xl + cl;
    if (name.endsWith('/') || SKIP.test(name) || !TEXT.test(name) || usize > 600 * 1024) continue;
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u8.subarray(start, start + size);
    try { out[name] = method === 0 ? dec.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } catch (err) {}
  }
  // strip one shared top folder (Fitforge-Hub/...)
  const names = Object.keys(out); if (!names.length) throw new Error('No code files found in that zip');
  const top = names[0].split('/')[0]; const shared = names.every(n => n.startsWith(top + '/'));
  const files = {}; names.sort().forEach(n => { files[shared ? n.slice(top.length + 1) : n] = out[n].replace(/\r\n?/g, '\n'); });
  return { files, top: shared ? top : '' };
}
async function importZip(file) {
  const st = $('#cxStat'); const say = m => { if (st) st.textContent = m; };
  try {
    say('Unpacking ' + file.name + '…');
    const { files, top } = await unzipAll(await file.arrayBuffer());
    const id = O.uid(), name = (top || file.name.replace(/\.zip$/i, '')).replace(/[-_]+/g, ' ');
    const lines = Object.values(files).reduce((a, t) => a + t.split('\n').length, 0);
    X().codes[id] = { name, mod: MODID(), files: Object.keys(files).length, lines, t: Date.now(), prog: {}, pack: 0, cloud: 0 };
    say('Saving…');
    const ok = await R().store.put('code~' + id, { v: 1, name, files, pack: null }).catch(() => false);
    X().codes[id].cloud = ok ? 1 : 0;
    LW.save(true); local.set('lw-cx-cur-' + MODID(), id); sfx('granted');
    LW.toast(`💻 ${name}: ${Object.keys(files).length} files · ${lines} lines`);
    P = null; await open(id); render();
  } catch (e) { say(''); LW.toast(e.message || 'Could not read that zip', true); sfx('denied'); }
}
async function importPack(file) {
  try {
    const pack = JSON.parse(await file.text());
    if (pack.format !== 'lwcode') throw new Error('Not a LONEWOLF code pack (format "lwcode")');
    if (!P) throw new Error('Import the project .zip first');
    P.pack = pack; const up = await R().store.put('code~' + P.id, { v: 1, name: P.name, files: P.files, pack }).catch(() => false);
    const rec = X().codes[P.id]; rec.pack = 1; rec.cloud = up ? 1 : 0; rec.t = Date.now(); LW.save(true); sfx('breach');
    if (!up) LW.toast('⚠ Saved on this device, but the cloud upload failed: ' + (R().store.lastError || 'unknown error'), true);
    const nf = Object.keys(pack.files || {}).length; LW.toast(`📘 Explanation pack loaded: ${nf} files · ${(pack.features || []).length} flows · ${(pack.questions || []).length} questions`);
    index(); render();
  } catch (e) { LW.toast(e.message || 'Could not read that pack', true); sfx('denied'); }
}
async function open(id) {
  if (P && P.id === id) return true;
  const d = await R().store.get('code~' + id).catch(() => null);
  if (!d) { LW.toast('This project\'s code is on another device (it syncs once that device is online)', true); return false; }
  P = { id, name: d.name, files: d.files, pack: d.pack }; index(); FILE = null; SEL = null; return true;
}

// ================= language + tokenizer =================
const langOf = f => /\.(php|phtml|inc)$/i.test(f) ? 'php' : /\.(js|mjs|ts)$/i.test(f) ? 'js' : /\.s?css$/i.test(f) ? 'css' : /\.html?$/i.test(f) ? 'html' : /\.sql$/i.test(f) ? 'sql' : /\.md$/i.test(f) ? 'md' : /htaccess$/i.test(f) ? 'apache' : 'txt';
const PHPK = new Set('abstract and as break case catch class clone const continue declare default do echo else elseif empty endfor endforeach endif endwhile exit extends final finally fn for foreach function global if implements include include_once instanceof interface isset list match namespace new or print private protected public readonly require require_once return static switch throw trait try unset use var while yield null true false self parent array int float string bool void mixed'.split(' '));
const JSK = new Set('var let const function return if else for while do switch case break continue new this typeof instanceof try catch finally throw null true false undefined async await class extends of in document window'.split(' '));
const SQLK = new Set('SELECT FROM WHERE INSERT INTO VALUES UPDATE SET DELETE REPLACE JOIN LEFT RIGHT INNER ON ORDER BY GROUP DESC ASC LIMIT OFFSET LIKE AND OR NOT NULL EXISTS DISTINCT AS COUNT COALESCE NULLIF CREATE TABLE DATABASE DROP ALTER ADD PRIMARY KEY UNIQUE FOREIGN REFERENCES CASCADE CONSTRAINT DEFAULT ENGINE CHARSET COLLATE IF USE START TRANSACTION COMMIT UNSIGNED AUTO_INCREMENT MODIFY'.split(' '));
// one line → tokens [{k,t}], carrying state between lines (inside PHP? inside a comment?)
function tokenize(line, lang, st) {
  const out = []; let i = 0; const push = (k, t) => { if (t) out.push({ k, t }); };
  const L = line.length;
  while (i < L) {
    const rest = line.slice(i);
    if (st.bc) { const e = rest.indexOf(st.bc); if (e < 0) { push('c', rest); break; } push('c', rest.slice(0, e + st.bc.length)); i += e + st.bc.length; st.bc = null; continue; }
    if (lang === 'php' && !st.php) {   // HTML part of a PHP file
      let m;
      if ((m = rest.match(/^<\?(php|=)?/))) { push('x', m[0]); i += m[0].length; st.php = true; continue; }
      if (rest.startsWith('<!--')) { const e = rest.indexOf('-->'); if (e < 0) { push('c', rest); st.bc = '-->'; break; } push('c', rest.slice(0, e + 3)); i += e + 3; continue; }
      if ((m = rest.match(/^<\/?[a-zA-Z][\w-]*/))) { push('t', m[0]); i += m[0].length; st.tag = true; continue; }
      if (st.tag && (m = rest.match(/^[\w:-]+(?==)/))) { push('a', m[0]); i += m[0].length; continue; }
      if (st.tag && (m = rest.match(/^"[^"]*"?|^'[^']*'?/))) { if (m[0].includes('<?')) { const k = m[0].indexOf('<?'); push('s', m[0].slice(0, k)); i += k; continue; } push('s', m[0]); i += m[0].length; continue; }
      if ((m = rest.match(/^\/?>/))) { push('t', m[0]); i += m[0].length; st.tag = false; continue; }
      if ((m = rest.match(/^&[#\w]+;/))) { push('p', m[0]); i += m[0].length; continue; }
      const nx = rest.search(/<|&|"|'|\/?>/); const chunk = nx <= 0 ? rest.slice(0, Math.max(1, nx)) : rest.slice(0, nx);
      push(st.tag ? 'p' : 'h', chunk); i += chunk.length; continue;
    }
    // code (PHP / JS / CSS / SQL)
    let m;
    if (lang === 'php' && rest.startsWith('?>')) { push('x', '?>'); i += 2; st.php = false; continue; }
    if ((lang === 'php' || lang === 'js' || lang === 'css') && rest.startsWith('/*')) { const e = rest.indexOf('*/', 2); if (e < 0) { push('c', rest); st.bc = '*/'; break; } push('c', rest.slice(0, e + 2)); i += e + 2; continue; }
    if ((lang === 'php' || lang === 'js') && rest.startsWith('//')) { const e = lang === 'php' ? rest.indexOf('?>') : -1; const c = e < 0 ? rest : rest.slice(0, e); push('c', c); i += c.length; continue; }
    if (((lang === 'php' && rest[0] === '#') || (lang === 'apache' && /^\s*#/.test(line) && i === line.search(/\S/))) && !rest.startsWith('#[')) { push('c', rest); break; }
    if (lang === 'sql' && rest.startsWith('--')) { push('c', rest); break; }
    if (lang === 'sql' && rest.startsWith('/*')) { const e = rest.indexOf('*/', 2); if (e < 0) { push('c', rest); st.bc = '*/'; break; } push('c', rest.slice(0, e + 2)); i += e + 2; continue; }
    if (lang === 'md') { push(/^#/.test(line) ? 'k' : 'h', line); break; }
    if ((m = rest.match(/^\s+/))) { push('sp', m[0]); i += m[0].length; continue; }
    if (rest[0] === "'" || rest[0] === '"' || rest[0] === '`') {
      const q = rest[0]; let j = 1; while (j < rest.length && rest[j] !== q) { if (rest[j] === '\\') j++; j++; }
      const s = rest.slice(0, j + 1); push('s', s); i += s.length; if (j >= rest.length) st.str = q; continue;
    }
    if ((m = rest.match(/^\$[A-Za-z_]\w*/))) { push('v', m[0]); i += m[0].length; continue; }
    if ((m = rest.match(/^\d+(\.\d+)?/))) { push('n', m[0]); i += m[0].length; continue; }
    if (lang === 'css' && (m = rest.match(/^[.#]?[A-Za-z_-][\w-]*(?=\s*:)/))) { push('a', m[0]); i += m[0].length; continue; }
    if (lang === 'css' && (m = rest.match(/^[.#@:]?[A-Za-z_-][\w-]*/))) { push(/^[.#]/.test(m[0]) ? 'f' : m[0][0] === '@' ? 'k' : 'w', m[0]); i += m[0].length; continue; }
    if ((m = rest.match(/^[A-Za-z_\\][\w\\]*/))) {
      const w = m[0], next = rest.slice(w.length).match(/^\s*\(/);
      const kw = lang === 'php' ? PHPK.has(w.toLowerCase()) : lang === 'js' ? JSK.has(w) : lang === 'sql' ? SQLK.has(w.toUpperCase()) : false;
      push(kw ? 'k' : next ? 'f' : /^[A-Z][A-Z0-9_]+$/.test(w) ? 'C' : /^[A-Z]/.test(w) ? 'T' : 'w', w); i += w.length; continue;
    }
    if ((m = rest.match(/^(===|!==|=>|->|::|\?\?|\?->|&&|\|\||<=|>=|==|!=|<>|\+\+|--|\.=|\+=|-=|\*=)/))) { push('o', m[0]); i += m[0].length; continue; }
    push('p', rest[0]); i++;
  }
  return out;
}
const TAPPABLE = new Set(['k', 'f', 'v', 'C', 'T', 'w', 'o', 'x', 't', 'a', 's']);
function lineHTML(toks, hide) {
  let lead = true;
  return toks.map(tk => {
    if (tk.k === 'sp') { const h = lead ? `<i class="ind" style="--w:${tk.t.replace(/\t/g, '    ').length}"></i>` : esc(tk.t); return h; }
    lead = false;
    if (tk.k === 'c' && hide) return '';
    const tap = TAPPABLE.has(tk.k) && tk.t.trim().length;
    return `<span class="t-${tk.k}"${tap ? ` data-w="${esc(tk.t)}" data-k="${tk.k}"` : ''}>${esc(tk.t)}</span>`;
  }).join('');
}

// ================= symbol index + links =================
function index() {
  const I = { classes: {}, funcs: {}, consts: {}, ids: {}, tables: {}, vars: {} }, links = {}, files = P.files;
  const commentAbove = (lines, i) => { const c = []; for (let j = i - 1; j >= 0; j--) { const t = lines[j].trim(); if (/^(\/\/|#|\*|\/\*)/.test(t)) c.unshift(t.replace(/^(\/\/+|#+|\/\*+|\*+\/?)\s?/, '').replace(/\*\/$/, '').trim()); else break; } return c.filter(x => x && !/^[=\-*]{4,}$/.test(x)).join(' '); };
  Object.entries(files).forEach(([f, text]) => {
    const lines = text.split('\n'), lang = langOf(f);
    lines.forEach((ln, i) => {
      let m;
      if (lang === 'php') {
        if ((m = ln.match(/^\s*(?:abstract\s+|final\s+)?class\s+(\w+)/))) (I.classes[m[1]] ||= []).push({ f, n: i + 1, c: commentAbove(lines, i) || headerComment(lines) });
        if ((m = ln.match(/function\s+(\w+)\s*\(/))) (I.funcs[m[1]] ||= []).push({ f, n: i + 1, c: commentAbove(lines, i), sig: ln.trim(), cls: classAt(lines, i) });
        if ((m = ln.match(/^\s*(?:public\s+|private\s+|protected\s+)?const\s+(\w+)\s*=\s*(.*)/))) (I.consts[m[1]] ||= []).push({ f, n: i + 1, c: commentAbove(lines, i) || (m[2].match(/\/\/\s*(.*)$/) || [])[1] || '', v: m[2].replace(/\/\/.*$/, '').replace(/;\s*$/, '').trim() });
      }
      if (lang === 'js' && (m = ln.match(/function\s+(\w+)\s*\(/))) (I.funcs[m[1]] ||= []).push({ f, n: i + 1, c: commentAbove(lines, i), sig: ln.trim() });
      if ((lang === 'php' || lang === 'html') && (m = ln.match(/\bid="([\w-]+)"/))) (I.ids[m[1]] ||= []).push({ f, n: i + 1 });
      if (lang === 'sql' && (m = ln.match(/CREATE TABLE\s+`?(\w+)`?/i))) I.tables[m[1]] = { f, n: i + 1 };
    });
  });
  // links between files
  const add = (a, b, why, n) => { if (!files[b] || a === b) return; (links[a] ||= { out: {}, in: {} }).out[b] ||= { why, n }; (links[b] ||= { out: {}, in: {} }).in[a] ||= { why, n }; };
  Object.entries(files).forEach(([f, text]) => {
    const dir = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '', lang = langOf(f);
    text.split('\n').forEach((ln, i) => lineLinks(f, dir, ln, lang, I).forEach(l => add(f, l.to, l.why, i + 1)));
  });
  P.idx = I; P.links = links;
}
function headerComment(lines) { const c = []; for (let j = 1; j < Math.min(lines.length, 14); j++) { const t = lines[j].trim(); if (/^(\/\/|#|\*|\/\*)/.test(t)) { const x = t.replace(/^(\/\/+|#+|\/\*+|\*+\/?)\s?/, '').trim(); if (x && !/^[=\-*]{4,}$/.test(x)) c.push(x); } else if (c.length) break; } return c.join(' '); }
function classAt(lines, i) { for (let j = i; j >= 0; j--) { const m = lines[j].match(/^\s*(?:abstract\s+|final\s+)?class\s+(\w+)/); if (m) return m[1]; } return ''; }
const norm = p => { const out = []; p.split('/').forEach(s => { if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); }); return out.join('/'); };
function resolve(dir, rel) { rel = rel.replace(/^\/+/, ''); return norm((dir ? dir + '/' : '') + rel); }
function lineLinks(f, dir, ln, lang, I) {
  const out = [], files = P.files; let m;
  const tryFile = (p, why) => { if (!p) return; p = p.split(/[?#]/)[0]; if (!p) return; const c = [resolve(dir, p), norm(p)]; const hit = c.find(x => files[x]); if (hit) out.push({ to: hit, why }); };
  const re1 = /(?:require|include)(?:_once)?\s*\(?\s*(?:__DIR__\s*\.\s*)?['"]([^'"]+)['"]/g; while ((m = re1.exec(ln))) tryFile(m[1].replace(/^\//, ''), 'loads');
  const re2 = /(?:href|action|src)=["'](?:<\?=\s*BASE_URL\s*\?>\s*\/?)?([\w./-]+\.(?:php|js|css|html?))(?:["'?#])/g; while ((m = re2.exec(ln))) tryFile(m[1], /src=/.test(m[0]) ? 'loads' : /action=/.test(m[0]) ? 'sends form to' : 'links to');
  const re2b = /(?:href|action|src)=["']<\?=\s*BASE_URL\s*\?>\/(?:<\?=[^>]+\?>)?([\w./-]*)/g; while ((m = re2b.exec(ln))) if (m[1]) tryFile(m[1], 'links to');
  const re3 = /redirect\(\s*['"]([\w./-]+\.php)/g; while ((m = re3.exec(ln))) { if (files[norm(m[1])]) out.push({ to: norm(m[1]), why: 'redirects to' }); }
  const re4 = /header\(\s*['"]Location:\s*([\w./-]+\.php)/g; while ((m = re4.exec(ln))) tryFile(m[1], 'redirects to');
  if (lang === 'php') {
    const re5 = /\bnew\s+([A-Z]\w*)|\b([A-Z]\w*)::/g; while ((m = re5.exec(ln))) { const c = m[1] || m[2]; if (c === 'PDO' || c === 'self') continue; const d = I.classes[c]; if (d) out.push({ to: d[0].f, why: 'uses class ' + c }); }
    const re6 = /\b(?:FROM|INTO|UPDATE|JOIN)\s+`?(\w+)`?/g; while ((m = re6.exec(ln))) { const t = I.tables[m[1]]; if (t) out.push({ to: t.f, why: 'table ' + m[1] }); }
  }
  if (lang === 'js') { const re7 = /getElementById\(\s*['"]([\w-]+)['"]/g; while ((m = re7.exec(ln))) (I.ids[m[1]] || []).forEach(d => out.push({ to: d.f, why: 'element #' + m[1] })); }
  return out.filter((l, i, a) => l.to !== f && a.findIndex(x => x.to === l.to && x.why === l.why) === i);
}

// ================= line explainer (built-in, no AI) =================
const W = s => `<code>${esc(s)}</code>`;
function condWords(c) {
  let s = c.trim();
  const rep = [[/\$_SERVER\['REQUEST_METHOD'\]\s*===\s*'POST'/g, 'the form was submitted (POST)'], [/!Csrf::verifyPost\(\)/g, 'the CSRF token is missing or wrong'], [/Csrf::verifyPost\(\)/g, 'the CSRF token is valid'],
    [/\$errors\s*===\s*\[\]/g, 'there are no errors'], [/\$errors\s*!==\s*\[\]/g, 'there are errors'], [/!isset\(([^)]+)\)/g, '$1 does not exist'], [/isset\(([^)]+)\)/g, '$1 exists'], [/!empty\(([^)]+)\)/g, '$1 is not empty'], [/empty\(([^)]+)\)/g, '$1 is empty'],
    [/\s*===\s*null/g, ' is NULL'], [/\s*!==\s*null/g, ' is not NULL'], [/\s*===\s*/g, ' is exactly '], [/\s*!==\s*/g, ' is not '], [/\s*&&\s*/g, ' AND '], [/\s*\|\|\s*/g, ' OR '], [/\s*>=\s*/g, ' ≥ '], [/\s*<=\s*/g, ' ≤ ']];
  rep.forEach(([a, b]) => { s = s.replace(a, b); });
  return s;
}
function describeExpr(r, f) {
  r = r.trim().replace(/;$/, ''); let m;
  if ((m = r.match(/^new\s+(\w+)\(/))) return `a new ${W(m[1])} object` + (P.idx.classes[m[1]] ? ` (your class in ${W(P.idx.classes[m[1]][0].f)})` : '');
  if ((m = r.match(/^\(new\s+(\w+)\(\)\)->(\w+)\(/))) return `the result of ${W(m[2] + '()')} on a fresh ${W(m[1])} object`;
  if ((m = r.match(/^\$_POST\[['"](\w+)['"]\]\s*\?\?\s*(.+)$/))) return `the "${m[1]}" value sent by the form, or ${W(m[2])} if it is missing`;
  if ((m = r.match(/^\$_GET\[['"](\w+)['"]\]/))) return `the "${m[1]}" value from the URL`;
  if ((m = r.match(/^Validator::input\(['"](\w+)['"]\)/))) return `what the user typed in the "${m[1]}" box (trimmed, always text)`;
  if (/^isset\(.+\?.+:/.test(r) || /\?[^?:]+:/.test(r) && !/^['"]/.test(r)) return 'a value picked by a condition (ternary: condition ? if-true : if-false)';
  if ((m = r.match(/^(\w+)::(\w+)\(/))) { const fx = findFunc(m[2], m[1]); return `the result of ${W(m[1] + '::' + m[2] + '()')}` + (fx && fx.c ? ` (${esc(clip(fx.c, 110))})` : ''); }
  if ((m = r.match(/^\$(\w+)->(\w+)\(/))) { const fx = findFunc(m[2], varClass(m[1], f)); return `the result of calling ${W(m[2] + '()')} on ${W('$' + m[1])}` + (fx && fx.c ? ` (${esc(clip(fx.c, 110))})` : ''); }
  if ((m = r.match(/^(\w+)\(/))) { const g = G()[m[1]]; return `the result of ${W(m[1] + '()')}` + (g ? ` (${esc(clip(g, 110))})` : ''); }
  if (/^\[/.test(r)) return 'an array (a list of values)';
  if (/^['"](\s*)(SELECT|INSERT|UPDATE|DELETE|REPLACE)/i.test(r)) return `an SQL query (${sqlWords(r)})`;
  if (/^['"]/.test(r)) return `the text ${W(clip(r, 60))}`;
  if (/^-?\d/.test(r)) return `the number ${W(r)}`;
  if (/^(true|false|null)$/i.test(r)) return W(r);
  return W(clip(r, 80));
}
function sqlWords(s) {
  const u = s.toUpperCase(), t = [];
  if (/\bSELECT\s+COUNT/.test(u)) t.push('counts rows'); else if (/\bSELECT\b/.test(u)) t.push('reads rows');
  if (/\bINSERT\b/.test(u)) t.push('adds a row'); if (/\bREPLACE\b/.test(u)) t.push('adds or replaces a row'); if (/\bUPDATE\b/.test(u)) t.push('changes rows'); if (/\bDELETE\b/.test(u)) t.push('removes rows');
  const tb = s.match(/\b(?:FROM|INTO|UPDATE|JOIN)\s+`?(\w+)`?/gi); if (tb) t.push('table ' + [...new Set(tb.map(x => x.split(/\s+/).pop().replace(/`/g, '')))].join(', '));
  if (/:\w+/.test(s)) t.push('values come through placeholders like ' + s.match(/:\w+/)[0]);
  return t.join(' · ');
}
function varClass(v, f) { const t = P.files[f] || ''; const m = t.match(new RegExp('\\$' + v + '\\s*=\\s*new\\s+(\\w+)')); if (m) return m[1]; if (v === 'this') return null; const m2 = t.match(new RegExp('private\\s+(\\w+)\\s+\\$' + v.replace(/^this->/, ''))); return m2 ? m2[1] : null; }
function findFunc(name, cls) { const l = P.idx.funcs[name]; if (!l) return null; return (cls && l.find(d => d.cls === cls)) || l[0]; }
function auto(f, n) {
  const lines = P.files[f].split('\n'), raw = lines[n - 1] || '', t = raw.trim(), lang = langOf(f); let m;
  if (!t) return 'Empty line: just spacing to keep the code readable.';
  if (lang === 'css') {
    if (/^\/\*/.test(t) || /^\*/.test(t)) return 'Comment (ignored by the browser): ' + W(t.replace(/^\/\*+|\*+\/$/g, '').trim());
    if ((m = t.match(/^@media\s*(.*)\{/))) return `Responsive rule: the styles inside only apply when ${W(m[1].trim())} (e.g. on small screens).`;
    if ((m = t.match(/^([^{]+)\{\s*$/))) return `Starts a style rule for ${selWords(m[1].trim())}.`;
    if ((m = t.match(/^([\w-]+)\s*:\s*(.+?);?\s*$/))) { const g = G()[m[1]]; return `Sets ${W(m[1])} to ${W(m[2])}.` + (g ? ' ' + esc(g) : ''); }
    if (t === '}') return 'Ends the style rule.';
    return 'CSS for the look of the page.';
  }
  if (lang === 'sql') {
    if (/^--/.test(t)) return 'SQL comment (ignored): ' + W(t.replace(/^--\s*/, ''));
    if ((m = t.match(/^CREATE DATABASE.*`(\w+)`/i))) return `Creates the database ${W(m[1])} if it is not there yet (utf8mb4 = full Unicode).`;
    if ((m = t.match(/^USE\s+`?(\w+)`?/i))) return `Selects ${W(m[1])}: every command below runs inside it.`;
    if ((m = t.match(/^CREATE TABLE\s+`?(\w+)`?/i))) return `Creates the table ${W(m[1])}. The lines below are its columns.`;
    if ((m = t.match(/^DROP TABLE/i))) return 'Deletes old copies of the tables, so the script can be imported again safely.';
    if ((m = t.match(/^`(\w+)`\s+(\w+(?:\([^)]*\))?)(.*)/))) { const extra = []; const r = m[3]; if (/UNSIGNED/i.test(r)) extra.push('no negatives'); if (/NOT NULL/i.test(r)) extra.push('must have a value'); if (/DEFAULT NULL/i.test(r)) extra.push('can be empty (NULL)'); const d = r.match(/DEFAULT\s+('[^']*'|\S+)/i); if (d && !/NULL/i.test(d[1])) extra.push('default ' + d[1].replace(/,$/, '')); if (/ON UPDATE/i.test(r)) extra.push('updates itself on every change'); const g = G()[m[2].replace(/\(.*/, '').toLowerCase()]; return `Column ${W(m[1])}: ${W(m[2])}${g ? ' (' + esc(g) + ')' : ''}${extra.length ? ' · ' + extra.join(' · ') : ''}.`; }
    if ((m = t.match(/^ALTER TABLE\s+`?(\w+)`?/i))) return `Changes the table ${W(m[1])}: adds the keys / rules below.`;
    if (/ADD PRIMARY KEY/i.test(t)) return 'Primary key: the column(s) that uniquely identify each row.';
    if (/ADD UNIQUE KEY/i.test(t)) return 'Unique key: no two rows may have the same value(s) here.';
    if ((m = t.match(/ADD CONSTRAINT\s+`?(\w+)`?\s+FOREIGN KEY\s+\(`?(\w+)`?\)\s+REFERENCES\s+`?(\w+)`?\s+\(`?(\w+)`?\)(.*)/i))) return `Foreign key: ${W(m[2])} must match a real ${W(m[3] + '.' + m[4])}.` + (/CASCADE/i.test(m[5]) ? ' ON DELETE CASCADE: deleting that row also deletes these rows.' : /SET NULL/i.test(m[5]) ? ' ON DELETE SET NULL: if that row is deleted, this column becomes NULL (the row stays).' : '');
    if (/ADD KEY/i.test(t)) return 'An index on this column: makes searches and joins on it faster.';
    if (/MODIFY.*AUTO_INCREMENT/i.test(t)) return 'Makes the id column count up automatically (1, 2, 3…).';
    if ((m = t.match(/^INSERT INTO\s+`?(\w+)`?/i))) return `Adds starting (demo) rows into ${W(m[1])}.`;
    if (/^\(/.test(t)) return 'One row of demo data.';
    if (/^(START TRANSACTION|COMMIT)/i.test(t)) return /START/i.test(t) ? 'Starts a transaction: everything until COMMIT succeeds or fails together.' : 'Saves the transaction.';
    if (/^SET /i.test(t)) return 'An import setting (phpMyAdmin) so the script runs the same everywhere.';
    return 'SQL: ' + sqlWords(t);
  }
  if (lang === 'apache') { if (/^#/.test(t)) return 'Comment: ' + W(t.slice(1).trim()); if (/Options -Indexes/.test(t)) return 'Stops Apache from listing the files in this folder.'; if (/FilesMatch/.test(t)) return 'Rule for any file ending in .php (or similar): block it. Even if someone uploads a PHP file, it can never run.'; if (/Require all denied/.test(t)) return 'Nobody may open those files.'; return 'Apache web server setting.'; }
  if (lang === 'md') return /^#/.test(t) ? 'A heading in the README.' : 'README text (documentation, not code).';
  // comments (PHP / JS)
  if (/^(\/\/|#(?!\[)|\*|\/\*)/.test(t)) { const c = t.replace(/^(\/\/+|#+|\/\*+|\*+\/?)\s?/, '').replace(/\*\/$/, '').trim(); return /^[=\-*]{4,}$/.test(c) || !c ? 'Decoration line of a comment box.' : 'Comment (the computer ignores it): ' + W(c); }
  if (lang === 'js') return autoJs(t);
  // PHP & templates
  if (t === '<?php') return 'Starts PHP code: everything below runs on the server.';
  if (t === '?>') return 'Ends the PHP part. Everything after this is HTML sent to the browser.';
  if (/^declare\(strict_types=1\)/.test(t)) return esc(G().strict_types);
  if ((m = t.match(/^(require|include)(_once)?\s+(.+);/))) { const to = lineLinks(f, f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '', t, 'php', P.idx)[0]; return `Loads ${to ? W(to.to) : W(m[3])}${m[2] ? ' (only once, even if asked again)' : ''}, so its code can be used here.${m[1] === 'require' ? ' If the file is missing, the page stops.' : ''}`; }
  if ((m = t.match(/^<\?php\s+(if|elseif)\s*\((.*)\)\s*:\s*\?>/))) return `Template: show the HTML below only if ${esc(condWords(m[2]))}.`;
  if (/^<\?php\s+else\s*:\s*\?>/.test(t)) return 'Template: otherwise (none of the conditions above), show the HTML below.';
  if (/^<\?php\s+end(if|foreach|for|while);?\s*\?>/.test(t)) return 'Template: ends the condition / loop block.';
  if ((m = t.match(/^<\?php\s+foreach\s*\((.+?)\s+as\s+(.+?)\)\s*:\s*\?>/))) return `Template: repeat the HTML below for every item of ${W(m[1])} (each one is ${W(m[2])}).`;
  if ((m = t.match(/^<\?php\s*\/\/\s*(.*?)\s*\?>/))) return 'Comment hidden in the template (not sent to the browser): ' + W(m[1]);
  if ((m = t.match(/^<\?=\s*(.+?)\s*\?>$/))) return printWords(m[1]);
  if ((m = t.match(/^<\?php\s+(.+?);?\s*\?>$/))) return 'Runs one PHP statement inside the HTML: ' + W(m[1]);
  if (/^</.test(t) && !/^<\?/.test(t)) return htmlWords(t, f);
  if ((m = t.match(/^(?:abstract\s+|final\s+)?class\s+(\w+)/))) return `Starts the class ${W(m[1])}: a blueprint that groups the data and functions about this one thing. Everything until its closing } belongs to it.`;
  if ((m = t.match(/^(public|private|protected)?\s*(static\s+)?function\s+(\w+)\s*\((.*?)\)?\s*(?::\s*(\??\w+))?\s*\{?$/))) { const params = (m[4] || '').split(',').map(x => x.trim()).filter(Boolean).map(x => (x.match(/\$\w+/) || [x])[0]); const vis = m[1] === 'private' ? 'private (only this class can call it)' : m[1] === 'protected' ? 'protected' : 'public (other files can call it)'; return `Defines ${m[3] === '__construct' ? 'the constructor (runs on new …)' : 'the method ' + W(m[3] + '()')}${m[1] ? ', ' + vis : ''}${m[2] ? ', static (called as Class::' + m[3] + '() without new)' : ''}.` + (params.length ? ` It takes ${params.map(W).join(', ')}.` : ' It takes no input.') + (m[5] ? ` It returns ${W(m[5])}${m[5][0] === '?' ? ' (or NULL)' : ''}.` : ''); }
  if ((m = t.match(/^(?:public|private|protected)?\s*const\s+(\w+)\s*=\s*(.+?);?\s*(\/\/.*)?$/))) return `Constant ${W(m[1])} = ${W(m[2].replace(/;$/, ''))}: a fixed value that never changes.` + (m[3] ? ' ' + esc(m[3].replace(/^\/\/\s*/, '')) : '');
  if ((m = t.match(/^(public|private|protected)\s+(static\s+)?(\??[\w\\]+)\s+\$(\w+)(\s*=\s*([^;]+))?;/))) return `Property ${W('$' + m[4])} of type ${W(m[3])}${m[1] === 'private' ? ', private (hidden inside the class)' : ''}${m[2] ? ', static (shared by the whole class)' : ''}${m[6] ? ', starting as ' + W(m[6]) : ''}.`;
  if ((m = t.match(/^(?:\}\s*)?(if|elseif)\s*\((.*)\)\s*\{?$/)) || (m = t.match(/^(?:\}\s*)?(if|elseif)\s*\((.*)\)\s*:$/))) return `${m[1] === 'elseif' ? 'Otherwise, if' : 'If'} ${esc(condWords(m[2]))}, run the block below.`;
  if (/^(\}\s*)?else\s*\{?$/.test(t)) return 'Otherwise (the conditions above were false), run the block below.';
  if ((m = t.match(/^foreach\s*\((.+?)\s+as\s+(.+?)\)/))) return `Loop: go through every item of ${W(m[1])}; each turn, the current item is ${W(m[2])}.`;
  if ((m = t.match(/^for\s*\((.*)\)/))) return `Counting loop: ${W(m[1])} (start; keep going while; step).`;
  if (/^try\s*\{/.test(t)) return 'Try the code below; if it throws an error, the catch block handles it instead of crashing.';
  if ((m = t.match(/^\}?\s*catch\s*\((\w+)\s+\$(\w+)\)/))) return `If a ${W(m[1])} happened above, handle it here (the error is in ${W('$' + m[2])}).`;
  if ((m = t.match(/^throw\s+new\s+(\w+)\((.*)\)/))) return `Raises a ${W(m[1])} error with the message ${W(m[2])}. The script stops unless something catches it.`;
  if ((m = t.match(/^return\s*(.*);$/))) return m[1] ? `Sends back ${describeExpr(m[1], f)} to whoever called this function.` : 'Leaves the function here.';
  if (/^exit;?$/.test(t)) return 'Stops the script right here (nothing below runs).';
  if ((m = t.match(/^(?:Auth::)?redirect\(['"]([^'"]+)['"]/)) || (m = t.match(/Auth::redirect\((.+)\);/))) return `Sends the browser to ${W(m[1].replace(/['"]/g, ''))} and stops this page.`;
  if ((m = t.match(/^header\(['"]Location:\s*(.*)\);/))) return 'Tells the browser to go to another page (a redirect): ' + W(m[1]);
  if ((m = t.match(/^\$_SESSION\[['"](\w+)['"]\]\s*=\s*(.+);/))) return `Remembers ${W(m[1])} in the session (kept on the server between pages): ${describeExpr(m[2], f)}.`;
  if ((m = t.match(/^unset\((.+)\);/))) return `Deletes ${W(m[1])}, so it is used only once.`;
  if ((m = t.match(/^Flash::set\(['"](\w+)['"],\s*(.+)\);/))) return `Saves a one-time ${m[1]} message to show on the next page: ${W(clip(m[2], 90))}.`;
  if ((m = t.match(/^\$(\w+)\s*(\.?=)\s*(.+)$/)) && !/^\$\w+\s*==/.test(t)) {
    if (m[2] === '.=') return `Adds more text to the end of ${W('$' + m[1])}: ${W(clip(m[3], 70))}.`;
    const rhs = m[3].replace(/\s*\/\/.*$/, ''); const c = (m[3].match(/\/\/\s*(.*)$/) || [])[1];
    if (/\[$/.test(rhs.trim())) return `Starts building the array ${W('$' + m[1])} (its items are on the next lines).`;
    return `Stores ${describeExpr(rhs, f)} in ${W('$' + m[1])}.` + (c ? ' ' + esc(c) : '');
  }
  if ((m = t.match(/^\$this->(\w+)\s*=\s*(.+);/))) return `Saves ${describeExpr(m[2], f)} into this object's property ${W(m[1])}.`;
  if ((m = t.match(/^self::\$(\w+)\s*=\s*(.+);/))) return `Saves ${describeExpr(m[2], f)} into the static property ${W(m[1])} (shared by the class).`;
  if ((m = t.match(/^\$(\w+)\[(.*?)\]\s*=\s*(.+);/))) return `Sets item ${W(m[2])} of ${W('$' + m[1])} to ${describeExpr(m[3], f)}.`;
  if ((m = t.match(/^['"]?([:\w]+)['"]?\s*=>\s*(.+?),?$/))) return `Array entry: ${W(m[1])} → ${describeExpr(m[2].replace(/,$/, ''), f)}.`;
  if ((m = t.match(/^(?:\$(\w+)|(\w+))(->|::)(\w+)\((.*)/))) { const cls = m[2] || varClass(m[1], f); const fx = findFunc(m[4], cls); const g = G()[m[4]]; return `Calls ${W(m[4] + '()')} on ${W(m[2] || '$' + m[1])}.` + (fx && fx.c ? ' ' + esc(clip(fx.c, 140)) : g ? ' ' + esc(g) : ''); }
  if ((m = t.match(/^(\w+)\((.*)\);/))) { const g = G()[m[1]]; return `Calls ${W(m[1] + '()')}.` + (g ? ' ' + esc(g) : ''); }
  if (/^echo\s/.test(t)) return 'Prints this into the page: ' + W(clip(t.slice(5), 90));
  if (/^['"]\s*(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|LEFT|ORDER|GROUP|LIMIT|SET|VALUES|REPLACE)/i.test(t) || /^(SELECT|INSERT|UPDATE|DELETE|FROM|WHERE|JOIN|LEFT|ORDER|GROUP|LIMIT|SET|VALUES|AND|OR)\b/.test(t)) return 'Part of the SQL query: ' + esc(sqlClause(t));
  if (/^[\])};,]+$/.test(t)) return t.startsWith('}') ? 'Closes the block that was opened above with {.' : 'Closes the list / call that started above.';
  if (t === '{') return 'Opens the block of code that belongs to the line above.';
  if (/^\./.test(t)) return 'Continues the text from the line above (the dot joins strings).';
  if (/^(&&|\|\|)/.test(t)) return 'Continues the condition from the line above: ' + esc(condWords(t));
  if (/^\?|^:/.test(t)) return 'Part of a ternary (condition ? if-true : if-false) started above.';
  return '';
}
function sqlClause(t) {
  const u = t.replace(/^['"]/, '').trim(), k = (u.match(/^(\w+)/) || [''])[1].toUpperCase();
  const g = { SELECT: 'reads these columns', FROM: 'from this table', WHERE: 'only rows matching this rule', JOIN: 'joins rows of another table that match', LEFT: 'joins another table but keeps rows even with no match', ORDER: 'sorts the results', GROUP: 'one result per group', LIMIT: 'how many rows (one page)', SET: 'the columns to change', VALUES: 'the values for the new row', INSERT: 'adds a row', UPDATE: 'changes rows', DELETE: 'removes rows', AND: 'and also this condition', OR: 'or this condition', REPLACE: 'adds or overwrites a row' }[k];
  return (g ? g + ': ' : '') + clip(u, 120) + (/:\w+/.test(u) ? ' (the :names are placeholders, filled safely by execute())' : '');
}
function printWords(x) {
  let m;
  if ((m = x.match(/^Validator::escape\((.+)\)$/))) return `Prints ${W(m[1])} into the page, escaped first so it cannot inject HTML/JavaScript (XSS protection).`;
  if (/^Csrf::field\(\)$/.test(x)) return 'Prints the hidden CSRF token field inside this form. The server checks it when the form comes back.';
  if (/^Flash::render\(\)$/.test(x)) return 'Prints the one-time success/error message (if any), then forgets it.';
  if (/^BASE_URL$/.test(x)) return 'Prints the site\'s base path (/fitforge-hub), so links work from any folder.';
  if ((m = x.match(/^\$(\w+)$/))) return `Prints the value of ${W('$' + m[1])}.`;
  if ((m = x.match(/^\$(\w+)->render\(/))) return `Prints the HTML built by ${W(m[1] + '->render()')}.`;
  if ((m = x.match(/^(\w+)\(/))) return `Prints what ${W(m[1] + '()')} returns.`;
  return 'Prints into the page: ' + W(x);
}
function htmlWords(t, f) {
  let m; const attr = a => { const r = t.match(new RegExp('\\b' + a + '="([^"]*)"')); return r ? r[1].replace(/<\?=\s*BASE_URL\s*\?>\/?/, '').replace(/<\?=\s*(.+?)\s*\?>/g, '[$1]') : null; };
  const tag = (t.match(/^<\/?([a-zA-Z][\w-]*)/) || [])[1]; if (!tag) return '';
  if (t.startsWith('</')) return `Closes the ${W('<' + tag + '>')} element.`;
  if (t.startsWith('<!--')) return 'HTML comment (not shown on the page): ' + W(t.replace(/<!--|-->/g, '').trim());
  if (tag === 'form') return `A form. It sends its fields with ${W((attr('method') || 'get').toUpperCase())} to ${W(attr('action') || 'this same page')}.` + (/multipart/.test(t) ? ' enctype=multipart/form-data allows file uploads.' : '') + (/novalidate/.test(t) ? ' novalidate: the server does the checking.' : '') + (attr('data-confirm') ? ` main.js asks "${esc(attr('data-confirm'))}" first.` : '');
  if (tag === 'input') { const ty = attr('type') || 'text', nm = attr('name'); if (ty === 'hidden') return `Hidden field ${W(nm || '')} = ${W(attr('value') || '')}: sent with the form, invisible to the user.`; return `A ${W(ty)} box` + (nm ? ` named ${W(nm)} (arrives as $_POST['${esc(nm)}'])` : '') + (attr('id') ? `, id ${W(attr('id'))}` : '') + (/required/.test(t) ? ', required' : '') + (attr('maxlength') ? `, max ${attr('maxlength')} characters` : '') + '.'; }
  if (tag === 'label') return `Label text for the field ${W(attr('for') || '')} (clicking it focuses that box).`;
  if (tag === 'button') return `A button${attr('type') === 'submit' ? ' that submits its form' : ''}${attr('id') ? ' (id ' + W(attr('id')) + ', used by JavaScript)' : ''}.`;
  if (tag === 'a') return `A link to ${W(attr('href') || '')}.` + (attr('class') ? ` Styled with class ${W(attr('class'))}.` : '');
  if (tag === 'img') return `An image: ${W(attr('src') || '')}` + (attr('alt') ? `, described as "${esc(attr('alt'))}"` : '') + '.';
  if (tag === 'script') return `Loads the JavaScript file ${W(attr('src') || '')}.`;
  if (tag === 'link') return `Loads ${W(attr('href') || '')} (${esc(attr('rel') || '')}).`;
  if (tag === 'meta') return /viewport/.test(t) ? 'Makes the page fit phone screens.' : 'Page info for the browser (character set).';
  if (tag === 'select') return `A dropdown named ${W(attr('name') || '')}.`;
  if (tag === 'option') return 'One choice in the dropdown.';
  if (tag === 'textarea') return `A multi-line text box named ${W(attr('name') || '')}.`;
  if (/^h[1-6]$/.test(tag)) return `A heading: ${W(t.replace(/<[^>]+>/g, '').trim() || '…')}.`;
  if (tag === 'table') return 'Starts a table.'; if (tag === 'tr') return 'A table row.'; if (tag === 'td' || tag === 'th') return 'A table cell.';
  if (tag === 'div' || tag === 'section' || tag === 'aside' || tag === 'nav' || tag === 'header' || tag === 'footer' || tag === 'span' || tag === 'p') return `A ${W('<' + tag + '>')}${attr('class') ? ' with class ' + W(attr('class')) + ' (its look comes from the CSS)' : ''}${attr('id') ? ', id ' + W(attr('id')) + ((P.idx.ids[attr('id')] || []).length ? '' : '') : ''}.` + (G()[tag] ? ' ' + esc(G()[tag]) : '');
  return (G()[tag] ? esc(G()[tag]) : `An HTML ${W('<' + tag + '>')} element.`);
}
function autoJs(t) {
  let m;
  if (/^document\.addEventListener\('DOMContentLoaded'/.test(t)) return 'Waits until the page\'s HTML has loaded, then runs everything inside.';
  if ((m = t.match(/^(?:var|let|const)\s+(\w+)\s*=\s*document\.getElementById\(['"]([\w-]+)['"]\)/))) return `Finds the element with id ${W(m[2])} on the page and keeps it in ${W(m[1])}.` + ((P.idx.ids[m[2]] || [])[0] ? ` It is defined in ${W(P.idx.ids[m[2]][0].f)}.` : '');
  if ((m = t.match(/^(?:var|let|const)\s+(\w+)\s*=\s*(.+?);?$/))) return `Creates the variable ${W(m[1])} = ${W(clip(m[2], 70))}.`;
  if ((m = t.match(/(\w+)\.addEventListener\(['"](\w+)['"]/))) return `When ${W(m[1])} gets a ${W(m[2])} event, run the function below.`;
  if ((m = t.match(/^function\s+(\w+)\s*\((.*)\)/))) return `Defines the function ${W(m[1] + '()')}${m[2] ? ' taking ' + W(m[2]) : ''}.`;
  if ((m = t.match(/^if\s*\((.*)\)/))) return `If ${esc(condWords(m[1]))}, run the block below.`;
  if ((m = t.match(/classList\.(add|remove|toggle)\(['"]([\w-]+)['"]/))) return `${m[1] === 'add' ? 'Adds' : m[1] === 'remove' ? 'Removes' : 'Switches on/off'} the CSS class ${W(m[2])} (changes how it looks).`;
  if (/preventDefault/.test(t)) return 'Stops the browser\'s normal action (e.g. stops the form from being sent).';
  if ((m = t.match(/setTimeout\(/))) return 'Runs something once after a delay.';
  if ((m = t.match(/setInterval\(/))) return 'Runs something again and again on a timer.';
  if ((m = t.match(/^return/))) return 'Leaves the function here.';
  if (/^\}\);?$|^\}$/.test(t)) return 'Closes the block / function above.';
  if ((m = t.match(/(\w+)\.(\w+)\s*=\s*(.+);/))) return `Sets ${W(m[1] + '.' + m[2])} to ${W(clip(m[3], 60))}.`;
  const g = Object.keys(G()).find(k => k.length > 4 && t.includes(k)); return g ? esc(G()[g]) : '';
}
function selWords(s) { return s.split(',').map(x => { x = x.trim(); if (/^\./.test(x)) return 'elements with class ' + W(x.slice(1)); if (/^#/.test(x)) return 'the element with id ' + W(x.slice(1)); return W(x); }).join(', '); }

// ================= the pack (your project's explanations) =================
const packFile = f => (P.pack && P.pack.files && P.pack.files[f]) || null;
const blocksOf = f => { const p = packFile(f); return p && p.blocks ? p.blocks.slice().sort((a, b) => a.from - b.from) : []; };
function blockAt(f, n) { const bs = blocksOf(f); let best = null; bs.forEach((b, i) => { if (n >= b.from && n <= b.to && (!best || b.to - b.from < best.b.to - best.b.from)) best = { b, i: bs.indexOf(b) }; }); return best; }
function explainLine(f, n) { const p = packFile(f), note = p && p.lines && p.lines[n]; return { note: note || '', auto: auto(f, n) }; }

// ================= words =================
function explainWord(w, k, f, n) {
  const I = P.idx, out = []; let m; const g = G(); const lines = P.files[f].split('\n');
  const jump = (file, line, label) => `<button class="cxj" data-cxgo="${esc(file)}" data-cxn="${line}">${esc(label || file + ' · L' + line)}</button>`;
  if (k === 's') {
    const s = w.replace(/^['"`]|['"`]$/g, '');
    if (/^\s*(SELECT|INSERT|UPDATE|DELETE|REPLACE|FROM|WHERE|JOIN|LEFT|ORDER|SET|VALUES)\b/i.test(s)) { out.push(`<b>SQL query text.</b> ${esc(sqlWords(s))}. PDO sends it to MySQL with ${W('prepare()')}; the values go separately in ${W('execute()')}, so typed input can never change the query.`); const kws = [...new Set((s.match(/\b[A-Z_]{2,}\b/g) || []).filter(x => g[x]))].slice(0, 8); kws.forEach(x => out.push(`<div class="cxg"><b>${esc(x)}</b> ${esc(g[x])}</div>`)); }
    else if (/^:\w+$/.test(s)) out.push(`<b>Placeholder ${esc(s)}.</b> A gap in the SQL. Its real value is passed separately (execute / bindValue), so it can never be read as SQL. This is what stops SQL injection.`);
    else if (/\.(php|js|css)(\?|$)/.test(s)) { const tgt = lineLinks(f, f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '', `require '${s}'`, 'php', I)[0] || (P.files[s] ? { to: s } : null); out.push(`<b>A file name.</b>${tgt ? ' ' + jump(tgt.to, 1, '→ open ' + tgt.to) : ''}`); }
    else if (g[s]) out.push(esc(g[s]));
    else out.push(`<b>Text (a string):</b> ${W(clip(s, 120))}. Fixed text written in the code.`);
    return out.join('');
  }
  if (k === 'v') {
    if (g[w]) return `<b>${esc(w)}</b> ${esc(g[w])}`;
    const name = w.slice(1), first = lines.findIndex(l => new RegExp('\\' + w + '\\s*=[^=>]').test(l)), uses = lines.filter(l => l.includes(w)).length;
    const param = lines.findIndex(l => /function\s+\w+\s*\(/.test(l) && l.includes(w));
    out.push(`<b>${esc(w)}</b> is a variable: a named box holding a value.`);
    if (param >= 0 && (first < 0 || param < first)) out.push(` It is a parameter of ${jump(f, param + 1, 'L' + (param + 1) + ' · ' + clip(lines[param].trim(), 50))} (its value comes from whoever calls the function).`);
    else if (first >= 0) out.push(` First set on ${jump(f, first + 1, 'L' + (first + 1))}: ${W(clip(lines[first].trim(), 90))}`);
    out.push(` <span class="mut">Used ${uses}× in this file.</span>`);
    const cls = varClass(name, f); if (cls && I.classes[cls]) out.push(`<div class="cxg">It holds a ${W(cls)} object → ${jump(I.classes[cls][0].f, I.classes[cls][0].n, 'open ' + cls)}</div>`);
    return out.join('');
  }
  if (k === 't' || k === 'a') { const tg = w.replace(/^<\/?/, '').toLowerCase(); return g[tg] ? `<b>${esc(w)}</b> ${esc(g[tg])}` : `<b>${esc(w)}</b> HTML ${k === 't' ? 'tag' : 'attribute'}.`; }
  // classes, functions, constants of YOUR project
  if (I.classes[w]) { const d = I.classes[w][0]; out.push(`<b>${esc(w)}</b> is your class in ${jump(d.f, d.n)}. ${esc(clip(d.c || '', 220))}`); const pf = packFile(d.f); if (pf && pf.summary) out.push(`<div class="cxg">${esc(pf.summary)}</div>`); return out.join(''); }
  if (I.funcs[w] && !g[w]) {
    const line = lines[n - 1] || '', mm = line.match(new RegExp('(\\$\\w+|\\w+)(?:->|::)' + w + '\\b')); const cls = mm ? (mm[1][0] === '$' ? varClass(mm[1].slice(1), f) : mm[1] === 'self' ? classAt(lines, n - 1) : mm[1]) : null;
    const defs = cls ? I.funcs[w].filter(d => d.cls === cls) : I.funcs[w]; const list = defs.length ? defs : I.funcs[w];
    out.push(`<b>${esc(w)}()</b> is a ${list[0].cls ? 'method' : 'function'} you wrote${list[0].cls ? ' in the ' + W(list[0].cls) + ' class' : ''}.`);
    list.slice(0, 3).forEach(d => out.push(`<div class="cxg">${jump(d.f, d.n)} ${d.c ? esc(clip(d.c, 200)) : ''}<br><code class="sig">${esc(clip(d.sig, 120))}</code></div>`));
    return out.join('');
  }
  if (I.consts[w]) { const d = I.consts[w][0]; return `<b>${esc(w)}</b> is a constant (fixed setting) = ${W(d.v)} · ${jump(d.f, d.n)}${d.c ? ' · ' + esc(d.c) : ''}`; }
  const key = [w, w.toLowerCase(), w.toUpperCase(), w.replace(/^PDO::/, '')].find(x => g[x]);
  if (key) return `<b>${esc(w)}</b> ${esc(g[key])}`;
  if (/^[A-Z][A-Z_]+$/.test(w)) return `<b>${esc(w)}</b> A constant (a fixed named value), probably built into PHP.`;
  if (k === 'f') return `<b>${esc(w)}()</b> A function call: runs the function named ${W(w)}.`;
  return `<b>${esc(w)}</b> A name used in the code (a key, property or label).`;
}

// ================= UI =================
function render() {
  const host = $('#iCode'); if (!host) return;
  const mod = MODID(); if (!mod) { host.innerHTML = '<p class="mut">Pick a module first.</p>'; return; }
  const ps = projects(mod); let cur = local.get('lw-cx-cur-' + mod); if (!ps.some(p => p.id === cur)) cur = ps[0] && ps[0].id;
  if (!cur) { host.innerHTML = importBox(true); bindImport(); return; }
  if (!P || P.id !== cur) { host.innerHTML = '<p class="mut">Loading code…</p>'; open(cur).then(ok => { if (ok) render(); else { host.innerHTML = importBox(true); bindImport(); } }); return; }
  const rec = X().codes[cur];
  host.innerHTML = `<div class="cx ${wrapOn() ? 'wrap' : ''} ${hideC() ? 'hidec' : ''}">
    <div class="cxbar">
      <button class="btn sm" id="cxTreeBtn" aria-label="Files">📂 <span>${esc(FILE ? clip(FILE, 34) : 'Files')}</span></button>
      <input class="inp cxfind" id="cxFind" type="search" placeholder="Search all files…" aria-label="Search the code">
      <button class="btn sm cxsbtn" id="cxSBtn" aria-label="Search">🔍</button>
      <button class="btn sm" id="cxMore" aria-label="Project options">⋯</button>
    </div>
    <div class="chips cxmodes">${[['code', '💻 Code'], ['map', '🗺 Site map'], ['def', '🎯 Defense']].map(([k, l]) => `<button class="chip${MODE === k ? ' on' : ''}" data-cxm="${k}">${l}</button>`).join('')}</div>
    <div class="cxmenu" id="cxMenu" hidden><b>${esc(P.name)}</b><small>${rec.files} files · ${rec.lines} lines · ${P.pack ? '📘 explanation pack loaded' : 'no explanation pack yet'}</small>
      <label class="btn sm go">📘 ${P.pack ? 'Replace' : 'Add'} explanation pack (.json)<input type="file" accept=".json,application/json" id="cxPack" hidden></label>
      <label class="btn sm">＋ Import another project (.zip)<input type="file" accept=".zip" id="cxZip2" hidden></label>
      ${ps.length > 1 ? `<select class="sel" id="cxProj">${ps.map(p => `<option value="${p.id}"${p.id === cur ? ' selected' : ''}>${esc(p.name)}</option>`).join('')}</select>` : ''}
      <div class="cxcloud ${rec.cloud ? 'ok' : ''}">${rec.cloud ? '☁ Synced: your other devices can open it' : '⚠ Only on this device (not uploaded yet)'}</div>
      <button class="btn sm" id="cxUp">☁ Upload now</button><small class="mut" id="cxUpErr"></small>
      <button class="btn sm red" id="cxDel">Remove this project</button></div>
    <div class="cxfound" id="cxFound" hidden></div>
    <div class="cxmain" id="cxMain"></div>
  </div>
  <div class="cxsheet" id="cxSheet" hidden></div><div class="cxtree" id="cxTree" hidden></div>`;
  bindBar(); paintMode();
}
function importBox(first) {
  return `<div class="box cximp"><h3>💻 ${first ? 'LOAD YOUR PROJECT' : 'IMPORT'}</h3><p class="mut">Drop your project <b>.zip</b> (e.g. Fitforge-Hub.zip). Only the code is kept: PHP, JS, CSS, SQL, HTML. Images and documents are skipped.</p>
    <div id="cxDrop" class="cxdrop"><label class="btn go">📦 Pick project .zip<input type="file" accept=".zip,application/zip" id="cxZip" hidden></label><small class="mut">or drop it here</small></div>
    <p class="mut" id="cxStat"></p><p class="mut">Then add the explanation pack (.json) from the ⋯ menu for line-by-line notes, the site map and lecturer questions. Without it, the built-in explainer and the word glossary still work.</p></div>`;
}
function bindImport() {
  const z = $('#cxZip'); if (z) z.onchange = () => z.files[0] && importZip(z.files[0]);
  const d = $('#cxDrop'); if (d) { d.ondragover = e => { e.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = e => { e.preventDefault(); d.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) importZip(f); }; }
}
function bindBar() {
  $('#cxTreeBtn').onclick = () => tree(true);
  $('#cxMore').onclick = () => { $('#cxMenu').hidden = !$('#cxMenu').hidden; };
  $('#cxPack').onchange = e => e.target.files[0] && importPack(e.target.files[0]);
  $('#cxZip2').onchange = e => e.target.files[0] && importZip(e.target.files[0]);
  const ps = $('#cxProj'); if (ps) ps.onchange = () => { local.set('lw-cx-cur-' + MODID(), ps.value); P = null; render(); };
  $('#cxUp').onclick = async () => { const b = $('#cxUp'); b.textContent = 'Uploading…'; const ok = await R().store.put('code~' + P.id, { v: 1, name: P.name, files: P.files, pack: P.pack }).catch(() => false); const rec = X().codes[P.id]; rec.cloud = ok ? 1 : 0; rec.t = Date.now(); LW.save(true); if (ok) { sfx('granted'); LW.toast('☁ Uploaded: open the Code tab on your phone'); render(); $('#cxMenu').hidden = false; } else { b.textContent = '☁ Upload now'; $('#cxUpErr').textContent = 'Failed: ' + (R().store.lastError || 'unknown error'); sfx('denied'); } };
  $('#cxDel').onclick = e => { const b = e.target; if (b.dataset.arm !== '1') { b.dataset.arm = '1'; b.textContent = 'Sure? Remove it'; return; } X().codes[P.id] = { del: 1, t: Date.now() }; R().store.del('code~' + P.id); LW.save(); P = null; render(); };
  $('#cxSBtn').onclick = () => { $('.cx').classList.toggle('sopen'); if ($('.cx').classList.contains('sopen')) $('#cxFind').focus(); };
  const fd = $('#cxFind'); let ft; fd.oninput = () => { clearTimeout(ft); ft = setTimeout(() => search(fd.value), 200); };
}
function paintMode() { const m = $('#cxMain'); if (!m) return; if (MODE === 'map') return siteMap(m); if (MODE === 'def') return defense(m); codeView(m); }
document.addEventListener('click', e => { const b = e.target.closest('[data-cxm]'); if (!b) return; MODE = b.dataset.cxm; local.set('lw-cx-mode', MODE); sfx('tick'); $$('[data-cxm]').forEach(c => c.classList.toggle('on', c === b)); closeSheet(); paintMode(); });

// ----- file tree -----
const ROLEI = { page: '📄', admin: '🛡', class: '🧩', include: '🧷', config: '⚙', js: '⚡', css: '🎨', sql: '🗄', doc: '📝', other: '·' };
function roleOf(f) { const p = packFile(f); if (p && p.role) return p.role; const l = langOf(f); if (l === 'css') return 'css'; if (l === 'js') return 'js'; if (l === 'sql') return 'sql'; if (/^classes\//.test(f)) return 'class'; if (/^includes\//.test(f)) return 'include'; if (/^config\//.test(f)) return 'config'; if (/^admin\//.test(f)) return 'admin'; if (l === 'php') return 'page'; if (l === 'md') return 'doc'; return 'other'; }
function fileProg(f) { const bs = blocksOf(f), pr = ((X().codes[P.id].prog || {})[f] || {}); if (bs.length) return Object.keys(pr.b || {}).filter(i => +i < bs.length).length / bs.length; const code = P.files[f].split('\n').filter(l => l.trim()).length; return Math.min(1, Object.keys(pr.l || {}).length / Math.max(1, code)); }
function tree(show) {
  const t = $('#cxTree'); if (!t) return; if (!show) { t.hidden = true; return; }
  const groups = {}; Object.keys(P.files).forEach(f => { const d = f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '(root)'; (groups[d] ||= []).push(f); });
  const order = Object.keys(groups).sort((a, b) => (a === '(root)' ? -1 : b === '(root)' ? 1 : (/fewd|old|skeleton/i.test(a) - /fewd|old|skeleton/i.test(b)) || a.localeCompare(b)));
  t.innerHTML = `<div class="cxtreein"><div class="cxth"><b>${esc(P.name)}</b><button class="btn sm" id="cxTreeX" aria-label="Close">✕</button></div>${order.map(d => `<details ${/fewd|old_html|skeleton|\.vscode/i.test(d) ? '' : 'open'}><summary>${esc(d)}/ <small>${groups[d].length}</small></summary>${groups[d].map(f => { const pc = Math.round(fileProg(f) * 100); return `<button class="cxf${f === FILE ? ' on' : ''}" data-cxopen="${esc(f)}"><span>${ROLEI[roleOf(f)] || '·'}</span><b>${esc(f.split('/').pop())}</b><small>${P.files[f].split('\n').length}</small><i style="--p:${pc}%"></i></button>`; }).join('')}</details>`).join('')}</div>`;
  t.hidden = false; $('#cxTreeX').onclick = () => tree(false); t.onclick = e => { if (e.target === t) tree(false); };
}
document.addEventListener('click', e => { const b = e.target.closest('[data-cxopen]'); if (b) { tree(false); openFile(b.dataset.cxopen); } const g = e.target.closest('[data-cxgo]'); if (g) { e.preventDefault(); goto(g.dataset.cxgo, +g.dataset.cxn || 1, g.dataset.cxto ? +g.dataset.cxto : 0); } });

// ----- code view -----
function openFile(f, n, to) { FILE = f; SEL = null; local.set('lw-cx-file-' + P.id, f); if (MODE !== 'code') { MODE = 'code'; local.set('lw-cx-mode', MODE); $$('[data-cxm]').forEach(c => c.classList.toggle('on', c.dataset.cxm === 'code')); } const tb = $('#cxTreeBtn span'); if (tb) tb.textContent = clip(f, 34); closeSheet(); codeView($('#cxMain'), n, to); }
function goto(f, n, to) { if (!P.files[f]) return LW.toast('That file is not in this project', true); openFile(f, n, to); if (n) setTimeout(() => selectLine(n), 60); }
function codeView(host, jumpN, to) {
  if (!FILE) { const last = local.get('lw-cx-file-' + P.id); FILE = P.files[last] ? last : (Object.keys(P.files).find(f => /^index\.php$/i.test(f)) || Object.keys(P.files)[0]); const tb = $('#cxTreeBtn span'); if (tb) tb.textContent = clip(FILE, 34); }
  const f = FILE, text = P.files[f], lines = text.split('\n'), lang = langOf(f), pf = packFile(f), bs = blocksOf(f), pr = ((X().codes[P.id].prog || {})[f] || {});
  const lk = P.links[f] || { out: {}, in: {} };
  const chip = (to, info, dir) => `<button class="cxlk cx${dir}" data-cxgo="${esc(to)}" data-cxn="1" title="${esc(info.why)}">${dir === 'out' ? '→' : '←'} ${esc(to)} <small>${esc(info.why)}</small></button>`;
  const outs = Object.entries(lk.out), ins = Object.entries(lk.in);
  let html = `<div class="cxhead"><div class="cxt"><span class="cxrole">${ROLEI[roleOf(f)] || ''} ${esc(roleOf(f).toUpperCase())}</span><b>${esc(f)}</b><small>${lines.length} lines · ${Math.round(fileProg(f) * 100)}% understood</small></div>
    ${pf && pf.summary ? `<p class="cxsum">${esc(pf.summary)}</p>` : ''}
    ${outs.length || ins.length ? `<details class="cxlinks" ${innerWidth > 900 ? 'open' : ''}><summary>🔗 Linked files · ${outs.length} used here · ${ins.length} use this</summary>${outs.length ? `<div><small class="mut">THIS FILE USES</small>${outs.map(([t, i]) => chip(t, i, 'out')).join('')}</div>` : ''}${ins.length ? `<div><small class="mut">USED BY</small>${ins.map(([t, i]) => chip(t, i, 'in')).join('')}</div>` : ''}</details>` : ''}
    <div class="cxtools"><button class="chip${wrapOn() ? ' on' : ''}" id="cxWrap">↩ Wrap</button><button class="chip${hideC() ? ' on' : ''}" id="cxHideC">🙈 Hide comments</button>${bs.length ? '<button class="chip" id="cxListen">🎧 Listen</button>' : ''}<small class="mut">Tap a line · tap a word</small></div></div><div class="cxcode lang-${lang}" id="cxCode">`;
  const st = { php: lang !== 'php', bc: null, tag: false };
  lines.forEach((ln, i) => {
    const n = i + 1;
    bs.forEach((b, bi) => { if (b.from === n) html += `<div class="cxblk${(pr.b || {})[bi] ? ' ok' : ''}" data-cxb="${bi}"><b>▸ ${esc(b.title)}</b><small>L${b.from}–${b.to}</small>${(pr.b || {})[bi] ? '<i>✓</i>' : ''}</div>`; });
    const toks = tokenize(ln, lang, st); const onlyC = toks.every(t => t.k === 'c' || t.k === 'sp') && toks.some(t => t.k === 'c');
    const note = pf && pf.lines && pf.lines[n];
    html += `<div class="cl${onlyC ? ' oc' : ''}${note ? ' nt' : ''}${(pr.l || {})[n] ? ' ok' : ''}" data-n="${n}"><i class="ln">${n}</i><code>${lineHTML(toks, false) || ' '}</code></div>`;
  });
  html += '</div>';
  host.innerHTML = html;
  $('#cxWrap').onclick = () => { local.set('lw-cx-wrap', wrapOn() ? '0' : '1'); $('.cx').classList.toggle('wrap', wrapOn()); $('#cxWrap').classList.toggle('on', wrapOn()); };
  $('#cxHideC').onclick = () => { local.set('lw-cx-hidec', hideC() ? '0' : '1'); $('.cx').classList.toggle('hidec', hideC()); $('#cxHideC').classList.toggle('on', hideC()); };
  const ls = $('#cxListen'); if (ls) ls.onclick = () => listen(f);
  if (jumpN) setTimeout(() => { selectLine(jumpN, to); }, 30); else (document.getElementById('v-intel') || {}).scrollTop = 0;
}
// tap: a word → word + line; elsewhere on a line → line
document.addEventListener('click', e => {
  const code = e.target.closest('#cxCode'); if (!code) return;
  const blk = e.target.closest('[data-cxb]'); if (blk) { const b = blocksOf(FILE)[+blk.dataset.cxb]; if (b) selectLine(b.from, b.to, null, +blk.dataset.cxb); return; }
  const row = e.target.closest('.cl'); if (!row) return; const w = e.target.closest('[data-w]');
  selectLine(+row.dataset.n, 0, w ? { w: w.dataset.w, k: w.dataset.k } : null);
});
function selectLine(n, to, word, blockIdx) {
  if (!FILE) return; const lines = P.files[FILE].split('\n'); n = Math.max(1, Math.min(lines.length, n));
  SEL = { n, to: to || n }; sfx('tick');
  $$('#cxCode .cl.cxsel').forEach(r => r.classList.remove('cxsel'));
  for (let i = n; i <= SEL.to; i++) { const r = $(`#cxCode .cl[data-n="${i}"]`); if (r) r.classList.add('cxsel'); }
  const row = $(`#cxCode .cl[data-n="${n}"]`);
  sheet(n, word, blockIdx);
  if (row) setTimeout(() => { const host = document.getElementById('v-intel'), r = row.getBoundingClientRect(), sh = $('#cxSheet'), mobile = innerWidth < 760; const bottomLimit = mobile && sh && !sh.hidden ? sh.getBoundingClientRect().top - 12 : innerHeight - 30; if (r.top < 120 || r.bottom > bottomLimit) host.scrollTop += r.top - (mobile ? 110 : innerHeight * 0.3); }, 40);
}
function sheet(n, word, blockIdx) {
  const sh = $('#cxSheet'), f = FILE, lines = P.files[f].split('\n'), raw = lines[n - 1] || '', ex = explainLine(f, n), bl = blockIdx != null ? { b: blocksOf(f)[blockIdx], i: blockIdx } : blockAt(f, n);
  const pr = ((X().codes[P.id].prog ||= {})[f] ||= {}), ok = (pr.l || {})[n];
  const st = { php: langOf(f) !== 'php', bc: null, tag: false }; let toks = [];
  for (let i = 0; i < n; i++) { const tk = tokenize(lines[i], langOf(f), st); if (i === n - 1) toks = tk; }   // replay state up to this line
  const words = [...new Map(toks.filter(t => TAPPABLE.has(t.k) && t.t.trim() && !/^[(),;{}\[\]]$/.test(t.t)).map(t => [t.t, t])).values()].slice(0, 14);
  const lk = lineLinks(f, f.includes('/') ? f.slice(0, f.lastIndexOf('/')) : '', raw, langOf(f), P.idx);
  const isBlock = blockIdx != null && bl && bl.b;
  sh.innerHTML = `<div class="cxsh">
    <div class="cxshh"><b>${isBlock ? '▸ ' + esc(bl.b.title) : 'Line ' + n}</b><small>${esc(f)}${isBlock ? ` · L${bl.b.from}–${bl.b.to}` : ''}</small><span class="sp"></span><button class="btn sm" data-cxnav="-1" aria-label="Previous line">▲</button><button class="btn sm" data-cxnav="1" aria-label="Next line">▼</button><button class="btn sm" id="cxShX" aria-label="Close">✕</button></div>
    <div class="cxshb">
      ${word ? `<div class="cxword">${explainWord(word.w, word.k, f, n)}</div>` : ''}
      ${isBlock ? `<p class="cxsay">${esc(bl.b.say || '')}</p><button class="btn sm${(pr.b || {})[bl.i] ? '' : ' go'}" id="cxBOk">${(pr.b || {})[bl.i] ? '✓ Understood' : '✓ I get this block'}</button>` : `
      <pre class="cxline">${esc(raw.trim() || ' ')}</pre>
      ${ex.note ? `<div class="cxnote"><small>📘 YOUR NOTES</small>${esc(ex.note)}</div>` : ''}
      ${ex.auto && (!ex.note || !/^Comment|^Empty/.test(ex.auto)) ? `<div class="cxauto"><small>${ex.note ? 'IN SHORT' : 'WHAT THIS LINE DOES'}</small>${ex.auto}</div>` : ''}
      ${!ex.note && !ex.auto ? '<div class="cxauto mut">Tap a word above for its meaning.</div>' : ''}
      ${bl && bl.b ? `<div class="cxpart"><small>PART OF</small><button class="cxj" data-cxblk="${bl.i}">▸ ${esc(bl.b.title)} · L${bl.b.from}–${bl.b.to}</button><p>${esc(bl.b.say || '')}</p></div>` : ''}`}
      ${lk.length ? `<div class="cxlinkrow"><small>🔗 LINKED</small>${lk.map(l => `<button class="cxlk cxout" data-cxgo="${esc(l.to)}" data-cxn="${l.why.startsWith('table ') && P.idx.tables[l.why.slice(6)] ? P.idx.tables[l.why.slice(6)].n : 1}">→ ${esc(l.to)} <small>${esc(l.why)}</small></button>`).join('')}</div>` : ''}
      ${!isBlock && words.length ? `<div class="cxwords"><small>WORDS IN THIS LINE · tap one</small>${words.map(t => `<button class="cxwd t-${t.k}" data-cxw="${esc(t.t)}" data-k="${t.k}">${esc(clip(t.t, 30))}</button>`).join('')}</div>` : ''}
      ${!isBlock ? `<button class="btn sm${ok ? '' : ' go'}" id="cxLOk">${ok ? '✓ Understood' : '✓ I understand this line'}</button>` : ''}
    </div></div>`;
  sh.hidden = false; document.body.classList.add('cx-sheet-open');
  $('#cxShX').onclick = closeSheet;
  sh.querySelectorAll('[data-cxnav]').forEach(b => b.onclick = () => { let k = n + +b.dataset.cxnav; while (k > 1 && k < lines.length && !lines[k - 1].trim()) k += +b.dataset.cxnav; selectLine(k); });
  sh.querySelectorAll('[data-cxw]').forEach(b => b.onclick = () => sheet(n, { w: b.dataset.cxw, k: b.dataset.k }));
  const pb = sh.querySelector('[data-cxblk]'); if (pb) pb.onclick = () => { const b = blocksOf(f)[+pb.dataset.cxblk]; selectLine(b.from, b.to, null, +pb.dataset.cxblk); };
  const lo = $('#cxLOk'); if (lo) lo.onclick = () => { const rec = X().codes[P.id]; const p = ((rec.prog ||= {})[f] ||= {}); (p.l ||= {}); if (p.l[n]) delete p.l[n]; else { p.l[n] = 1; O.addT && O.addT('uni', 1, 'Code: line understood'); } rec.t = Date.now(); LW.save(); const r = $(`#cxCode .cl[data-n="${n}"]`); if (r) r.classList.toggle('ok', !!p.l[n]); sheet(n); };
  const bo = $('#cxBOk'); if (bo) bo.onclick = () => { const rec = X().codes[P.id]; const p = ((rec.prog ||= {})[f] ||= {}); (p.b ||= {}); if (p.b[bl.i]) delete p.b[bl.i]; else { p.b[bl.i] = 1; O.addT && O.addT('uni', 2, 'Code: block understood'); sfx('granted'); if (fileProg(f) >= 1) { O.addT && O.addT('uni', 10, 'Code: file mastered · ' + f); LW.toast('🏁 ' + f + ' fully understood'); } } rec.t = Date.now(); LW.save(); const el = $(`[data-cxb="${bl.i}"]`); if (el) { el.classList.toggle('ok', !!p.b[bl.i]); } sheet(n, null, bl.i); };
}
function closeSheet() { const s = $('#cxSheet'); if (s) s.hidden = true; document.body.classList.remove('cx-sheet-open'); $$('#cxCode .cl.cxsel').forEach(r => r.classList.remove('cxsel')); SEL = null; }
document.addEventListener('keydown', e => { if (!$('#iCode') || $('#iCode').hidden || !SEL || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'Escape') closeSheet(); if (e.key === 'ArrowDown' || e.key === 'j') { e.preventDefault(); selectLine(SEL.n + 1); } if (e.key === 'ArrowUp' || e.key === 'k') { e.preventDefault(); selectLine(SEL.n - 1); } });

// ----- search -----
function search(q) {
  const box = $('#cxFound'); q = q.trim(); if (q.length < 2) { box.hidden = true; return; }
  const hits = []; const ql = q.toLowerCase();
  Object.entries(P.files).forEach(([f, t]) => t.split('\n').forEach((l, i) => { if (hits.length < 80 && l.toLowerCase().includes(ql)) hits.push({ f, n: i + 1, l: l.trim() }); }));
  box.innerHTML = `<div class="cxfh"><b>${hits.length >= 80 ? '80+' : hits.length} result${hits.length === 1 ? '' : 's'} for "${esc(q)}"</b><button class="btn sm" id="cxFoundX">✕</button></div>` + hits.map(h => `<button class="cxhit" data-cxgo="${esc(h.f)}" data-cxn="${h.n}"><small>${esc(h.f)} · L${h.n}</small><code>${esc(clip(h.l, 110))}</code></button>`).join('');
  box.hidden = false; $('#cxFoundX').onclick = () => { box.hidden = true; $('#cxFind').value = ''; };
}
document.addEventListener('click', e => { if (e.target.closest('.cxhit')) { const b = $('#cxFound'); if (b) b.hidden = true; } });

// ----- site map: what code does what -----
function siteMap(host) {
  const feats = (P.pack && P.pack.features) || [];
  const pages = Object.keys(P.files).filter(f => ['page', 'admin'].includes(roleOf(f)) && !/fewd|old_html|skeleton/i.test(f));
  host.innerHTML = `${P.pack && P.pack.overview ? `<div class="box cxover"><h3>THE PROJECT IN ONE MINUTE</h3><p>${esc(P.pack.overview)}</p></div>` : ''}
  ${feats.length ? `<h3 class="cxh3">FEATURES & FLOWS · tap a step to see the code</h3><div class="cxfeats">${feats.map((ft, i) => `<details class="cxfeat"${i === 0 ? ' open' : ''}><summary><b>${esc(ft.name)}</b><small>${esc(ft.where || '')}</small></summary>${ft.why ? `<p class="mut">${esc(ft.why)}</p>` : ''}<ol>${(ft.steps || []).map(s => `<li><button class="cxstep" data-cxgo="${esc(s.file)}" data-cxn="${s.from || 1}" data-cxto="${s.to || 0}"><code>${esc(s.file)}${s.from ? ` · L${s.from}${s.to && s.to !== s.from ? '–' + s.to : ''}` : ''}</code><span>${esc(s.say)}</span></button></li>`).join('')}</ol></details>`).join('')}</div>` : '<div class="box"><p class="mut">Add the explanation pack (⋯ menu) to get the feature flows: "Login button → login.php → Auth::login → users table".</p></div>'}
  <h3 class="cxh3">EVERY PAGE · what it uses</h3><div class="cxpages">${pages.map(p => { const lk = P.links[p] || { out: {} }; const outs = Object.entries(lk.out); const pf = packFile(p); return `<div class="cxpage"><button class="cxpn" data-cxgo="${esc(p)}" data-cxn="1">${ROLEI[roleOf(p)]} <b>${esc(p)}</b></button>${pf && pf.summary ? `<p>${esc(clip(pf.summary, 160))}</p>` : ''}<div>${outs.map(([t, i]) => `<button class="cxlk cxout" data-cxgo="${esc(t)}" data-cxn="${i.why.startsWith('table ') && P.idx.tables[i.why.slice(6)] ? P.idx.tables[i.why.slice(6)].n : 1}">${esc(t.split('/').pop())} <small>${esc(i.why)}</small></button>`).join('')}</div></div>`; }).join('')}</div>
  <h3 class="cxh3">DATABASE TABLES</h3><div class="cxtables">${Object.entries(P.idx.tables).map(([t, d]) => { const users = Object.entries(P.files).filter(([f, x]) => langOf(f) === 'php' && new RegExp('(FROM|INTO|UPDATE|JOIN)\\s+`?' + t + '\\b').test(x)).map(([f]) => f); return `<div class="cxtable"><button class="cxpn" data-cxgo="${esc(d.f)}" data-cxn="${d.n}">🗄 <b>${esc(t)}</b></button><div>${users.map(f => `<button class="cxlk cxin" data-cxgo="${esc(f)}" data-cxn="1">${esc(f.split('/').pop())}</button>`).join('')}</div></div>`; }).join('')}</div>`;
}

// ----- defense mode -----
let DQ = null;
function defense(host) {
  const qs = (P.pack && P.pack.questions) || [], rec = X().codes[P.id], qp = (rec.prog ||= {}).__q ||= {};
  const done = Object.values(qp).filter(v => v === 1).length;
  host.innerHTML = `<div class="cxdef"><div class="chips">${qs.length ? `<button class="chip${!DQ || DQ.t === 'q' ? ' on' : ''}" data-cxd="q">🎤 Lecturer questions · ${done}/${qs.length}</button>` : ''}<button class="chip${DQ && DQ.t === 'l' ? ' on' : ''}" data-cxd="l">🎲 Random line</button></div><div id="cxDq"></div></div>`;
  host.querySelectorAll('[data-cxd]').forEach(b => b.onclick = () => { DQ = { t: b.dataset.cxd }; defense(host); });
  if (!DQ) DQ = { t: qs.length ? 'q' : 'l' };
  if (DQ.t === 'q' && qs.length) askQ(qs, qp); else askLine();
}
function askQ(qs, qp) {
  const box = $('#cxDq'); if (DQ.i == null) { const order = qs.map((q, i) => i).sort((a, b) => (qp[a] === 1) - (qp[b] === 1) || Math.random() - 0.5); DQ.i = order[0]; }
  const q = qs[DQ.i];
  box.innerHTML = `<div class="cxq"><small>QUESTION ${DQ.i + 1}/${qs.length}${qp[DQ.i] === 1 ? ' · ✓ nailed before' : qp[DQ.i] === 0 ? ' · ✗ review' : ''}</small><h3>${esc(q.q)}</h3>
    <p class="mut">🗣 Answer out loud first, like the lecturer is in front of you. Then reveal.</p>
    <div id="cxA" hidden><div class="cxans">${esc(q.a).replace(/\n/g, '<br>')}</div>${(q.refs || (q.file ? [{ file: q.file, from: q.from, to: q.to }] : [])).map(r => `<button class="cxstep" data-cxgo="${esc(r.file)}" data-cxn="${r.from || 1}" data-cxto="${r.to || 0}"><code>${esc(r.file)}${r.from ? ' · L' + r.from + (r.to ? '–' + r.to : '') : ''}</code><span>see the code</span></button>`).join('')}
      <div class="hqbtns" style="margin-top:12px"><button class="btn go" data-cxqa="1">✓ Nailed it</button><button class="btn" data-cxqa="0">✗ Need review</button></div></div>
    <button class="btn go" id="cxReveal" style="margin-top:10px">Reveal answer</button></div>`;
  $('#cxReveal').onclick = () => { $('#cxA').hidden = false; $('#cxReveal').remove(); sfx('uplink'); };
  box.querySelectorAll('[data-cxqa]').forEach(b => b.onclick = () => { const rec = X().codes[P.id], first = qp[DQ.i] !== 1 && b.dataset.cxqa === '1'; qp[DQ.i] = +b.dataset.cxqa; rec.t = Date.now(); if (first) O.addT && O.addT('uni', 3, 'Defense question nailed'); LW.save(); sfx(b.dataset.cxqa === '1' ? 'granted' : 'tick'); const order = qs.map((q, i) => i).filter(i => i !== DQ.i).sort((a, c) => (qp[a] === 1) - (qp[c] === 1) || Math.random() - 0.5); DQ.i = order[0] ?? DQ.i; defense($('#cxMain')); });
}
function askLine() {
  const box = $('#cxDq'); const cands = [];
  Object.entries(P.files).forEach(([f, t]) => { if (!/^(php|js|sql)$/.test(langOf(f)) || /fewd|old_html|skeleton|\.vscode/i.test(f)) return; t.split('\n').forEach((l, i) => { const s = l.trim(); if (s.length > 12 && !/^(\/\/|#|\*|\/\*|--|<\?php$|\?>$|\}|\]|\))/.test(s) && !/^<\/?(div|p|span|label|h\d|td|tr|li)\b/.test(s)) cands.push({ f, n: i + 1 }); }); });
  const pick = cands[Math.random() * cands.length | 0]; if (!pick) { box.innerHTML = '<p class="mut">No code lines found.</p>'; return; }
  const lines = P.files[pick.f].split('\n'), from = Math.max(1, pick.n - 2), to = Math.min(lines.length, pick.n + 2), ex = explainLine(pick.f, pick.n), bl = blockAt(pick.f, pick.n);
  const st = { php: langOf(pick.f) !== 'php', bc: null, tag: false }; let ctx = '';
  for (let i = 0; i < to; i++) { const tk = tokenize(lines[i], langOf(pick.f), st); if (i + 1 >= from) ctx += `<div class="cl${i + 1 === pick.n ? ' cxsel' : ' dim'}"><i class="ln">${i + 1}</i><code>${lineHTML(tk, true)}</code></div>`; }
  box.innerHTML = `<div class="cxq"><small>${esc(pick.f)} · LINE ${pick.n}</small><h3>What does the highlighted line do, and why is it there?</h3><div class="cxcode wrap mini">${ctx}</div>
    <div id="cxA" hidden>${ex.note ? `<div class="cxnote"><small>📘 YOUR NOTES</small>${esc(ex.note)}</div>` : ''}${ex.auto ? `<div class="cxauto">${ex.auto}</div>` : ''}${bl ? `<div class="cxpart"><small>PART OF</small><b>▸ ${esc(bl.b.title)}</b><p>${esc(bl.b.say || '')}</p></div>` : ''}<button class="cxstep" data-cxgo="${esc(pick.f)}" data-cxn="${pick.n}"><code>open in the file</code><span>see the whole block</span></button></div>
    <div class="row2" style="margin-top:10px"><button class="btn go" id="cxReveal">Reveal</button><button class="btn" id="cxNextL">🎲 Another line</button></div></div>`;
  $('#cxReveal').onclick = () => { $('#cxA').hidden = false; $('#cxReveal').remove(); sfx('uplink'); };
  $('#cxNextL').onclick = () => { sfx('tick'); askLine(); };
}

// ----- listen to a file's walkthrough (Radio) -----
async function listen(f) {
  const pf = packFile(f); if (!pf) return;
  const id = 'cx~' + P.id + '~' + f, md = `# ${f}\n\n${pf.summary || ''}\n\n` + blocksOf(f).map(b => `## Lines ${b.from} to ${b.to}: ${b.title}\n\n${b.say || ''}`).join('\n\n');
  const t = R().parseMd(md, f + ' · walkthrough'); SRC[id] = { v: 1, title: t.title, blocks: t.blocks };
  const n = R().itemize(t.blocks).length;
  X().rdocs[id] = Object.assign({}, X().rdocs[id] && !X().rdocs[id].del ? X().rdocs[id] : { pos: 0 }, { title: t.title, kind: 'code', tr: 'uni', n, words: md.split(/\s+/).length, cloud: 2, t: Date.now() });
  if (await R().load(id)) { sfx('uplink'); R().play(); LW.toast('🎧 Reading the walkthrough of ' + f); }
}
const SRC = {}; R() && R().source && R().source('cx~', id => SRC[id] || null);

// ----- hook into the Intel tabs -----
LW.code = { render, importZip, importPack, get project() { return P; }, debug: { auto: (f, n) => auto(f, n), explainWord, tokenize, index: () => P && P.idx, links: () => P && P.links } };
LW.on('module', () => { P = null; FILE = null; });
addEventListener('lw-synced', () => { if ($('#iCode') && !$('#iCode').hidden && !P) render(); });
}

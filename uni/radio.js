// LONEWOLF OS · RADIO (v3.2): reads anything out loud. .docx, .pdf, .txt, .md, pasted text, Intel notes, Library books.
// Parses the real structure: skips cover page, table of contents, page numbers, running headers/footers; code optional.
// Synced: the document list, where you stopped, speed + options. The text itself syncs through table lonewolf_radio.
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, esc = s => LW.esc(s), X = () => O.X(), sfx = n => O.sfx(n);
const synth = window.speechSynthesis;
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const loadScript = src => new Promise((res, rej) => { if (document.querySelector(`script[src="${src}"]`)) return res(); const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.append(s); });
const clip = (s, n) => s.length > n ? s.slice(0, n - 1) + '…' : s;
const docs = () => O.live(X().rdocs || {}).filter(([id]) => !id.startsWith('in~') && !id.startsWith('cx~')).map(([id, d]) => Object.assign({ id }, d)).sort((a, b) => (b.t || 0) - (a.t || 0));
const pref = () => (X().rpref ||= { rate: 1, code: 0, front: 0, t: 0 });

// ================= local text store (IndexedDB) =================
const IDB = (() => {
  let p;
  const db = () => p || (p = new Promise((res, rej) => { const r = indexedDB.open('lonewolf-radio', 1); r.onupgradeneeded = () => r.result.createObjectStore('txt'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }));
  const op = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('txt', mode), q = fn(t.objectStore('txt')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); };
  return { get: k => op('readonly', s => s.get(k)), put: (k, v) => op('readwrite', s => s.put(v, k)), del: k => op('readwrite', s => s.delete(k)) };
})();

// ================= cloud text store (Supabase table lonewolf_radio) =================
const SQL = `create table if not exists public.lonewolf_radio (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  body text not null,
  updated_at timestamptz default now(),
  primary key (user_id, id)
);
alter table public.lonewolf_radio enable row level security;
create policy "radio own" on public.lonewolf_radio for all using (auth.uid() = user_id) with check (auth.uid() = user_id);`;
let cloudState = local.get('lw-radio-cloud') || '';   // '' unknown · 'ok' · 'missing'
async function gz(str) { const s = new Blob([str]).stream().pipeThrough(new CompressionStream('gzip')); const b = new Uint8Array(await new Response(s).arrayBuffer()); let o = ''; for (let i = 0; i < b.length; i += 0x8000) o += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(o); }
async function gunz(b64) { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)); return new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
let lastErr = '';
async function client() { if (!(LW.sync && LW.sync.on())) { lastErr = 'Sync is off on this device (Rig → Sync).'; return null; } try { const c = await LW.sync.client(); const { data } = await c.auth.getSession(); if (!(data && data.session)) lastErr = 'Not signed in to sync on this device.'; return data && data.session ? { c, uid: data.session.user.id } : null; } catch (e) { lastErr = 'Sync client error: ' + (e.message || e); return null; } }
const missingTable = e => e && (/lonewolf_radio/.test(e.message || '') || ['42P01', 'PGRST205', 'PGRST204'].includes(e.code));
async function cloudPut(id, payload) {
  const k = await client(); if (!k) return false;
  try { const { error } = await k.c.from('lonewolf_radio').upsert({ user_id: k.uid, id, body: await gz(JSON.stringify(payload)), updated_at: new Date().toISOString() }); if (error) throw error; setCloud('ok'); lastErr = ''; return true; }
  catch (e) { lastErr = (e.code ? e.code + ': ' : '') + (e.message || 'upload failed'); if (missingTable(e)) setCloud('missing'); return false; }
}
async function cloudGet(id) {
  const k = await client(); if (!k) return null;
  try { const { data, error } = await k.c.from('lonewolf_radio').select('body').eq('user_id', k.uid).eq('id', id).maybeSingle(); if (error) throw error; setCloud('ok'); return data ? JSON.parse(await gunz(data.body)) : null; }
  catch (e) { if (missingTable(e)) setCloud('missing'); return null; }
}
async function cloudDel(id) { const k = await client(); if (!k) return; try { await k.c.from('lonewolf_radio').delete().eq('user_id', k.uid).eq('id', id); } catch (e) {} }
function setCloud(s) { if (cloudState !== s) { cloudState = s; local.set('lw-radio-cloud', s); if (O.onOp('radio') && !P.doc) paintLib(); } }
const SOURCES = {};
async function intelText(id) {
  const [, mod, node] = id.split('~'); let m; try { m = await LW.getModule(mod); } catch (e) { return null; }
  const ns = node === 'all' ? m.nodes : m.nodes.filter(n => n.id === node); if (!ns.length) return null;
  const p = parseMd(ns.map(n => `# ${n.code}: ${n.name}\n\n${n.md || ''}`).join('\n\n'), node === 'all' ? `${m.code || m.id} · all Intel notes` : `${ns[0].code} · ${ns[0].name}`);
  return { v: 1, title: p.title, blocks: p.blocks };
}
async function ensureIntelDoc(mod, node) {
  const id = `in~${mod}~${node}`, t = await intelText(id); if (!t) return null;
  const m = await LW.getModule(mod), links = {};
  t.blocks.forEach((b, i) => { if (b.k === 'h1') { const n = m.nodes.find(x => b.t.startsWith(x.code + ':')); if (n) links[i] = n.id; } });
  const cur = X().rdocs[id], n = itemize(t.blocks).length;
  if (!cur || cur.del || cur.n !== n) X().rdocs[id] = Object.assign({ pos: 0, done: {}, hb: {} }, cur && !cur.del ? cur : {}, { title: t.title, kind: 'intel', mod, tr: 'uni', n, words: t.blocks.reduce((a, b) => a + b.t.split(/\s+/).length, 0), links, cloud: 2, t: Date.now() });
  return id;
}
async function getText(id) {
  if (id.startsWith('in~')) return intelText(id);
  for (const p in SOURCES) if (id.startsWith(p)) return SOURCES[p](id);
  let t = await IDB.get(id).catch(() => null);
  if (!t) { t = await cloudGet(id); if (t) await IDB.put(id, t).catch(() => {}); }
  return t;
}

// ================= parsers → { title, blocks:[{k,t}] }  k: h1 h2 h3 p li row code cover toc =================
const MONO = /consolas|courier|mono|menlo|monaco|lucida console|cascadia|source code|fira code|jetbrains|inconsolata|roboto mono/i;
async function unzip(buf, want) {
  const v = new DataView(buf), u8 = new Uint8Array(buf), out = {};
  let e = buf.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('Not a valid .docx (zip) file');
  let p = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true), dec = new TextDecoder();
  for (let i = 0; i < n; i++) {
    const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), off = v.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nl)); p += 46 + nl + xl + cl;
    if (!want.includes(name)) continue;
    const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), raw = u8.subarray(start, start + size);
    out[name] = method === 0 ? dec.decode(raw) : await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  }
  return out;
}
const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const wa = (el, a) => el && (el.getAttributeNS(W, a) || el.getAttribute('w:' + a));
const kids = (el, tag) => el ? [...el.childNodes].filter(n => n.nodeType === 1 && n.localName === tag) : [];
const kid = (el, tag) => kids(el, tag)[0] || null;
async function parseDocx(buf, name) {
  const f = await unzip(buf, ['word/document.xml', 'word/styles.xml', 'docProps/core.xml']);
  if (!f['word/document.xml']) throw new Error('No document text found in this file');
  const dp = new DOMParser(), doc = dp.parseFromString(f['word/document.xml'], 'application/xml');
  // styles: id → { name, lvl, mono, toc }
  const ST = {};
  if (f['word/styles.xml']) { const sd = dp.parseFromString(f['word/styles.xml'], 'application/xml'); [...sd.getElementsByTagNameNS(W, 'style')].forEach(s => { const id = wa(s, 'styleId'), nm = (wa(kid(s, 'name'), 'val') || id || '').toLowerCase(); const ol = kid(kid(s, 'pPr'), 'outlineLvl'); const rf = kid(kid(s, 'rPr'), 'rFonts'); ST[id] = { name: nm, lvl: /^title$/.test(nm) ? 1 : /heading\s*(\d)/.test(nm) ? +nm.match(/heading\s*(\d)/)[1] : ol ? +wa(ol, 'val') + 1 : 0, mono: !!(rf && MONO.test(wa(rf, 'ascii') || '')) || /code|source|preformat|verbatim/.test(nm), toc: /^toc|table of contents|contents heading/.test(nm) }; }); }
  let title = ''; if (f['docProps/core.xml']) { const m = f['docProps/core.xml'].match(/<dc:title>([^<]*)<\/dc:title>/); if (m) title = m[1].trim(); }
  const blocks = []; let firstBreak = -1;
  const brk = () => { if (firstBreak < 0) firstBreak = blocks.length; };
  function para(p, inToc) {
    const pPr = kid(p, 'pPr'), sid = wa(kid(pPr, 'pStyle'), 'val'), st = ST[sid] || { name: (sid || '').toLowerCase(), lvl: /heading(\d)/i.test(sid || '') ? +sid.match(/(\d)/)[1] : 0, mono: false, toc: /^toc/i.test(sid || '') };
    const ol = kid(pPr, 'outlineLvl'), lvl = ol ? +wa(ol, 'val') + 1 : st.lvl;
    if (kid(pPr, 'pageBreakBefore')) brk();
    let txt = '', mono = 0, plain = 0;
    const runs = []; (function walk(n) { [...n.childNodes].forEach(c => { if (c.nodeType !== 1) return; if (c.localName === 'r') runs.push(c); else if (!['pPr', 'del', 'moveFrom'].includes(c.localName)) walk(c); }); })(p);
    let inField = 0;
    runs.forEach(r => {
      const rPr = kid(r, 'rPr'), rf = kid(rPr, 'rFonts'), font = rf ? (wa(rf, 'ascii') || wa(rf, 'hAnsi') || '') : '', isMono = font ? MONO.test(font) : st.mono;
      [...r.childNodes].forEach(c => {
        if (c.nodeType !== 1) return;
        if (c.localName === 'fldChar') { const t = wa(c, 'fldCharType'); if (t === 'begin') inField = 1; else if (t === 'separate') inField = 2; else if (t === 'end') inField = 0; return; }
        if (c.localName === 'instrText') return;
        if (c.localName === 't') { if (inField === 1) return; const s = c.textContent; txt += s; if (s.trim()) { if (isMono) mono += s.length; else plain += s.length; } }
        else if (c.localName === 'tab') txt += ' ';
        else if (c.localName === 'br') { if (wa(c, 'type') === 'page') brk(); else txt += '\n'; }
        else if (c.localName === 'lastRenderedPageBreak') {}
      });
    });
    if (kid(pPr, 'sectPr')) brk();
    txt = txt.replace(/[  ]+/g, ' ').trim();
    if (!txt) return;
    const isToc = inToc || st.toc;
    const k = isToc ? 'toc' : mono > plain * 2 ? 'code' : lvl >= 1 && lvl <= 3 && txt.length < 160 ? 'h' + lvl : kid(pPr, 'numPr') ? 'li' : 'p';
    blocks.push({ k, t: txt });
  }
  function table(tbl, inToc) {
    const rows = kids(tbl, 'tr'), cols = Math.max(0, ...rows.map(r => kids(r, 'tc').length));
    if (cols <= 1 || rows.length === 1 && cols <= 2) { rows.forEach(r => kids(r, 'tc').forEach(c => body(c, inToc))); return; }   // callout boxes, cover blocks, code boxes: read as normal text
    rows.forEach(r => {
      const cells = kids(r, 'tc').map(c => { const sub = blocks.length; body(c, inToc); const got = blocks.splice(sub); return got; });
      if (cells.every(c => c.every(b => b.k === 'code')) && cells.some(c => c.length)) { cells.forEach(c => blocks.push(...c)); return; }
      const t = cells.map(c => c.map(b => b.t).join(' ').trim()).filter(Boolean).join('. — ');
      if (t) blocks.push({ k: inToc ? 'toc' : 'row', t });
    });
  }
  function body(el, inToc) {
    [...el.childNodes].forEach(n => {
      if (n.nodeType !== 1) return;
      if (n.localName === 'p') para(n, inToc);
      else if (n.localName === 'tbl') table(n, inToc);
      else if (n.localName === 'sdt') { const g = n.getElementsByTagNameNS(W, 'docPartGallery')[0], isT = g && /contents/i.test(wa(g, 'val') || ''); body(kid(n, 'sdtContent') || n, inToc || isT); }
      else if (['customXml', 'smartTag', 'ins', 'sdtContent'].includes(n.localName)) body(n, inToc);
    });
  }
  body(doc.getElementsByTagNameNS(W, 'body')[0]);
  // cover page: everything before the first page break, if it's early and has no real section heading
  if (firstBreak > 0 && firstBreak <= Math.max(12, blocks.length * 0.15) && !blocks.slice(0, firstBreak).some(b => b.k === 'h1' || b.k === 'h2')) blocks.slice(0, firstBreak).forEach(b => { if (b.k !== 'toc') b.k = 'cover'; });
  if (!title) { const h = blocks.find(b => b.k === 'h1') || blocks.find(b => b.k !== 'cover' && b.k !== 'toc'); title = name.replace(/\.[^.]+$/, ''); }
  return { title, blocks: tidy(blocks) };
}
function tidy(blocks) { blocks.forEach((b, i) => { if (/^(table of )?contents$/i.test(b.t.trim()) && blocks[i + 1] && blocks[i + 1].k === 'toc') b.k = 'toc'; }); return mergeCode(blocks); }
function mergeCode(blocks) { const out = []; blocks.forEach(b => { const L = out[out.length - 1]; if (b.k === 'code' && L && L.k === 'code') L.t += '\n' + b.t; else out.push(Object.assign({}, b)); }); return out; }

async function pdfLib() { if (!window.pdfjsLib) await loadScript('libs/doc/pdf.min.js'); pdfjsLib.GlobalWorkerOptions.workerSrc = 'libs/doc/pdf.worker.min.js'; return pdfjsLib; }
async function parsePdf(buf, name, onProg) {
  const lib = await pdfLib(), pdf = await lib.getDocument({ data: new Uint8Array(buf) }).promise, pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const pg = await pdf.getPage(i), tc = await pg.getTextContent(), H = pg.getViewport({ scale: 1 }).height;
    const lines = []; tc.items.forEach(it => { if (!it.str) return; const y = Math.round(it.transform[5]), sz = Math.abs(it.transform[3]) || it.height || 10, fam = ((tc.styles || {})[it.fontName] || {}).fontFamily || ''; let L = lines.find(l => Math.abs(l.y - y) < sz * 0.5); if (!L) lines.push(L = { y, sz, parts: [], mono: 0, all: 0 }); L.parts.push({ x: it.transform[4], s: it.str }); L.sz = Math.max(L.sz, sz); if (it.str.trim()) { L.all += it.str.length; if (/mono/i.test(fam) || /cour|consol|mono|menlo/i.test(it.fontName || '')) L.mono += it.str.length; } });
    lines.sort((a, b) => b.y - a.y); lines.forEach(l => { l.t = l.parts.sort((a, b) => a.x - b.x).map(p => p.s).join('').replace(/\s+/g, ' ').trim().replace(/\b(?:[A-Z] ){3,}[A-Z]\b/g, m => m.replace(/ /g, '')); l.code = l.all && l.mono > l.all * 0.6 && /[;{}]|\/\/|^\s*(public|private|protected|static|void|int|double|String|for|while|if|else|return|import|class|System\.|def |print)\b|^\s*[\w.]+\s*\(.*\)\s*;?$/.test(l.t); l.rel = l.y / H; });
    pages.push(lines.filter(l => l.t)); onProg && onProg(i, pdf.numPages);
  }
  const all = pages.flat(); if (all.reduce((a, l) => a + l.t.length, 0) < 30 * pdf.numPages) throw new Error('This PDF has no text layer (it\'s a scan / photos of pages), so there\'s nothing to read. Export it again with text, or use the .docx.');
  // running headers/footers: same text (digits ignored) at top/bottom on many pages
  const norm = t => t.toLowerCase().replace(/\d+/g, '#'), edge = new Map();
  pages.forEach(ls => { const ends = [...ls.slice(0, 2), ...ls.slice(-2)]; new Set(ends.map(l => norm(l.t))).forEach(k => edge.set(k, (edge.get(k) || 0) + 1)); });
  const rep = new Set([...edge].filter(([, c]) => pdf.numPages >= 3 && c >= Math.max(2, pdf.numPages * 0.4)).map(([k]) => k));
  const sizes = all.map(l => l.sz).sort((a, b) => a - b), body = sizes[sizes.length >> 1] || 10;
  const blocks = [];
  pages.forEach((ls, pi) => {
    let cur = null; const isTocPage = ls.filter(l => /(\.{3,}|\s)\d{1,3}$/.test(l.t)).length >= Math.max(4, ls.length * 0.5);
    const words = ls.reduce((a, l) => a + l.t.split(' ').length, 0), big = ls.some(l => l.sz > body * 1.6), nextToc = pages[1] && pages[1].filter(l => /(\.{3,}|\s)\d{1,3}$/.test(l.t)).length >= 4, cover = pi === 0 && pdf.numPages > 2 && (words < 90 || (big || nextToc) && words < 220);
    ls.forEach((l, li) => {
      if (rep.has(norm(l.t)) && (li < 2 || li >= ls.length - 2)) return;
      if (/^(page\s*)?\d{1,4}(\s*(of|\/)\s*\d{1,4})?$/i.test(l.t)) return;
      const k = cover ? 'cover' : isTocPage ? 'toc' : l.code ? 'code' : l.sz > body * 1.25 && l.t.length < 120 ? (l.sz > body * 1.6 ? 'h1' : 'h2') : /^[•▪●◦\-–*]\s/.test(l.t) ? 'li' : 'p';
      const t = l.t.replace(/^[•▪●◦*]\s*/, '');
      const prev = ls[li - 1], gap = prev ? prev.y - l.y : 99;
      if (cur && k === 'code' && cur.k === 'code') { cur.t += '\n' + l.t; return; }
      if (cur && cur.k === k && (k === 'p' || k === 'cover' || k === 'h1' || k === 'h2') && gap < l.sz * 1.9) { cur.t = cur.t.endsWith('-') ? cur.t.slice(0, -1) + t : cur.t + ' ' + t; return; }
      blocks.push(cur = { k, t });
    });
  });
  return { title: name.replace(/\.[^.]+$/, ''), blocks: tidy(blocks) };
}
function parseMd(md, title) {
  const blocks = []; let code = null, para = null;
  const flush = () => { if (para) { blocks.push(para); para = null; } };
  const strip = s => s.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/`([^`]+)`/g, '$1').replace(/(\*\*|__)(.+?)\1/g, '$2').replace(/(^|\W)[*_](\S[^*_]*?)[*_](?=\W|$)/g, '$1$2').replace(/<[^>]+>/g, '').trim();
  md.replace(/\r/g, '').split('\n').forEach(line => {
    if (/^\s*(```|~~~)/.test(line)) { flush(); if (code) { blocks.push(code); code = null; } else code = { k: 'code', t: '' }; return; }
    if (code) { code.t += (code.t ? '\n' : '') + line; return; }
    const h = line.match(/^(#{1,6})\s+(.*)/); if (h) { flush(); blocks.push({ k: 'h' + Math.min(3, h[1].length), t: strip(h[2]) }); return; }
    if (/^\s*\|?\s*:?-{3,}/.test(line)) return;
    if (/^\s*\|/.test(line)) { flush(); const t = line.split('|').map(c => strip(c)).filter(Boolean).join('. — '); if (t) blocks.push({ k: 'row', t }); return; }
    const li = line.match(/^\s*([-*+•]|\d+[.)])\s+(.*)/); if (li) { flush(); blocks.push({ k: 'li', t: strip(li[2]) }); return; }
    if (/^\s*>/.test(line)) line = line.replace(/^\s*>\s?/, '');
    if (!line.trim() || /^\s*(-{3,}|\*{3,})\s*$/.test(line)) { flush(); return; }
    if (para) para.t += ' ' + strip(line); else para = { k: 'p', t: strip(line) };
  });
  flush(); if (code && code.t) blocks.push(code);
  return { title, blocks: blocks.filter(b => b.t) };
}

// ================= speech text =================
const SUP = { '2': 'squared', '3': 'cubed' };
function speakable(t, k) {
  let s = t;
  if (k === 'code') s = s.replace(/[{};]/g, ' ').replace(/\+\+/g, ' plus plus ').replace(/--/g, ' minus minus ').replace(/==/g, ' equals equals ').replace(/!=/g, ' not equal ').replace(/&&/g, ' and ').replace(/\|\|/g, ' or ').replace(/=/g, ' equals ').replace(/\(\)/g, '').replace(/[()[\]<>]/g, ' ').replace(/\n+/g, '. ');
  s = s.replace(/O\(\s*([^()]*(?:\([^()]*\)[^()]*)*)\)/g, (m, x) => 'O of ' + x)
    .replace(/(\w)\s*\^\s*([23])\b/g, (m, a, b) => a + ' ' + SUP[b]).replace(/(\w)\s*\^\s*\(?([\w+-]+)\)?/g, '$1 to the power $2')
    .replace(/(\w)\+\+/g, '$1 plus plus').replace(/\+\+(\w)/g, 'plus plus $1').replace(/(\w)--(?=\W|$)/g, '$1 minus minus')
    .replace(/\s?==\s?/g, ' equals equals ').replace(/\s?!=\s?/g, ' not equal ').replace(/\s?<=\s?/g, ' less than or equal to ').replace(/\s?>=\s?/g, ' greater than or equal to ')
    .replace(/\s?(->|→|=>)\s?/g, ', then ').replace(/\s?&&\s?/g, ' and ').replace(/\s?\|\|\s?/g, ' or ')
    .replace(/\s<\s/g, ' less than ').replace(/\s>\s/g, ' greater than ').replace(/≤/g, ' less than or equal to ').replace(/≥/g, ' greater than or equal to ').replace(/≠/g, ' not equal to ').replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/≈/g, ' about ')
    .replace(/(\w)\.\.(\w)/g, '$1 to $2').replace(/([a-z\d)\]])\s*-\s*(\d)/gi, '$1 minus $2').replace(/\s=\s/g, ' equals ').replace(/(\w)=(\w)/g, '$1 equals $2').replace(/\s\+\s/g, ' plus ').replace(/(\d)\s*%/g, '$1 percent')
    .replace(/\be\.g\.,?/gi, 'for example').replace(/\bi\.e\.,?/gi, 'that is').replace(/\betc\./gi, 'etcetera').replace(/\bvs\.?\b/gi, 'versus')
    .replace(/https?:\/\/\S+/g, 'link').replace(/[·•▪●◦|#*_~`]/g, ' ').replace(/\. —/g, '.').replace(/\s—\s/g, ', ').replace(/\s+/g, ' ').trim();
  return s;
}
// blocks → sentence items (stable: same algorithm everywhere, so positions match across devices)
function itemize(blocks) {
  const items = [];
  blocks.forEach((b, bi) => {
    if (['h1', 'h2', 'h3', 'row', 'code', 'toc'].includes(b.k)) { items.push({ b: bi, t: b.t }); return; }
    const parts = b.t.replace(/\n/g, ' ').match(/[^.!?]+(?:[.!?]+["')\]]?|$)\s*/g) || [b.t];
    let acc = '';
    parts.forEach(p => { if ((acc + p).length < 60 && acc) acc += p; else { if (acc) items.push({ b: bi, t: acc.trim() }); acc = p; } });
    if (acc.trim()) items.push({ b: bi, t: acc.trim() });
  });
  return items;
}

// ================= sections (heading → items) =================
function sections(blocks, items) {
  const heads = []; blocks.forEach((b, i) => { if (/^h[123]$/.test(b.k)) heads.push(i); });
  const map = {}, byItem = [], list = [];
  items.forEach((it, j) => {
    const k = blocks[it.b].k; if (k === 'cover' || k === 'toc') { byItem[j] = null; return; }
    let key = -1; for (const h of heads) { if (h <= it.b) key = h; else break; }
    byItem[j] = key; let s = map[key];
    if (!s) { s = map[key] = { key, title: key >= 0 ? blocks[key].t : 'Introduction', lvl: key >= 0 ? +blocks[key].k[1] : 0, i0: j, idx: [], words: 0 }; list.push(s); }
    s.idx.push(j); s.words += it.t.split(/\s+/).length;
  });
  list.forEach(s => { s.n = s.idx[s.idx.length - 1] - s.i0 + 1; s.track = s.idx.length >= 2; });
  return { list, map, byItem };
}
const secs = () => P.secs || (P.secs = sections(P.blocks, P.items));
// every finished line counts; 80% of a linked section's lines → section cleared → its Intel card is marked read (+ hack prompt)
function heard(i) {
  const d = P.id && X().rdocs[P.id]; if (!d || !d.mod || !d.links) return;
  const S = secs(), key = S.byItem[i]; if (key == null) return;
  const sec = S.map[key], node = d.links[key]; if (!sec || !sec.track || !node || (d.done || {})[key]) return;
  const off = i - sec.i0; let bits = ((d.hb ||= {})[key] || '').padEnd(sec.n, '0'); bits = bits.slice(0, off) + '1' + bits.slice(off + 1); d.hb[key] = bits;
  const want = sec.idx.filter(j => !skipItem(j)); const got = want.filter(j => bits[j - sec.i0] === '1').length;
  if (want.length && got >= Math.ceil(want.length * 0.8)) { (d.done ||= {})[key] = 1; delete d.hb[key]; d.t = Date.now(); LW.save(); LW.official && LW.official.cleared(P.id, key, 'heard'); }
}

// ================= player =================
const P = { id: null, doc: null, blocks: [], items: [], i: 0, playing: false, gen: 0, sleepAt: 0, spent: 0, tick0: 0, wake: null, saveN: 0 };
const skipKind = k => (k === 'cover' || k === 'toc') ? !pref().front : false;
let voices = [];
function loadVoices() { voices = (synth ? synth.getVoices() : []).slice().sort((a, b) => (b.lang.startsWith('en') - a.lang.startsWith('en')) || a.name.localeCompare(b.name)); paintVoices(); }
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
const voice = () => { const n = local.get('lw-radio-voice'); return voices.find(v => v.name === n) || voices.find(v => /en[-_]GB|en[-_]US/.test(v.lang) && /natural|google|neural|online/i.test(v.name)) || voices.find(v => v.lang.startsWith('en')) || null; };
function chunks(s) { const out = []; let a = ''; s.split(/(?<=[,;:])\s+|\s+(?=and |or |but )/).forEach(p => { if ((a + ' ' + p).length > 190 && a) { out.push(a); a = p; } else a = a ? a + ' ' + p : p; }); if (a) out.push(a); return out.flatMap(c => c.length > 230 ? c.match(/.{1,200}(\s|$)/g) : [c]); }
function play(from) {
  if (!synth) return LW.toast('This browser has no speech engine', true);
  if (!P.items.length) return;
  if (from != null) P.i = Math.max(0, Math.min(P.items.length - 1, from));
  synth.cancel(); P.playing = true; P.gen++; P.tick0 = Date.now();
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { P.wake = w; }).catch(() => {}); } catch (e) {}
  media(); speakCur(P.gen); paint();
}
function pause(quiet) {
  if (!P.playing) return; P.playing = false; P.gen++; synth && synth.cancel(); flushXP(); savePos(true);
  try { P.wake && P.wake.release(); } catch (e) {} P.wake = null; if (!quiet) sfx('tick'); paint();
}
function speakCur(g) {
  if (g !== P.gen || !P.playing) return;
  while (P.i < P.items.length && skipItem(P.i)) P.i++;
  if (P.i >= P.items.length) { pause(true); P.i = P.items.length - 1; finish(); return; }
  if (P.sleepAt && Date.now() >= P.sleepAt) { P.sleepAt = 0; pause(true); LW.toast('Sleep timer: paused'); return; }
  const it = P.items[P.i], b = P.blocks[it.b];
  let text = b.k === 'code' && !pref().code ? 'Code example, skipped.' : speakable(it.t, b.k);
  if (/^h[123]$/.test(b.k)) text = text.replace(/[.:]?$/, '.');
  const parts = chunks(text); let n = 0;
  hl();
  const next = () => {
    if (g !== P.gen) return;
    if (n >= parts.length) { try { heard(P.i); } catch (e) {} P.i++; if (++P.saveN % 4 === 0) savePos(); return setTimeout(() => speakCur(g), /^h[123]$/.test(b.k) ? 380 : 60); }
    const u = new SpeechSynthesisUtterance(parts[n++]); const v = voice(); if (v) { u.voice = v; u.lang = v.lang; }
    u.rate = pref().rate || 1; let done = false; const end = () => { if (done) return; done = true; clearTimeout(wd); next(); };
    u.onend = end; u.onerror = e => { if (e.error === 'interrupted' || e.error === 'canceled') return; end(); };
    const wd = setTimeout(() => { if (!synth.speaking) end(); }, 1500 + parts[n - 1].length * 140 / (u.rate || 1));   // Chrome sometimes never fires onend
    synth.speak(u);
  };
  next();
}
// a block is skipped by options (cover / contents); code is announced briefly unless "read code" is on
const skipItem = i => { const b = P.blocks[P.items[i].b]; if (skipKind(b.k)) return true; if (b.k === 'code' && !pref().code) { const prev = P.items[i - 1]; return prev && P.blocks[prev.b].k === 'code' && P.items[i - 1].b === P.items[i].b; } return false; };
function finish() { flushXP(); savePos(true); sfx('breach'); LW.toast('📻 End of ' + clip(P.doc.title, 40)); paint(); }
function step(d) { const was = P.playing; let i = P.i + d; while (i > 0 && i < P.items.length - 1 && skipItem(i)) i += d; if (was) play(i); else { P.i = Math.max(0, Math.min(P.items.length - 1, i)); savePos(); hl(); paintBar(); } }
function section(d) {
  const isH = i => /^h[12]$/.test(P.blocks[P.items[i].b].k);
  let i = P.i + d; while (i > 0 && i < P.items.length && !isH(i)) i += d;
  i = Math.max(0, Math.min(P.items.length - 1, i)); if (P.playing) play(i); else { P.i = i; savePos(); hl(); paintBar(); }
}
// listening time → XP (1 XP / min, same as lock-in), only while actually reading
function flushXP() {
  if (!P.tick0 || !P.doc) return; P.spent += Date.now() - P.tick0; P.tick0 = P.playing ? Date.now() : 0;
  const mins = Math.floor(P.spent / 60e3); if (mins < 1) return;
  P.spent -= mins * 60e3; const d = X().rdocs[P.id];
  O.addSession(d.tr || 'uni', mins, mins, 'radio', { note: clip(P.doc.title, 40) }, `📻 ${mins} min listened`);
  O.visit('radio');
}
setInterval(() => { if (P.playing && P.spent + (Date.now() - P.tick0) >= 5 * 60e3) flushXP(); }, 30e3);
function savePos(now) {
  const d = P.id && X().rdocs[P.id]; if (!d) return;
  d.pos = P.i; d.n = P.items.length; d.t = Date.now(); d.dev = LW.dev;
  if (now) LW.save(true); else LW.save();
}
function media() {
  if (!('mediaSession' in navigator) || !P.doc) return;
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: P.doc.title, artist: 'LONEWOLF RADIO' }); [['play', () => play()], ['pause', () => pause()], ['previoustrack', () => step(-1)], ['nexttrack', () => step(1)]].forEach(([a, f]) => navigator.mediaSession.setActionHandler(a, f)); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden && P.playing) { flushXP(); savePos(true); } });
addEventListener('pagehide', () => { if (P.playing) { flushXP(); savePos(true); } });

// ================= import =================
async function addDoc(parsed, meta) {
  const id = O.uid(), blocks = parsed.blocks.filter(b => b.t && b.t.trim());
  if (!blocks.some(b => !['cover', 'toc'].includes(b.k))) throw new Error('Found no readable text in that file');
  const payload = { v: 1, title: parsed.title, blocks };
  await IDB.put(id, payload);
  const n = itemize(blocks).length, words = blocks.reduce((a, b) => a + b.t.split(/\s+/).length, 0);
  X().rdocs[id] = Object.assign({ title: parsed.title, kind: meta.kind, tr: meta.tr || 'uni', n, words, pos: 0, t: Date.now(), added: Date.now(), cloud: 0 }, meta.extra || {});
  if (meta.link) try { X().rdocs[id].links = meta.link(blocks, sections(blocks, itemize(blocks))); } catch (e) {}
  LW.save(true);
  cloudPut(id, payload).then(ok => { if (ok) { X().rdocs[id].cloud = 1; X().rdocs[id].t = Date.now(); LW.save(); paint(); } });
  return id;
}
async function importFile(f) {
  const ext = (f.name.split('.').pop() || '').toLowerCase(), st = $('#rdStat');
  const say = m => { if (st) st.textContent = m; };
  try {
    say('Reading ' + f.name + '…');
    let parsed;
    if (ext === 'docx') parsed = await parseDocx(await f.arrayBuffer(), f.name);
    else if (ext === 'pdf') parsed = await parsePdf(await f.arrayBuffer(), f.name, (i, n) => say(`Extracting page ${i}/${n}…`));
    else if (['txt', 'md', 'markdown', 'text'].includes(ext)) parsed = parseMd(await f.text(), f.name.replace(/\.[^.]+$/, ''));
    else if (ext === 'doc') throw new Error('Old .doc format: open it in Word and Save As .docx first');
    else throw new Error('Use .docx, .pdf, .txt or .md');
    const id = await addDoc(parsed, { kind: ext, tr: $('#rdTr') ? $('#rdTr').value : 'uni' });
    say(''); sfx('granted'); openDoc(id);
  } catch (e) { say(''); LW.toast(e.message || 'Could not read that file', true); sfx('denied'); }
}

// ================= UI =================
function paint() { dispatchEvent(new Event('lw-radio')); if (!O.onOp('radio')) { pill(); return; } if (P.doc && $('#rdPlayer')) { paintBar(); hl(); } else paintLib(); pill(); }
function paintLib() {
  const body = $('#rdBody'); if (!body) return;
  const ds = docs(), mods = LW.modules(), bks = O.live(X().books || {}).filter(([, b]) => b.kind === 'pdf');
  body.innerHTML = `${P.doc && P.playing ? `<button class="rdnow" data-ropen="${P.id}">▶ NOW PLAYING · ${esc(clip(P.doc.title, 50))}</button>` : ''}
  <div class="opgrid">
    <div class="box rddrop" id="rdDrop"><h3>LOAD A DOCUMENT</h3><p class="mut">Drop a file here or pick one. Word .docx, PDF, .txt, .md. Cover page, contents, page numbers and headers are skipped automatically.</p>
      <div class="row2"><label class="btn go" style="flex:1">📄 Pick file<input type="file" id="rdFile" accept=".docx,.pdf,.txt,.md,.markdown,.doc" hidden></label><button class="btn" id="rdPaste">📋 Paste text</button></div>
      <div class="row2" style="margin-top:8px"><span class="mut">Counts as</span>${O.trSel('rdTr', local.get('lw-radio-tr') || 'uni')}</div><p class="mut" id="rdStat"></p></div>
    <div class="box"><h3>FROM THE APP</h3><label class="mut">Intel notes</label><div class="row2"><select class="sel" id="rdMod" style="flex:1">${mods.map(m => `<option value="${esc(m.id)}">${esc(m.code)} · ${esc(m.name || '')}</option>`).join('')}</select><button class="btn sm go" id="rdModGo">Whole module</button></div>
      ${bks.length ? `<label class="mut" style="margin-top:10px;display:block">Library book</label><div class="row2"><select class="sel" id="rdBook" style="flex:1">${bks.map(([id, b]) => `<option value="${id}">${esc(clip(b.title, 40))}</option>`).join('')}</select><button class="btn sm" id="rdBookGo">Load</button></div>` : ''}</div>
  </div>
  ${cloudState === 'missing' ? `<div class="box rdsql"><h3>ONE-TIME SETUP · TEXT SYNC</h3><p class="mut">Your list and positions already sync. For the <b>text</b> to reach your other devices, run this once in Supabase → SQL Editor → New query → Run. Then tap Retry.</p><pre id="rdSql">${esc(SQL)}</pre><div class="row2"><button class="btn sm" id="rdSqlCp">Copy SQL</button><button class="btn sm go" id="rdRetry">Retry upload</button></div></div>` : ''}
  <div class="box" style="margin-top:14px"><h3>YOUR STATION · ${ds.length}</h3>${ds.map(d => { const pc = d.n ? Math.round((d.pos || 0) / Math.max(1, d.n - 1) * 100) : 0; return `<div class="rdoc" data-ropen="${d.id}"><div class="rdk">${esc((d.kind || 'txt').toUpperCase())}</div><div class="rdt"><b>${esc(d.title)}</b><small>${pc}% · ${Math.round((d.words || 0) / 150)} min total · ${esc(O.TRACKS[d.tr || 'uni'].name)}${d.mod ? ` · ${esc((LW.modules().find(m => m.id === d.mod) || {}).code || '')} ${d.role === 'ultimate' ? 'Ultimate' : 'Lecturer'} notes` : ''}${d.cloud ? ' · synced' : ' · <span style="color:var(--amber)">this device only</span>'}</small><i class="rdpr"><i style="width:${pc}%"></i></i></div><button class="btn sm" data-rdel="${d.id}" aria-label="Delete">✕</button></div>`; }).join('') || '<p class="mut">Nothing loaded yet. Your Ultimate Exam Notes .docx is a perfect first station.</p>'}</div>`;
  const fi = $('#rdFile'); fi.onchange = () => { if (fi.files[0]) importFile(fi.files[0]); };
  $('#rdTr').onchange = e => local.set('lw-radio-tr', e.target.value);
  const dz = $('#rdDrop'); dz.ondragover = e => { e.preventDefault(); dz.classList.add('over'); }; dz.ondragleave = () => dz.classList.remove('over'); dz.ondrop = e => { e.preventDefault(); dz.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) importFile(f); };
  $('#rdPaste').onclick = () => pasteBox();
  $('#rdModGo').onclick = async () => { const m = await LW.getModule($('#rdMod').value); const md = m.nodes.map(n => `# ${n.code}: ${n.name}\n\n${n.md}`).join('\n\n'); const id = await addDoc(parseMd(md, `${m.code || m.id} · Intel`), { kind: 'intel', tr: 'uni' }).catch(e => LW.toast(e.message, true)); if (id) openDoc(id); };
  const bg = $('#rdBookGo'); if (bg) bg.onclick = async () => { const bid = $('#rdBook').value, b = X().books[bid]; try { const blob = await bookBlob(bid); if (!blob) throw new Error('That book\'s PDF isn\'t on this device'); $('#rdStat').textContent = 'Extracting…'; const parsed = await parsePdf(await blob.arrayBuffer(), b.title, (i, n) => { $('#rdStat').textContent = `Extracting page ${i}/${n}…`; }); parsed.title = b.title; const id = await addDoc(parsed, { kind: 'pdf', tr: 'read' }); openDoc(id); } catch (e) { LW.toast(e.message, true); } };
  const cp = $('#rdSqlCp'); if (cp) cp.onclick = () => { navigator.clipboard.writeText(SQL).then(() => LW.toast('SQL copied')); };
  const rt = $('#rdRetry'); if (rt) rt.onclick = retryUploads;
}
async function retryUploads() { setCloud(''); for (const d of docs().filter(d => !d.cloud)) { const t = await IDB.get(d.id).catch(() => null); if (t && await cloudPut(d.id, t)) { X().rdocs[d.id].cloud = 1; X().rdocs[d.id].t = Date.now(); } } LW.save(); paint(); }
async function bookBlob(id) { return new Promise(res => { const r = indexedDB.open('lonewolf-books', 1); r.onsuccess = () => { try { const q = r.result.transaction('pdf').objectStore('pdf').get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } }; r.onerror = () => res(null); }); }
function pasteBox() {
  const m = document.createElement('div'); m.className = 'lkmodal';
  m.innerHTML = `<div class="lkbox" style="max-width:640px;width:100%"><h3>PASTE TEXT</h3><input class="inp" id="rpT" placeholder="Title"><textarea class="inp" id="rpX" rows="10" placeholder="Paste notes, an article, a story… (Markdown headings work)"></textarea><div class="row2" style="margin-top:10px"><button class="btn go" id="rpGo" style="flex:1">📻 Load</button><button class="btn" id="rpNo">Cancel</button></div></div>`;
  document.body.append(m); m.querySelector('#rpNo').onclick = () => m.remove();
  m.querySelector('#rpGo').onclick = async () => { const x = m.querySelector('#rpX').value.trim(); if (!x) return; const id = await addDoc(parseMd(x, m.querySelector('#rpT').value.trim() || clip(x.split('\n')[0], 40)), { kind: 'text', tr: local.get('lw-radio-tr') || 'uni' }).catch(e => LW.toast(e.message, true)); m.remove(); if (id) openDoc(id); };
}
async function load(id) {
  const meta = X().rdocs[id]; if (!meta || meta.del) return false;
  if (P.id === id && P.doc) return true;
  if (P.playing) pause(true);
  const t = await getText(id);
  if (!t) { LW.toast(cloudState === 'missing' ? 'Text isn\'t synced yet: run the one-time SQL (Radio page) on the device that has it' : 'This document\'s text is on another device (it uploads when that device syncs)', true); return false; }
  const items = itemize(t.blocks);
  Object.assign(P, { id, doc: t, blocks: t.blocks, items, secs: null, i: Math.min(meta.pos || 0, Math.max(0, items.length - 1)), spent: 0 });
  while (P.i < P.items.length - 1 && skipItem(P.i)) P.i++;   // land on the first line that's actually read
  return true;
}
async function openDoc(id, auto) {
  const meta = X().rdocs[id]; if (!meta || meta.del) return;
  if (P.id !== id) {
    const body = $('#rdBody'); if (body && O.onOp('radio')) body.innerHTML = '<p class="mut">Tuning in…</p>';
    if (!await load(id)) { paint(); return; }
  }
  if (O.CUR && O.CUR.id === 'radio') O.CUR.arg = { doc: id };
  if (O.onOp('radio')) renderPlayer(); else O.open('radio', { doc: id });
  if (auto) play();
}
function renderPlayer() {
  const body = $('#rdBody'); if (!body) return;
  const pr = pref(), meta = X().rdocs[P.id] || {};
  const hidden = P.blocks.filter(b => skipKind(b.k)).length, code = P.blocks.filter(b => b.k === 'code').length;
  body.innerHTML = `<div id="rdPlayer">
    <div class="rdhead"><button class="btn sm" id="rdBack">◂ Station</button><div class="rdtt"><b>${esc(P.doc.title)}</b><small>${P.items.length} lines${hidden ? ` · ${hidden} cover/contents block${hidden > 1 ? 's' : ''} skipped` : ''}${code ? ` · ${code} code block${code > 1 ? 's' : ''}` : ''}${meta.dev && meta.dev !== LW.dev && X().devs && X().devs[meta.dev] ? ` · last on ${esc(X().devs[meta.dev].name)}` : ''}</small></div></div>
    <div class="rdbar" id="rdBar">
      <div class="rdctl"><button class="btn sm" data-rc="sec-" title="Previous section">⏮</button><button class="btn sm" data-rc="prev" title="Previous line">◀</button><button class="btn go rdplay" data-rc="play" id="rdPlay">▶</button><button class="btn sm" data-rc="next" title="Next line">▶</button><button class="btn sm" data-rc="sec+" title="Next section">⏭</button><button class="btn sm rdgear" id="rdGear" aria-label="Settings">⚙</button></div>
      <div class="rdprog" id="rdProg"><i id="rdProgI"></i></div><small class="mut" id="rdPos"></small>
      <div class="rdopt"><label>Speed<select class="sel" id="rdRate">${[0.75, 0.9, 1, 1.15, 1.25, 1.5, 1.75, 2].map(r => `<option value="${r}"${(pr.rate || 1) == r ? ' selected' : ''}>${r}×</option>`).join('')}</select></label>
        <label>Voice<select class="sel" id="rdVoice"></select></label>
        <label>Sleep<select class="sel" id="rdSleep"><option value="0">off</option><option value="15">15 min</option><option value="30">30 min</option><option value="60">60 min</option></select></label>
        <label class="row2"><input type="checkbox" id="rdCode" ${pr.code ? 'checked' : ''}> Read code</label><label class="row2"><input type="checkbox" id="rdFront" ${pr.front ? 'checked' : ''}> Read cover &amp; contents</label>
        <label>Counts as${O.trSel('rdDocTr', meta.tr || 'uni')}</label><button class="btn sm" id="rdBus">🌙 Bus mode</button></div>
    </div>
    <div class="rdtext" id="rdText">${renderText()}</div></div>`;
  paintVoices(); paintBar(); hl(true);
  $('#rdBack').onclick = () => { renderLibOnly(); };
  $('#rdRate').onchange = e => { pref().rate = +e.target.value; pref().t = Date.now(); LW.save(); if (P.playing) play(); };
  $('#rdVoice').onchange = e => { local.set('lw-radio-voice', e.target.value); if (P.playing) play(); };
  $('#rdSleep').onchange = e => { P.sleepAt = +e.target.value ? Date.now() + +e.target.value * 60e3 : 0; if (+e.target.value) LW.toast(`Pauses in ${e.target.value} min`); };
  $('#rdCode').onchange = e => { pref().code = e.target.checked ? 1 : 0; pref().t = Date.now(); LW.save(); $('#rdText').innerHTML = renderText(); hl(); };
  $('#rdFront').onchange = e => { pref().front = e.target.checked ? 1 : 0; pref().t = Date.now(); LW.save(); $('#rdText').innerHTML = renderText(); hl(); };
  $('#rdDocTr').onchange = e => { const d = X().rdocs[P.id]; d.tr = e.target.value; d.t = Date.now(); LW.save(); };
  $('#rdBus').onclick = bus;
  $('#rdGear').onclick = () => $('#rdBar').classList.toggle('open');
}
function renderLibOnly() { const b = $('#rdBody'); if (b) { b.innerHTML = ''; paintLib(); } if (O.CUR) O.CUR.arg = null; }
function renderText() {
  let html = '', open = -1;
  P.items.forEach((it, i) => {
    if (it.b !== open) { if (open >= 0) html += '</div>'; open = it.b; const b = P.blocks[it.b]; html += `<div class="rb rb-${b.k}${skipKind(b.k) ? ' skip' : ''}${b.k === 'code' && !pref().code ? ' mute' : ''}">${skipKind(b.k) && (i === 0 || P.blocks[P.items[i - 1].b].k !== b.k) ? `<em class="rtag">${b.k === 'toc' ? 'CONTENTS · skipped' : 'COVER · skipped'}</em>` : ''}${b.k === 'code' ? `<em class="rtag">CODE${pref().code ? '' : ' · announced, not read'}</em>` : ''}`; }
    html += `<span class="rs" data-ri="${i}">${esc(it.t)}</span> `;
  });
  return html + (open >= 0 ? '</div>' : '');
}
function paintVoices() { const s = $('#rdVoice'); if (!s) return; const cur = voice(); s.innerHTML = voices.map(v => `<option value="${esc(v.name)}"${cur && cur.name === v.name ? ' selected' : ''}>${esc(clip(v.name.replace(/Microsoft |Google /, ''), 26))} · ${esc(v.lang)}</option>`).join('') || '<option>Default voice</option>'; }
function paintBar() {
  const b = $('#rdPlay'); if (!b) return;
  b.textContent = P.playing ? '⏸' : '▶'; b.classList.toggle('on', P.playing);
  const pc = P.items.length > 1 ? P.i / (P.items.length - 1) * 100 : 0; $('#rdProgI').style.width = pc + '%';
  const left = P.items.slice(P.i).reduce((a, it) => a + it.t.split(' ').length, 0) / (150 * (pref().rate || 1));
  $('#rdPos').textContent = `${P.i + 1} / ${P.items.length} · ${Math.round(pc)}% · ~${Math.max(0, Math.round(left))} min left`;
}
function hl(jump) {
  const t = $('#rdText'); if (!t) return paintBus();
  t.querySelectorAll('.rs.on').forEach(e => e.classList.remove('on'));
  const s = t.querySelector(`[data-ri="${P.i}"]`); if (s) { s.classList.add('on'); const host = $('#v-op'), r = s.getBoundingClientRect(); if (jump || r.top < 140 || r.bottom > innerHeight - 90) host.scrollTop += r.top - innerHeight * 0.4; }
  paintBar(); paintBus(); pill(); dispatchEvent(new Event('lw-radio'));
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-ropen]'); if (o && !e.target.closest('[data-rdel]')) { openDoc(o.dataset.ropen); return; }
  const d = e.target.closest('[data-rdel]'); if (d) { if (d.dataset.arm !== '1') { d.dataset.arm = '1'; d.textContent = 'delete?'; return; } const id = d.dataset.rdel; if (P.id === id) { pause(true); Object.assign(P, { id: null, doc: null, items: [], blocks: [] }); } X().rdocs[id] = { del: 1, t: Date.now() }; LW.save(); IDB.del(id).catch(() => {}); cloudDel(id); paint(); return; }
  const s = e.target.closest('#rdText [data-ri]'); if (s) { sfx('tick'); play(+s.dataset.ri); return; }
  const c = e.target.closest('[data-rc]'); if (c) { const a = c.dataset.rc; if (a === 'play') P.playing ? pause() : play(); else if (a === 'prev') step(-1); else if (a === 'next') step(1); else if (a === 'sec-') section(-1); else if (a === 'sec+') section(1); return; }
  const pg = e.target.closest('#rdProg'); if (pg) { const r = pg.getBoundingClientRect(), i = Math.round((e.clientX - r.left) / r.width * (P.items.length - 1)); if (P.playing) play(i); else { P.i = i; savePos(); hl(true); } return; }
  if (e.target.closest('#rdPill')) { if (e.target.closest('[data-rpp]')) { P.playing ? pause() : play(); return; } O.open('radio', { doc: P.id }); }
});
document.addEventListener('keydown', e => { if (!O.onOp('radio') || !P.doc || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'Space') { e.preventDefault(); P.playing ? pause() : play(); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); });

// bus mode: black screen, one big line, huge controls
function bus() {
  const m = document.createElement('div'); m.className = 'rdbus'; m.id = 'rdBus';
  m.innerHTML = `<button class="btn sm rdbx" id="rdBusX">✕</button><div class="rdbt"><small id="rdBusS"></small><p id="rdBusL"></p></div><div class="rdbc"><button data-rc="prev">◀</button><button data-rc="play" id="rdBusP">▶</button><button data-rc="next">▶</button></div>`;
  document.body.append(m); m.querySelector('#rdBusX').onclick = () => m.remove(); paintBus();
}
function paintBus() { const l = $('#rdBusL'); if (!l || !P.doc) return; l.textContent = P.items[P.i] ? P.items[P.i].t : ''; $('#rdBusS').textContent = `${P.doc.title} · ${P.i + 1}/${P.items.length}`; $('#rdBusP').textContent = P.playing ? '⏸' : '▶'; }
// mini player pill when you leave the Radio page (it keeps reading)
function pill() {
  let p = $('#rdPill'); const iaud = $('#iAud'), show = P.doc && P.playing && !O.onOp('radio') && !(iaud && !iaud.hidden && $('#v-intel.on'));
  if (!show) { if (p) p.remove(); return; }
  if (!p) { document.body.insertAdjacentHTML('beforeend', '<div class="rdpill" id="rdPill" role="button"><span>📻</span><b></b><button class="btn sm" data-rpp>⏸</button></div>'); p = $('#rdPill'); }
  p.querySelector('b').textContent = clip(P.items[P.i] ? P.items[P.i].t : P.doc.title, 46);
}
setInterval(pill, 1500);

// another device moved on: follow its position when we're not the one playing
addEventListener('lw-synced', () => {
  if (!P.id || P.playing) return; const d = X().rdocs[P.id]; if (!d || d.del) { Object.assign(P, { id: null, doc: null }); return paint(); }
  if (d.pos != null && d.pos !== P.i && d.dev !== LW.dev) { P.i = Math.min(d.pos, P.items.length - 1); hl(true); }
  if (O.onOp('radio') && !$('#rdPlayer')) paintLib();
});

O.page('radio', 'Radio', 'Anything read out loud: your notes, lectures, PDFs, Word files, stories. Stop on one device, carry on from the same line on another.', (body, arg) => {
  body.innerHTML = '<div id="rdBody"></div>';
  if (arg && arg.doc && X().rdocs[arg.doc] && !X().rdocs[arg.doc].del) openDoc(arg.doc);
  else if (P.doc && P.playing) renderPlayer(); else paintLib();
});
LW.radio = { source: (p, fn) => { SOURCES[p] = fn; },
  // generic synced storage (IndexedDB here + your Supabase table lonewolf_radio): used by 💻 Code for project files
  store: { put: async (id, payload) => { await IDB.put(id, payload); return cloudPut(id, payload); }, get: async id => { let t = await IDB.get(id).catch(() => null); if (!t) { t = await cloudGet(id); if (t) await IDB.put(id, t).catch(() => {}); } return t; }, del: id => { IDB.del(id).catch(() => {}); cloudDel(id); }, get lastError() { return lastErr; } },
  parseDocx, parsePdf, parseMd, itemize, speakable, sections, addDoc, getText, load, ensureIntelDoc, open: openDoc, step, section,
  get state() { return { id: P.id, i: P.i, playing: P.playing, n: P.items.length, line: P.items[P.i] ? P.items[P.i].t : '', title: P.doc ? P.doc.title : '' }; },
  play, pause, playSection: async (id, key) => { if (!await load(id)) return; const s = secs().map[key]; play(s ? s.i0 : 0); },
  get rate() { return pref().rate || 1; }, setRate: r => { pref().rate = r; pref().t = Date.now(); LW.save(); if (P.playing) play(); } };
}

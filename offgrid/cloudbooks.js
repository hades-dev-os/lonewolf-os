// LONEWOLF OS · Cloud books (v4.4): upload a PDF once, every signed-in device gets it.
// Files go to a PRIVATE Supabase Storage bucket, inside a folder named after your user id.
// Only you can read them (row-level policies below). Uses the anon key + your login, never the service key.
{
const $ = s => document.querySelector(s), O = LW.ops, X = () => O.X(), esc = s => LW.esc(s);
const BUCKET = 'lonewolf-books';
const SQL = `-- LONEWOLF cloud books: run once in Supabase → SQL Editor
insert into storage.buckets (id, name, public, file_size_limit)
values ('lonewolf-books', 'lonewolf-books', false, 52428800)
on conflict (id) do nothing;

create policy "lw books read own" on storage.objects for select to authenticated
  using (bucket_id = 'lonewolf-books' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "lw books add own" on storage.objects for insert to authenticated
  with check (bucket_id = 'lonewolf-books' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "lw books change own" on storage.objects for update to authenticated
  using (bucket_id = 'lonewolf-books' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "lw books remove own" on storage.objects for delete to authenticated
  using (bucket_id = 'lonewolf-books' and (storage.foldername(name))[1] = auth.uid()::text);`;
let busy = false, needSetup = false;
const stat = html => { const el = $('#cbStat'); if (el) el.innerHTML = html || ''; };
async function client() {
  if (!(LW.sync && LW.sync.on())) return null;
  const c = await LW.sync.client(); if (!c) return null;
  const { data } = await c.auth.getSession(); if (!data || !data.session) return null;
  return { c, uid: data.session.user.id };
}
const path = (uid, id) => `${uid}/${id}.pdf`;
function setupBox(msg) {
  needSetup = true;
  stat(`<div class="cbsetup"><b>☁ One-time setup for cloud books</b><p class="mut">${esc(msg)}<br>Supabase → <b>SQL Editor</b> → New query → paste → <b>Run</b>. Then reopen Read.</p><div class="cpbox"><pre id="cbSql">${esc(SQL)}</pre><button class="btn sm" id="cbCp">📋 Copy</button></div></div>`);
  const b = $('#cbCp'); if (b) b.onclick = () => navigator.clipboard.writeText(SQL).then(() => { b.textContent = '✓ Copied'; });
}
async function up(id) {
  const k = await client(); if (!k) return false;
  const b = X().books[id]; if (!b || b.del) return false;
  const buf = await LW.bookStore.BookDB.get('pdf', id); if (!buf) return false;
  const mb = (buf.byteLength / 1048576).toFixed(1);
  if (buf.byteLength > 50 * 1048576) { stat(`<p class="mut">“${esc(b.title)}” is ${mb} MB, over the free 50 MB limit, so it stays on this device.</p>`); return false; }
  stat(`<p class="mut cbrun">☁ Uploading “${esc(b.title)}” (${mb} MB)…</p>`);
  const { error } = await k.c.storage.from(BUCKET).upload(path(k.uid, id), new Blob([buf], { type: 'application/pdf' }), { upsert: true, contentType: 'application/pdf' });
  if (error) { if (/bucket|not found|policy|row-level|security|unauthorized|403|404/i.test(error.message || '')) setupBox('Cloud storage is not set up yet (' + (error.message || 'error') + ').'); else stat(`<p class="mut" style="color:var(--red)">☁ Upload failed: ${esc(error.message || String(error))}</p>`); return false; }
  b.cloud = 1; b.t = Date.now(); LW.save(true); stat(`<p class="mut">☁ “${esc(b.title)}” is now on all your devices.</p>`); return true;
}
async function down(id) {
  const k = await client(); if (!k) { LW.toast('Turn on sync first (Rig → Sync)', true); return false; }
  const b = X().books[id]; if (!b) return false;
  stat(`<p class="mut cbrun">☁ Downloading “${esc(b.title)}”…</p>`);
  const { data, error } = await k.c.storage.from(BUCKET).download(path(k.uid, id));
  if (error || !data) { if (/bucket|policy|security/i.test((error && error.message) || '')) setupBox('Cloud storage is not set up yet.'); else stat(`<p class="mut" style="color:var(--red)">☁ Download failed${error ? ': ' + esc(error.message) : ''}. The device that added it may not have uploaded it yet.</p>`); return false; }
  const buf = await data.arrayBuffer();
  await LW.bookStore.BookDB.put('pdf', id, buf);
  try { const lib = await LW.bookStore.pdfLib(), doc = await lib.getDocument({ data: buf.slice(0) }).promise, c = await LW.bookStore.renderThumb(doc, 1); if (c) await LW.bookStore.BookDB.put('cover', id, c); } catch (e) {}
  stat(`<p class="mut">☁ “${esc(b.title)}” downloaded.</p>`); return true;
}
// when Read opens: fetch books this device is missing, upload books only this device has
async function auto(list, has) {
  if (busy || needSetup) return; busy = true;
  try {
    const k = await client(); if (!k) { stat('<p class="mut">☁ Cloud books: turn on sync (Rig → Sync) to share books across devices.</p>'); return; }
    // is the private bucket there? (answers "did I run the setup SQL?")
    const probe = await k.c.storage.from(BUCKET).list(k.uid, { limit: 1 });
    if (probe.error) { setupBox('Cloud books are not set up yet (' + (probe.error.message || 'no bucket') + ').'); return; }
    stat('<p class="mut cbready">☁ Cloud books ready: every book you add here appears on all your devices.</p>');
    let changed = false;
    for (const b of list.filter(b => b.kind === 'pdf' && !has[b.id] && b.cloud)) { if (await down(b.id)) changed = true; }
    for (const b of list.filter(b => b.kind === 'pdf' && has[b.id] && !b.cloud)) { if (!(await up(b.id))) break; changed = true; }
    if (changed && O.onOp('library')) O.PAGES.library.r($('#opBody'));
  } finally { busy = false; }
}
document.addEventListener('click', async e => { const b = e.target.closest('[data-bcloud]'); if (!b) return; b.disabled = true; b.textContent = '☁ Downloading…'; if (await down(b.dataset.bcloud) && O.onOp('library')) O.PAGES.library.r($('#opBody')); else { b.disabled = false; b.textContent = '☁ Try again'; } });
// removing a book removes its cloud copy too
document.addEventListener('click', async e => { const d = e.target.closest('[data-bdel]'); if (!d || d.dataset.arm !== '1') return; const id = d.dataset.bdel; setTimeout(async () => { const b = X().books[id]; if (b && b.del) { const k = await client(); if (k) k.c.storage.from(BUCKET).remove([path(k.uid, id)]).catch(() => {}); } }, 50); }, true);
LW.cloudBooks = { up, down, auto, SQL };
}

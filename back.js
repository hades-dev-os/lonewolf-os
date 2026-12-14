// LONEWOLF OS · phone back button: close what's on top, then retrace your pages, then "press again to exit"
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const NAV = [];            // pages you visited, newest last
  let restoring = false, armed = 0, guarded = false, rearm = null;
  const sideOG = () => { try { const s = localStorage.getItem('lw-side'); return s === 'og' || (s !== 'uni' && document.documentElement.classList.contains('og')); } catch (e) { return false; } };
  const here = () => { const v = (location.hash || '#').slice(1).split('?')[0] || 'home', O = window.LW && LW.ops, cur = O && O.CUR; return v === 'op' && cur ? { v, op: cur.id, arg: cur.arg, shop: cur.id === 'shop' && LW.shop ? LW.shop.current() : null } : { v }; };
  const same = (a, b) => a && b && a.v === b.v && a.op === b.op && a.arg === b.arg && a.shop === b.shop;
  const ogHome = () => (window.LW && LW.ogHome ? LW.ogHome() : 'oghome');
  const atRoot = h => sideOG() ? (h.v === 'op' && h.op === ogHome()) : h.v === 'home';
  function guard() { if (guarded) return; try { history.pushState({ lwg: 1 }, '', location.href); guarded = true; } catch (e) {} }
  // called by the app on every page change
  window.LWNAV = () => { if (restoring) return; const h = here(); if (!same(NAV[NAV.length - 1], h)) { NAV.push(h); if (NAV.length > 40) NAV.shift(); } armed = 0; guard(); };
  function restore(h) {
    restoring = true;
    try { if (h.v === 'op') { if (h.op === 'shop' && LW.shop) LW.shop.open(h.shop || null); else LW.ops.open(h.op, h.arg); } else LW.go(h.v); }
    finally { setTimeout(() => { restoring = false; }, 0); }
  }
  const press = el => { if (!el) return false; el.click(); return true; };
  // the layers, top first. Each returns true if it closed something.
  const LAYERS = [
    () => { const m = $$('.hxmenu'); m.forEach(x => x.remove()); return m.length > 0; },
    () => { const ms = $$('.lkmodal'); if (!ms.length) return false; const m = ms[ms.length - 1];
      if (press(m.querySelector('[id$="No"],[id$="X"],[id$="Cancel"],[data-close],.lkx'))) { if (m.isConnected) m.remove(); return true; } m.remove(); return true; },
    () => { if (!$('.sprint')) return false; window.LW && LW.toast && LW.toast('Lock-in is running: use its own exit button'); return true; },
    () => { if (!$('.reader')) return false; dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return true; },
    () => { if (!$('.cview')) return false; LW.cerberus.closeView(); return true; },
    () => { if (!$('.cbquick,.cbfull')) return false; LW.cerberus.close(); return true; },
    () => { const s = $$('.ogsheet,.ddsheet,.ogbrief,.ogpurge,.oginfect'); if (!s.length) return false; const t = s[s.length - 1]; if (!press(t.querySelector('[id$="X"],[id$="No"],[data-close],.x'))) t.remove(); if (t.isConnected) t.remove(); return true; },
    () => { const h = $('#hand.on'); if (!h) return false; press($('#handX')) || h.classList.remove('on'); return true; },
    () => { const f = $('#flip.show'); if (!f) return false; f.classList.remove('show'); return true; },
    () => (window.LWBACK || []).some(fn => { try { return fn(); } catch (e) { return false; } })   // wheel zooms etc.
  ];
  addEventListener('popstate', () => {
    guarded = false; window.LWBACKING = Date.now();
    if (LAYERS.some(f => f())) return guard();
    const h = here();
    // drop the current page (and duplicates of it) from the trail, then go to the previous one
    while (NAV.length && same(NAV[NAV.length - 1], h)) NAV.pop();
    const prev = NAV[NAV.length - 1];
    if (prev && !atRoot(h)) { restore(prev); return guard(); }
    if (!atRoot(h)) { restore(sideOG() ? { v: 'op', op: ogHome() } : { v: 'home' }); return guard(); }
    // at Base with nothing open: first press warns, second press (within 2 s) exits
    if (Date.now() - armed < 2000) return;              // no guard left → the next back leaves the app
    armed = Date.now(); window.LW && LW.toast && LW.toast('Press back again to exit');
    clearTimeout(rearm); rearm = setTimeout(() => { if (!guarded) guard(); }, 2000);
  });
  addEventListener('load', () => setTimeout(() => { window.LWNAV(); }, 800));
})();

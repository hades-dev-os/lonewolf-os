// LONEWOLF OS · SIC PARVIS MAGNA (v6.0): the Wizard realm of OFF-GRID.
// OFF-GRID now has two worlds: ☣ HACKER (Base, Plan, Gym…) and 🜍 WIZARD (Hall, Grimoire, Apothecary, Artificer, Journal, Flora's Hollow).
// Recipes, ingredients and batches sync like everything else. Photos stay on the device (IndexedDB).
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const O = LW.ops, X = () => O.X(), esc = s => LW.esc(String(s == null ? '' : s)), sfx = n => O.sfx(n);
const local = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
const today = () => LW.today(), uid = () => O.uid(), clip = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;
const live = K => Object.entries(X()[K] || {}).filter(([, v]) => v && !v.del).map(([id, v]) => Object.assign({ id }, v));
const rec = id => { const r = X().wrec[id]; return r && !r.del ? r : null; };
const touch = r => { r.t = Date.now(); LW.save(); };
const rm = () => document.documentElement.classList.contains('rm');

// =====================================================================
// 1. REALM: ☣ HACKER ⇄ 🜍 WIZARD (per device, only inside OFF-GRID)
// =====================================================================
const REALMS = ['wiz', 'forge'];
const realm = () => { const r = local.get('lw-realm'); return REALMS.includes(r) ? r : 'hack'; };
const inOG = () => !!(LW.og && LW.og.side() === 'og');
LW.ogHome = () => ({ wiz: 'wizhome', forge: 'forgehome' })[realm()] || 'oghome';
function applyRealm() {
  const H = document.documentElement, r = inOG() ? realm() : 'hack';
  H.classList.toggle('wiz', r === 'wiz');
  H.classList.toggle('pit', r === 'forge');   // 'pit' as a class: .forge is already the UNI Forge page
  // the Forge *is* the Underworld: it borrows the look without touching your saved theme
  if (r === 'forge') { if (H.dataset.theme !== 'underworld') H.dataset.theme = 'underworld'; }
  else { const want = LW.theme && LW.theme.saved ? LW.theme.saved() : 'dedsec'; if (H.dataset.theme !== want) H.dataset.theme = want; }
  paintRealm(); tabs();
}
function setRealm(r, fx, then) {
  local.set('lw-realm', r); if (r !== 'hack' && LW.cerberus) { LW.cerberus.close(); LW.cerberus.closeView(); }
  const go = () => { applyRealm(); if (then) then(); else O.open(LW.ogHome()); };
  if (!fx || rm()) return go();
  if (r === 'forge' && LW.pit && LW.pit.bloodbath) return LW.pit.bloodbath(go);   // down into the pit
  spell(r === 'hack' && local.get('lw-realm-from') === 'forge' ? 'forge' : r, go);
}
// the switch animation: a golden rune circle (to wizard) or green static (back to hacker)
function spell(r, mid) {
  const c = document.createElement('canvas'); c.className = 'wzspell'; document.body.append(c);
  const W = c.width = innerWidth, H = c.height = innerHeight, x = c.getContext('2d'), cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
  const RUNES = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ', gold = r === 'wiz', t0 = performance.now(); let flipped = false;
  sfx(gold ? 'granted' : 'glitch');
  (function f(now) {
    const p = Math.min(1, (now - t0) / 1100); x.clearRect(0, 0, W, H);
    const a = p < .5 ? p * 2 : (1 - p) * 2;
    x.fillStyle = gold ? `rgba(20,12,4,${a * .92})` : `rgba(0,0,0,${a * .9})`; x.fillRect(0, 0, W, H);
    const rad = 40 + p * R; x.save(); x.translate(cx, cy); x.rotate(p * 2.4);
    x.strokeStyle = gold ? `rgba(226,180,92,${a})` : `rgba(57,255,20,${a})`; x.lineWidth = 2;
    [1, .82, .64].forEach(k => { x.beginPath(); x.arc(0, 0, rad * k, 0, 7); x.stroke(); });
    x.fillStyle = x.strokeStyle; x.font = `${Math.max(14, rad * .07)}px serif`; x.textAlign = 'center';
    for (let i = 0; i < 24; i++) { const ang = i / 24 * Math.PI * 2; x.save(); x.rotate(ang); x.fillText(RUNES[i], 0, -rad * .91); x.restore(); }
    for (let i = 0; i < 6; i++) { const ang = i / 6 * Math.PI * 2; x.beginPath(); x.moveTo(Math.cos(ang) * rad * .64, Math.sin(ang) * rad * .64); x.lineTo(Math.cos(ang + 2.09) * rad * .64, Math.sin(ang + 2.09) * rad * .64); x.stroke(); }
    x.restore();
    if (p > .5 && !flipped) { flipped = true; mid(); }
    if (p < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}
function paintRealm() {
  if (!$('#floraBtn') && $('#sideBtn')) { $('#sideBtn').insertAdjacentHTML('afterend', '<button class="florabtn" id="floraBtn" title="Flora (Ctrl+Space)"><svg viewBox="0 0 24 24"><path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/></svg><b>FLORA</b></button>'); $('#floraBtn').onclick = () => flora(); }
  let b = $('#realmBtn'); const sw = $('#sideBtn');
  if (!b && sw) { sw.insertAdjacentHTML('afterend', '<button class="realmsw" id="realmBtn" title="Switch realm: \u2623 Hacker \u21c4 \u{1F70D} Wizard"><i class="h">\u2623</i><i class="w">\u{1F70D}</i></button>'); b = $('#realmBtn'); b.onclick = () => setRealm(realm() === 'wiz' ? 'hack' : 'wiz', true); }
  if (b) { b.classList.toggle('wiz', realm() === 'wiz'); b.hidden = realm() === 'forge'; }
  let f = $('#forgeBtn');
  if (!f && sw) { (b || sw).insertAdjacentHTML('afterend', '<button class="forgebtn" id="forgeBtn" title="The Forge of the Underworld (gym)"><svg viewBox="0 0 24 24"><path d="M3 20h8M7 20V9M7 9 4 6l5-3 3 3-2 3zM13 7h7l1 4-4 2-4-2z"/><path d="M14 13l2 7"/></svg><b>FORGE</b></button>'); f = $('#forgeBtn'); f.onclick = () => { local.set('lw-realm-from', realm()); setRealm(realm() === 'forge' ? 'hack' : 'forge', true); }; }
  if (f) f.classList.toggle('on', realm() === 'forge');
}
const ICON = {
  hall: '<svg viewBox="0 0 24 24"><path d="M5 10h14l-1.5 8a3 3 0 0 1-3 2.5h-5A3 3 0 0 1 6.5 18z"/><path d="M4 10h16M9 7c0-2 2-2 2-4M14 7c0-1.5 1.5-1.5 1.5-3"/></svg>',
  book: '<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11M12 7l1 2 2 .3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1L9 9.3l2-.3z"/></svg>',
  jar: '<svg viewBox="0 0 24 24"><path d="M8 3h8v3H8zM7 6h10l1 3v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9z"/><path d="M6 13h12"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></svg>',
  quill: '<svg viewBox="0 0 24 24"><path d="M20 3C11 4 6 10 5 20M20 3c0 6-4 11-11 12M9 15l-3 0"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z"/><path d="M16 4l.5 1.5L18 6l-1.5.5L16 8l-.5-1.5L14 6l1.5-.5z"/></svg>',
  plan: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'
};
const WZTABS = [['wizhome', ICON.moon, 'Flora', 'her hollow · home'], ['grimoire', ICON.book, 'Grimoire', 'recipes · lore'], ['apoth', ICON.jar, 'Apothecary', 'ingredient shelf'],
  ['journal', ICON.quill, 'Journal', 'batches · ratings'], ['plan', ICON.plan, 'Plan', 'shared to-do']];
const TABOF = { wrec: 'grimoire', flora: 'wizhome' };
function tabs() {
  const r = $('.rail'); if (!r) return;
  if (!r.querySelector('.wzt')) { const anchor = r.querySelector('.tab[data-v="rig"]') || r.lastElementChild; anchor.insertAdjacentHTML('beforebegin', WZTABS.map(([k, ic, n, s]) => `<button class="tab wzt" data-wz="${k}">${ic}<span>${n}<small>${s}</small></span></button>`).join('')); }
  const cur = O.CUR && $('#v-op.on') ? (TABOF[O.CUR.id] || O.CUR.id) : '';
  $$('.rail .wzt').forEach(b => b.classList.toggle('on', b.dataset.wz === cur));
}
document.addEventListener('click', e => { const b = e.target.closest('.rail .wzt'); if (b) { O.open(b.dataset.wz); sfx('click'); setTimeout(tabs, 30); } });
setInterval(() => { if (!$('#realmBtn')) paintRealm(); const want = inOG() && realm() === 'wiz'; if (document.documentElement.classList.contains('wiz') !== want) applyRealm(); if (want) tabs(); }, 1200);
LW.on('ready', () => { applyRealm(); const ob = $('#opBody'); if (ob) new MutationObserver(() => setTimeout(tabs, 20)).observe(ob, { childList: true }); });

// =====================================================================
// 2. DATA + SEEDS (fixed ids, so two devices never seed twice)
// =====================================================================
const KINDS = { potion: '⚗', elixir: '🜄', tonic: '🍵', salve: '🜃', device: '⚙', ritual: '🕯', other: '✦' };
const STAT = { idea: 'Idea', brewing: 'On the fire', perfected: 'Perfected' };
const CATS = { kitchen: 'Kitchen', garden: 'Garden', pharmacy: 'Pharmacy', hardware: 'Hardware', other: 'Other' };
const STOCK = { have: 'Have', low: 'Low', out: 'Out', unk: '?' };
const ING_SEED = [
  ['black-tea', 'Black tea bags', 'kitchen', 'Caffeine for focus, and lowers how hard training feels. Gives Black Blood its dark base.', 'Home · any supermarket'],
  ['coffee', 'Coffee', 'kitchen', 'Stronger caffeine source than tea. Use one or the other, not both.', 'Home · supermarket'],
  ['beetroot', 'Beetroot', 'kitchen', 'Natural nitrates: helps muscles use oxygen, so you last longer. Blood-red colour.', 'Market · supermarket'],
  ['ginger', 'Fresh ginger', 'kitchen', 'Eases muscle soreness when taken regularly; warming taste.', 'Home · market'],
  ['honey', 'Honey', 'kitchen', 'Quick fuel and sweetness.', 'Home'],
  ['salt', 'Salt', 'kitchen', 'Replaces what you sweat out. Also the base of the Silverbane wash.', 'Home'],
  ['lime', 'Lime / lemon', 'kitchen', 'Fresh taste, vitamin C.', 'Home · market'],
  ['turmeric', 'Turmeric', 'kitchen', 'Calming, anti-inflammatory spice. Works better with black pepper.', 'Home'],
  ['pepper', 'Black pepper', 'kitchen', 'Helps the body absorb turmeric.', 'Home'],
  ['mint', 'Fresh mint', 'garden', "Cool, fresh. The heart of Flora's Draught.", 'Garden · market'],
  ['sugar', 'Sugar', 'kitchen', 'Sweetness for the draught.', 'Home'],
  ['soda', 'Sparkling water', 'kitchen', 'The fizz.', 'Supermarket'],
  ['tulsi', 'Tulsi (holy basil)', 'garden', 'Traditional calming herb, brewed as tea.', 'Garden · market · herbal shop'],
  ['rosemary', 'Rosemary', 'garden', 'Sharp, clearing scent; also a tea herb.', 'Garden · market'],
  ['ashwagandha', 'Ashwagandha capsules', 'pharmacy', 'Studied for lowering everyday stress over weeks. Swallow as the label says, never vaporise.', 'Pharmacy (Himalaya)'],
  ['peppermint-oil', 'Peppermint essential oil', 'pharmacy', 'Strong cooling scent, to smell from a pad only. Never in a mist you breathe, never swallowed.', 'Pharmacy'],
  ['distilled', 'Distilled water', 'pharmacy', 'Pure water for the visual cold fog, leaves no residue on the piezo.', 'Pharmacy · hardware store'],
  ['saline', 'Saline 0.9%', 'pharmacy', 'Sterile wound rinse: the real Silverbane.', 'Pharmacy'],
  ['felt', 'Felt pad / cotton pad', 'hardware', 'Holds a drop of scent oil inside the charm.', 'Craft shop · home']
];
const R_SEED = {
  'seed-blackblood': { name: 'Black Blood', kind: 'elixir', status: 'idea',
    lore: 'Flora\'s battle elixir: sharpens instinct, dulls the pain of battle. Brewed with mandrake, fiend bone, black lotus and the drinker\'s own blood; it turns black as night.',
    real: 'A pre-training draught, 500 ml and about 10 kcal, carrying 120-140 mg of caffeine. The tea does the work; beetroot is colour only; ginger, lime and salt make it drinkable. Lean, and far cheaper than pharmacy pre-workout.',
    purpose: 'Focus and endurance on the way to the gym.',
    ings: [['250 ml', 'Hot water', 'for the steep'],
      ['3', 'Black tea bags', 'this is the caffeine, 120-140 mg'],
      ['3 thin slices', 'Raw beetroot', 'colour only, no need to blend'],
      ['1 tsp', 'Fresh ginger', 'grated'],
      ['½', 'Lime', 'juiced'],
      ['1 pinch', 'Salt', 'sodium for the session'],
      ['to taste', 'Zero-calorie sweetener', 'keeps it at ~10 kcal'],
      ['250 ml', 'Sparkling water', 'very cold, added last'],
      ['2 level tsp', 'Instant coffee', 'COFFEE VERSION ONLY: ~4 g, ~120 mg caffeine, instead of the tea bags — never both']],
    tools: ['Kettle', 'Fine strainer', 'Glass bottle'],
    steps: [['Steep the tea bags, beetroot slices and ginger together.', 300, '95 °C'],
      ['Strain it all out.', 0, ''],
      ['Stir in the lime, salt and sweetener.', 0, ''],
      ['Let it cool, then chill it in the fridge.', 0, 'cold'],
      ['Top up with the cold sparkling water as you leave the house.', 0, 'cold'],
      ['Drink it 30-45 minutes before the first heavy set.', 0, '']],
    notes: ['Coffee version: 2 level tsp instant coffee INSTEAD of the tea bags, never both. Skip the beetroot, and little or no lime.',
      'Storage: the base without sparkling water keeps 24 h in the fridge. For a whole week, freeze single bottles and thaw one in the fridge overnight.'],
    ward: 'One bottle a day — INSTEAD of a Monster, never on top of one. Nothing after 4 PM or it costs you sleep. Keep to 200 mg of caffeine at once and 400 mg across the whole day, counting coffee and energy drinks. Never caffeine powder or pills: the dose is far too easy to get wrong. Skip it and ask a doctor if you have a heart condition, high blood pressure, or you are on medication.' },
  'seed-ironhide': { name: 'Ironhide', kind: 'other', status: 'idea',
    lore: 'What the witcher eats after the contract is paid: plain, heavy, and enough to put the weight back on.',
    real: 'Roughly 110 g of protein for about 560 kcal, cooked with no oil. Chicken and egg whites carry it; the yogurt marinade keeps the breast from going dry.',
    purpose: 'Lean protein for two meals, built in one go.',
    ings: [['400 g', 'Chicken breast', 'raw weight'],
      ['3', 'Egg whites', 'stirred in at the end'],
      ['100 g', 'Greek yogurt', '0% fat, for the marinade'],
      ['½', 'Lime', 'juiced'],
      ['2 cloves', 'Garlic', 'crushed'],
      ['1 tsp', 'Paprika', ''],
      ['½ tsp', 'Salt', ''],
      ['to taste', 'Black pepper', '']],
    tools: ['Bowl', 'Non-stick pan', 'Two containers'],
    steps: [['Marinate the chicken in everything except the egg whites.', 1800, 'cold'],
      ['Cook it in a dry pan, no oil, until there is no pink left.', 600, '74 °C inside'],
      ['Stir the egg whites through until they set.', 0, ''],
      ['Split it across two containers, one meal each.', 0, '']],
    notes: ['About 110 g protein, 560 kcal for the whole batch.'],
    ward: 'Chicken must reach 74 °C in the middle with no pink showing — undercooked chicken is a real illness, not a small risk. Keeps 2 days in the fridge, no longer. Cool it before it goes in.' },
  'seed-silverbane': { name: 'Silverbane Wash', kind: 'salve', status: 'idea',
    lore: 'The Black Swordsman\'s cure: drunk and poured on wounds, it burns away the creeping chill of death.',
    real: 'Clean salt water (saline) is what medics actually pour on small wounds. Pharmacy saline is best; the home brew is boiled salt water.',
    purpose: 'Cleaning small cuts and grazes.',
    ings: [['500 ml', 'Distilled water', 'or tap water'], ['1 tsp', 'Salt', '≈ 5 g, plain'], ['or 1 bottle', 'Saline 0.9%', 'ready-made from the pharmacy']],
    tools: ['Pot with lid', 'Clean jar with lid'],
    steps: [['Boil the water with the salt.', 300, '100 °C'], ['Cover and let it cool to room temperature.', 1800, ''], ['Pour into the clean jar. Label with today\'s date.', 0, ''], ['Rinse the cut with it, pat dry, cover with a plaster.', 0, '']],
    ward: 'Minor cuts and grazes only. Deep, gaping, dirty, animal-bite or still-bleeding wounds need a doctor. Throw the home brew away after 24 hours.' },
  'seed-silverdraught': { name: 'Silverbane Draught', kind: 'tonic', status: 'idea',
    lore: 'The drinkable half of Silverbane, taken after the hunt.',
    real: 'A warm recovery drink: ginger and turmeric (with pepper) ease soreness, honey refuels, warm liquid rehydrates.',
    purpose: 'After training or a long day.',
    ings: [['1 cup', 'Distilled water', 'or any clean water, hot'], ['1 tsp', 'Fresh ginger', 'sliced'], ['½ tsp', 'Turmeric', ''], ['1 pinch', 'Black pepper', ''], ['1 tsp', 'Honey', ''], ['½', 'Lime / lemon', '']],
    tools: ['Kettle', 'Mug', 'Strainer'],
    steps: [['Pour the hot water over ginger, turmeric and pepper.', 300, '90 °C'], ['Strain. Add honey and lime once it cools a little.', 0, '']],
    ward: 'Go easy on turmeric if you take blood thinners. Not hot enough to scald: let it cool before drinking.' },
  'seed-flora': { name: "Flora's Draught", kind: 'potion', status: 'idea',
    lore: 'Flora conjures it with a flick of her wand: white rum, a hint of mint, lime juice, water and a little sugar. The Struggler\'s favourite.',
    real: 'The same drink without the rum: a virgin mojito.',
    purpose: 'A reward after a good day.',
    ings: [['8', 'Fresh mint', 'leaves'], ['½', 'Lime / lemon', 'cut in wedges'], ['2 tsp', 'Sugar', ''], ['1 cup', 'Sparkling water', 'cold'], ['', 'Ice', '']],
    tools: ['Tall glass', 'Spoon or muddler'],
    steps: [['Press mint, lime and sugar together in the glass.', 30, ''], ['Fill with ice, top with sparkling water, stir.', 0, 'cold']],
    ward: 'Sugar: keep it a treat.' },
  'seed-aegis': { name: 'Aegis Mist (anti-fear)', kind: 'device', status: 'idea',
    lore: 'Your Red Hood-style tactical countermeasure: a pocket cold-fog module that calms the wearer in high-stress moments. Documented in SIC PARVIS MAGNA.',
    real: 'Keeps the look and the calm, in three layers:\n1. BREATH RUNE: an LED pulses a slow breathing rhythm (in 4 s, hold 4 s, out 6 s). Long exhales really do slow the heart rate; this is the real anti-fear core.\n2. COLD FOG: your desk-diffuser module (113 kHz piezo disc on a wet cotton wick, own micro-USB power) shakes DISTILLED WATER into a cold mist (tiny droplets, not a gas). A relay soldered across its button \"presses\" it for the ESP: a burst at the start and a puff on every breath out, aimed away from your face.\n3. SCENT CHARM (optional): one drop of peppermint oil on felt in a vented capsule on your collar, away from the fog. Smelled, never misted.\nThe herbs move to a ritual tea you drink beforehand (tulsi + rosemary); the ashwagandha capsule is swallowed as the label says.',
    purpose: 'Staying calm under pressure: breath control, cold-fog cue, ritual.',
    ings: [['1 vial', 'Distilled water', 'the ONLY thing in the atomizer, fresh each time'], ['1', 'Felt pad / cotton pad', 'scent charm (optional)'], ['1 drop', 'Peppermint essential oil', 'on the felt only'], ['2 tsp', 'Tulsi (holy basil)', 'ritual tea'], ['1 sprig', 'Rosemary', 'ritual tea'], ['as label', 'Ashwagandha capsules', 'swallowed, never in the mist']],
    tools: ['ESP8266 NodeMCU', 'LED (breath rune) + 150–220 Ω resistor', 'Push button', '1-channel 5V relay (optocoupler)', 'Desk-diffuser module (113 kHz disc + board, micro-USB)', 'Vial + 100% cotton wick', '2 thin wires + soldering iron', '2-port USB power bank'],
    steps: [['Ritual tea: steep tulsi and rosemary in hot water, strain, drink it calmly.', 300, '95 °C'], ['Open the diffuser case. Find its button and the two pads it bridges (a multimeter in continuity mode beeps when the button is pressed).', 0, ''], ['Solder a thin wire to each pad. Lead them out of the case.', 0, ''], ['Breadboard (Cerberus ⚡ chip): LED D6 → resistor → LED → GND, button D7 → GND, relay IN → D5, relay VCC → VIN rail, relay GND → GND.', 0, ''], ['Screw the two diffuser wires into the relay: one in COM, one in NO (either way round).', 0, ''], ['Power bank port 1 → NodeMCU. Port 2 → diffuser micro-USB. Diffuser light OFF.', 0, ''], ['Fill the vial with fresh distilled water and let the wick soak.', 120, ''], ['Upload the Aegis code (Code tab). Press the Aegis button: 1 click = fog on, 2 clicks = fog off.', 0, ''], ['Test 5 slow breaths with the light and the fog.', 90, ''], ['Afterwards: empty the vial, let the wick and disc dry.', 0, '']],

    ward: 'Only distilled water ever goes in the vial: no oils, tea or extracts (oil mist and fine powder inflame the lungs, and tea grows bacteria that the mist carries straight in). Fog aimed away from your face. Never run the disc dry (it overheats and cracks). Empty and dry after every use. Ask a doctor first if you have asthma. Ashwagandha: follow the label; not with thyroid, sedative or blood-pressure medicine, or with liver problems.',
    query: 'aegis mist' }
};
function seed() {
  const W = (X().wiz ||= { t: 0 }), now = Date.now();
  // v2: Aegis Mist gets its real circuit (fan + breath LED, fixed pins) instead of the generic motor design
  if (W.seeded >= 1 && (W.v || 0) < 2) { const a = X().wrec['seed-aegis'];
    if (a && !a.del) { a.query = 'aegis mist'; a.t = now; a.tools = R_SEED['seed-aegis'].tools.slice(); if (a.dev) Object.values(X().circuits || {}).forEach(c => { if (c && !c.del && c.build === a.dev && !(c.q && c.q.preset)) { const q = LW.circuit.parse('aegis mist'); Object.assign(c, { q: Object.assign(q, { text: 'aegis mist' }), text: 'aegis mist', name: 'Aegis Mist circuit', board: 'esp8266', bread: 'half', power: 'battery', system: 0, t: now }); } }); }
    W.v = 2; W.t = now; LW.save(); }
  // v3: Aegis Mist moves from fan to piezo atomizer (+ relay). Refresh the card's build parts, and every saved Aegis circuit.
  if (W.seeded >= 1 && (W.v || 0) < 3) { const a = X().wrec['seed-aegis'], S = R_SEED['seed-aegis'];
    if (a && !a.del) { Object.assign(a, { real: S.real, purpose: S.purpose, tools: S.tools.slice(), ward: S.ward, ings: S.ings.map(([q, n, note]) => ({ q, n, note })), steps: S.steps.map(([x, sec, temp]) => ({ x, sec, temp })), t: now }); }
    Object.values(X().circuits || {}).forEach(c => { if (c && !c.del && c.q && c.q.preset === 'aegis') { c.q = Object.assign(LW.circuit.parse('aegis mist'), { text: 'aegis mist' }); c.power = 'usb'; c.t = now; } });
    W.v = 3; W.t = now; LW.save(); }
  // v4: Aegis uses your desk-diffuser module, pressed by the relay (button pads), on its own micro-USB power
  if (W.seeded >= 1 && (W.v || 0) < 4) { const a = X().wrec['seed-aegis'], S = R_SEED['seed-aegis'];
    if (a && !a.del) { Object.assign(a, { real: S.real, tools: S.tools.slice(), steps: S.steps.map(([x, sec, temp]) => ({ x, sec, temp })), t: now }); (a.notes ||= []).push({ t: now, text: '**Desk-diffuser version:** the relay is soldered across the diffuser\'s own button (1 click = on, 2 clicks = off). The diffuser keeps its micro-USB power.' }); }
    Object.values(X().circuits || {}).forEach(c => { if (c && !c.del && c.q && c.q.preset === 'aegis') { c.q = Object.assign(LW.circuit.parse('aegis mist'), { text: 'aegis mist' }); c.power = 'usb'; c.t = now; } });
    W.v = 4; W.t = now; LW.save(); }
  // v5: Black Blood gets the version actually worked out (500 ml, coffee swap, storage, caffeine ceilings), and Ironhide joins it
  if (W.seeded >= 1 && (W.v || 0) < 5) {
    const bb = X().wrec['seed-blackblood'], S = R_SEED['seed-blackblood'];
    if (bb && !bb.del) Object.assign(bb, { real: S.real, purpose: S.purpose, ward: S.ward, tools: S.tools.slice(),
      ings: S.ings.map(([q, n, note]) => ({ q, n, note })), steps: S.steps.map(([x, sec, temp]) => ({ x, sec, temp })),
      notes: (bb.notes || []).concat(S.notes || []), t: now });
    if (!X().wrec['seed-ironhide']) { const I = R_SEED['seed-ironhide'];
      X().wrec['seed-ironhide'] = Object.assign({}, I, { ings: I.ings.map(([q, n, note]) => ({ q, n, note })),
        steps: I.steps.map(([x, sec, temp]) => ({ x, sec, temp })), t: now }); }
    W.v = 5; W.t = now; LW.save(); }
  if (W.seeded >= 1) return;
  ING_SEED.forEach(([id, name, cat, purpose, where]) => { const k = 'seed-' + id; if (!X().wing[k]) X().wing[k] = { name, cat, purpose, where, stock: 'unk', t: now }; });
  Object.entries(R_SEED).forEach(([id, r]) => { if (X().wrec[id]) return; X().wrec[id] = Object.assign({}, r, { ings: r.ings.map(([q, n, note]) => ({ q, n, note })), steps: r.steps.map(([x, sec, temp]) => ({ x, sec, temp })), notes: (r.notes || []).slice(), made: now, t: now }); });
  W.seeded = 1; W.v = 5; W.t = now; LW.save();
}
LW.on('ready', () => setTimeout(seed, 2500));
addEventListener('lw-synced', () => setTimeout(seed, 300));

const words = s => String(s || '').toLowerCase().split(/[^a-z0-9%.]+/).filter(w => w.length > 2 && !['the', 'and', 'bags', 'fresh', 'pad', 'water'].includes(w));
const ingByName = n => { n = String(n || '').toLowerCase().trim(); if (!n) return null; const all = live('wing');
  return all.find(i => i.name.toLowerCase() === n) || all.find(i => i.name.toLowerCase().includes(n) || n.includes(i.name.toLowerCase()))
    || all.find(i => { const a = words(i.name), b = words(n); return a.length && b.length && b.some(w => a.some(x => x.startsWith(w) || w.startsWith(x))); }); };
const batchesOf = id => live('wbat').filter(b => b.rec === id).sort((a, b) => (b.made || b.t) - (a.made || a.t));

// ranks: earned by brewing
const RANKS = [['Apprentice', 0], ['Adept', 3], ['Alchemist', 10], ['Master Alchemist', 25], ['Archmage', 50]];
function rank() {
  const n = live('wbat').length, perf = live('wrec').filter(r => r.status === 'perfected').length, score = n + perf * 2;
  let i = 0; RANKS.forEach(([, need], k) => { if (score >= need) i = k; });
  const next = RANKS[i + 1]; return { name: RANKS[i][0], i, score, n, perf, next: next ? next[0] : null, pct: next ? (score - RANKS[i][1]) / (next[1] - RANKS[i][1]) : 1, need: next ? next[1] - score : 0 };
}

// photos: local only
const IDB = (() => { let db; const open = () => db ? Promise.resolve(db) : new Promise((res, rej) => { const r = indexedDB.open('lw-wiz', 1); r.onupgradeneeded = () => r.result.createObjectStore('img'); r.onsuccess = () => res(db = r.result); r.onerror = () => rej(r.error); });
  const tx = (m, f) => open().then(d => new Promise((res, rej) => { const t = d.transaction('img', m), q = f(t.objectStore('img')); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }));
  return { put: (k, v) => tx('readwrite', s => s.put(v, k)), get: k => tx('readonly', s => s.get(k)), del: k => tx('readwrite', s => s.delete(k)) }; })();
const shrink = file => new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, 900 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = img.width * s; c.height = img.height * s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL('image/jpeg', .78)); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
const fmt = s => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60), r = s % 60; return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}:${String(r).padStart(2, '0')}`; };
const stars = n => '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(0, 5 - n) + '</i>';

// =====================================================================
// 3. FLORA'S HOLLOW is the home of the Wizard (see section 9). Shared bits:
// =====================================================================
const SAYINGS = ['Small beginnings, great things.', 'Measure twice, brew once.', 'Write down what you changed, or you changed nothing.', 'The best potions are the ones you can make again.', 'Respect the dose. Respect the flame.', 'Every master was an apprentice who kept a journal.'];
// a bubbling cauldron with rising sparks (stops when you leave the page)
function cauldron(c, r) {
  if (!c) return; const x = c.getContext('2d'); let W, H; const fit = () => { const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = b.width; H = b.height; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }; fit();
  const col = r && r.kind === 'device' ? [120, 200, 255] : r && r.name && /black/i.test(r.name) ? [150, 20, 40] : [120, 220, 110];
  const P = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), v: .2 + Math.random() * .6, s: 1 + Math.random() * 2.5 })), B = Array.from({ length: 7 }, () => ({ x: Math.random(), p: Math.random() }));
  let t0 = performance.now();
  (function f(now) {
    if (!c.isConnected) return; if (document.hidden) return requestAnimationFrame(f);
    const t = (now - t0) / 1000; if (c.clientWidth !== W) fit(); x.clearRect(0, 0, W, H);
    const rw = Math.min(W * .32, H * .36, 150), rh = rw * .78, cx = W / 2, cy = H - rh - 34;
    // glow
    const g = x.createRadialGradient(cx, cy - rh * .3, 5, cx, cy - rh * .3, rw * 1.8); g.addColorStop(0, `rgba(${col},.35)`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // fire
    for (let i = 0; i < 9; i++) { const fx = cx - rw * .6 + i * rw * .15, fh = 16 + Math.sin(t * 9 + i * 2) * 7 + (rm() ? 0 : Math.random() * 6); x.fillStyle = `rgba(255,${120 + i * 8},40,.55)`; x.beginPath(); x.moveTo(fx - 8, cy + rh * .75); x.quadraticCurveTo(fx, cy + rh * .75 - fh * 2, fx + 8, cy + rh * .75); x.fill(); }
    // pot
    x.fillStyle = '#17110b'; x.strokeStyle = '#c9a14e'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx, cy, rw, rh, 0, 0.05, Math.PI - .05); x.fill(); x.stroke();
    x.beginPath(); x.ellipse(cx, cy - 2, rw * 1.04, rw * .2, 0, 0, Math.PI * 2); x.fillStyle = `rgb(${col.map(v => v * .55 | 0)})`; x.fill(); x.stroke();
    // bubbles on the surface
    B.forEach(b => { b.p += .012; if (b.p > 1) { b.p = 0; b.x = Math.random(); } const bx = cx + (b.x - .5) * rw * 1.6, by = cy - 2 - Math.sin(b.p * Math.PI) * 6, br = 2 + b.p * 7; x.strokeStyle = `rgba(${col},${1 - b.p})`; x.beginPath(); x.arc(bx, by, br, Math.PI, 0); x.stroke(); });
    // sparks
    P.forEach(p => { p.y -= p.v * .006; if (p.y < 0) { p.y = 1; p.x = Math.random(); } const px = cx + (p.x - .5) * rw * 1.4 + Math.sin(t * 2 + p.x * 9) * 10, py = (cy - 10) * p.y; x.fillStyle = `rgba(240,200,110,${p.y})`; x.beginPath(); x.arc(px, py, p.s * p.y, 0, 7); x.fill(); });
    if (!rm()) requestAnimationFrame(f);
  })(t0);
}

// =====================================================================
// 4. GRIMOIRE + RECIPE CARD
// =====================================================================
let GF = { k: 'all', q: '' };
O.page('grimoire', 'Grimoire', 'Every creation: the legend, the real version, how to make it, how to stay safe.', body => {
  const draw = () => {
    const list = live('wrec').filter(r => (GF.k === 'all' || r.kind === GF.k || r.status === GF.k) && (!GF.q || (r.name + ' ' + (r.lore || '') + ' ' + (r.real || '')).toLowerCase().includes(GF.q))).sort((a, b) => (b.status === 'brewing') - (a.status === 'brewing') || b.t - a.t);
    body.querySelector('#wzGl').innerHTML = list.length ? list.map(r => { const bs = batchesOf(r.id), best = Math.max(0, ...bs.map(b => b.rating || 0)); return `<button class="wzcard st-${r.status}" data-wzrec="${r.id}"><span class="wzsig">${KINDS[r.kind] || '✦'}</span><b>${esc(r.name)}</b><small>${esc(clip(r.purpose || r.real || '', 90))}</small><em>${esc(STAT[r.status] || '')}${bs.length ? ` · ${bs.length} batch${bs.length > 1 ? 'es' : ''} · <span class="wzst">${stars(best)}</span>` : ''}</em></button>`; }).join('') : '<p class="mut">No recipe matches.</p>';
  };
  body.innerHTML = `<div class="row2" style="flex-wrap:wrap;gap:8px"><input class="inp" id="wzGq" placeholder="Search the grimoire…" value="${esc(GF.q)}" style="flex:1;min-width:180px;margin:0"><button class="btn go" id="wzGn">＋ New recipe</button><button class="btn" id="wzGi">⇪ Import</button></div>
    <div class="chips" id="wzGk" style="margin:10px 0">${[['all', 'All'], ...Object.keys(KINDS).map(k => [k, KINDS[k] + ' ' + k]), ['brewing', '🔥 on the fire'], ['perfected', '✓ perfected']].map(([k, l]) => `<button class="chip${GF.k === k ? ' on' : ''}" data-k="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="wzcards" id="wzGl"></div>`;
  body.querySelector('#wzGq').oninput = e => { GF.q = e.target.value.toLowerCase().trim(); draw(); };
  body.querySelector('#wzGk').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; GF.k = b.dataset.k; body.querySelectorAll('#wzGk .chip').forEach(c => c.classList.toggle('on', c === b)); draw(); };
  body.querySelector('#wzGn').onclick = () => newRecipe();
  body.querySelector('#wzGi').onclick = () => O.open('wzimport');
  draw();
});
function newRecipe(pre) {
  const id = uid(); X().wrec[id] = Object.assign({ name: 'Untitled recipe', kind: 'potion', status: 'idea', lore: '', real: '', purpose: '', ings: [], tools: [], steps: [], ward: '', notes: [], made: Date.now(), t: Date.now() }, pre || {}); LW.save();
  O.open('wrec', id); if (!pre) setTimeout(() => editRecipe(id), 120); return id;
}
O.page('wrec', 'Recipe', '', (body, id) => {
  const r = rec(id); if (!r) { body.innerHTML = '<p class="mut">This recipe was deleted.</p>'; return; }
  $('#opTitle').textContent = r.name; $('#opSub').textContent = `${KINDS[r.kind] || '✦'} ${r.kind} · ${STAT[r.status] || ''}`;
  const bs = batchesOf(id), dev = r.dev && X().shop[r.dev] && !X().shop[r.dev].del ? Object.assign({ id: r.dev }, X().shop[r.dev]) : null;
  const circs = dev ? Object.entries(X().circuits || {}).filter(([, c]) => c && !c.del && c.build === dev.id) : [];
  const missing = (r.ings || []).filter(g => { const i = ingByName(g.n); return i && (i.stock === 'out' || i.stock === 'low'); });
  body.innerHTML = `<div class="wzpage">
    <div class="chips" id="wzSt">${Object.entries(STAT).map(([k, l]) => `<button class="chip${r.status === k ? ' on' : ''}" data-st="${k}">${k === 'brewing' ? '🔥 ' : k === 'perfected' ? '✓ ' : '✎ '}${l}</button>`).join('')}</div>
    ${r.lore ? `<blockquote class="wzlore"><span>THE LEGEND</span>${esc(r.lore)}</blockquote>` : ''}
    ${r.real ? `<div class="wzsec"><h4>THE REAL VERSION</h4><p class="wzpre">${esc(r.real)}</p></div>` : ''}
    ${r.purpose ? `<div class="wzsec"><h4>PURPOSE</h4><p>${esc(r.purpose)}</p></div>` : ''}
    <div class="wzcols">
      <div class="wzsec"><h4>INGREDIENTS</h4>${(r.ings || []).length ? `<ul class="wzings">${r.ings.map(g => { const i = ingByName(g.n); return `<li><b>${esc(g.q)}</b> ${esc(g.n)}${g.note ? ` <small>${esc(g.note)}</small>` : ''}${i ? ` <button class="wzdot s-${i.stock}" data-cyc="${i.id}" title="On your shelf: ${STOCK[i.stock]} (tap to change)">${STOCK[i.stock]}</button>` : ''}</li>`; }).join('')}</ul>` : '<p class="mut">None yet.</p>'}
        ${missing.length ? `<button class="btn sm" id="wzBuy">🛒 Add ${missing.length} missing to Plan</button>` : ''}</div>
      <div class="wzsec"><h4>APPARATUS</h4>${(r.tools || []).length ? `<ul class="wztools">${r.tools.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="mut">None listed.</p>'}</div>
    </div>
    <div class="wzsec"><h4>METHOD</h4>${(r.steps || []).length ? `<ol class="wzsteps">${r.steps.map(s => `<li>${esc(s.x)}${s.sec ? ` <span class="wztm">⏱ ${fmt(s.sec)}</span>` : ''}${s.temp ? ` <span class="wztp">🌡 ${esc(s.temp)}</span>` : ''}</li>`).join('')}</ol>` : '<p class="mut">No steps yet.</p>'}</div>
    ${r.ward ? `<div class="wzward"><h4>⚠ SAFETY WARD</h4><p>${esc(r.ward)}</p></div>` : ''}
    ${r.kind === 'device' || dev ? `<div class="wzsec wzdev"><h4>⚙ HARDWARE · OFF-GRID WORKSHOP</h4>${dev ? `<p>The electronics live in your Workshop build <b>${esc(dev.name)}</b> · ${esc(dev.stage || '')}${dev.next ? ' · next: ' + esc(dev.next) : ''} · ${circs.length} circuit${circs.length === 1 ? '' : 's'}.</p><div class="row2"><button class="btn sm go" id="wzCb">🐺 Design with Cerberus ☣</button><button class="btn sm" id="wzDevO">☣ Go to the build</button></div>` : `<p class="mut">The potion lives here; the hardware is built in the OFF-GRID Workshop, where Cerberus designs it.</p><button class="btn sm go" id="wzMkDev">⚙ Start the hardware build ☣</button>`}</div>` : ''}
    ${(r.notes || []).length ? `<div class="wzsec"><h4>FLORA'S NOTES</h4>${r.notes.slice().reverse().map((n, i) => `<div class="wznote"><small>${new Date(n.t).toLocaleDateString()}</small>${md(n.text)}<button class="btn sm" data-nrm="${r.notes.length - 1 - i}" title="Remove">✕</button></div>`).join('')}</div>` : ''}
    <div class="wzsec"><h4>BATCHES · ${bs.length}</h4>${bs.length ? bs.map(b => `<div class="wzbat"><b>#${b.n || 1}</b> <span class="wzst">${stars(b.rating || 0)}</span> <small>${esc(b.d || '')}</small>${b.perfect ? ' <em>✓ perfected</em>' : ''}${b.changed ? `<p>Changed: ${esc(b.changed)}</p>` : ''}${b.result ? `<p>${esc(b.result)}</p>` : ''}</div>`).join('') : '<p class="mut">Brew it once and the batch appears here.</p>'}</div>
    <div class="wzact"><button class="btn go" data-wzbrew="${id}">🜂 Begin ${r.kind === 'device' ? 'forging' : 'brewing'}</button>${missing.length ? `<button class="btn" id="wzBuy">🛒 What I need (${missing.length})</button>` : ''}<button class="btn" id="wzAsk">🌙 Ask Flora</button><button class="btn" id="wzPlan">📅 Plan a brew</button><button class="btn" id="wzEd">✎ Edit</button><button class="btn" id="wzDel">🗑</button></div></div>`;
  const q = s => body.querySelector(s);
  q('#wzSt').onclick = e => { const b = e.target.closest('[data-st]'); if (!b) return; r.status = b.dataset.st; touch(r); sfx(r.status === 'perfected' ? 'granted' : 'tick'); O.PAGES.wrec.r(body, id); };
  body.onclick = e => { const c = e.target.closest('[data-cyc]'); if (c) { const i = X().wing[c.dataset.cyc], order = ['have', 'low', 'out', 'unk']; i.stock = order[(order.indexOf(i.stock) + 1) % 4]; touch(i); O.PAGES.wrec.r(body, id); return; } const n = e.target.closest('[data-nrm]'); if (n) { r.notes.splice(+n.dataset.nrm, 1); touch(r); O.PAGES.wrec.r(body, id); } };
  if (q('#wzBuy')) q('#wzBuy').onclick = () => { LW.og.addTask({ title: 'Buy for ' + r.name + ': ' + missing.map(g => g.n).join(', '), side: 'og', tr: 'life', due: today() }); LW.toast('🛒 Added to today\'s Plan'); };
  q('#wzEd').onclick = () => editRecipe(id);
  q('#wzAsk').onclick = () => O.open('flora', id);
  const bb = q('#wzBuy'); if (bb) bb.onclick = () => buySheet(id);
  q('#wzPlan').onclick = () => { LW.og.addTask({ title: (r.kind === 'device' ? 'Forge: ' : 'Brew: ') + r.name, side: 'og', tr: 'life', due: LW.og.addDays(today(), 1) }); LW.toast('📅 On tomorrow\'s Plan'); };
  q('#wzDel').onclick = () => { if (q('#wzDel').dataset.arm !== '1') { q('#wzDel').dataset.arm = '1'; q('#wzDel').textContent = 'Delete?'; return; } X().wrec[id] = { del: 1, t: Date.now() }; LW.save(); LW.toast('Recipe deleted'); O.open('grimoire'); };
  if (q('#wzMkDev')) q('#wzMkDev').onclick = () => { r.dev = makeDevice(r.name); touch(r); toHack(() => LW.shop.open(r.dev)); };
  if (q('#wzCb')) q('#wzCb').onclick = () => designHardware(r);
  if (q('#wzDevO')) q('#wzDevO').onclick = () => toHack(() => LW.shop.open(dev.id));
});
// ---- crossing between the realms: potion (Wizard) ⇄ hardware (OFF-GRID Workshop + Cerberus)
function toHack(then) { if (realm() === 'hack') return then && then(); setRealm('hack', true, then); }
function toWiz(then) { if (!inOG()) LW.og.setSide('og'); if (realm() === 'wiz') return then && then(); setRealm('wiz', true, then); }
function designHardware(r) {
  toHack(() => {
    LW.shop.open(r.dev); LW.cerberus.project(r.dev);
    const cs = Object.entries(X().circuits || {}).filter(([, c]) => c && !c.del && c.build === r.dev).sort((a, b) => b[1].t - a[1].t);
    setTimeout(() => { if (cs.length) LW.cerberus.openCircuit(cs[0][0]); else if (r.query) { LW.cerberus.run('design ' + r.query); setTimeout(() => LW.cerberus.viewCurrent(), 200); } }, 450);
  });
}
const recipeOf = bid => live('wrec').find(r => r.dev === bid) || null;
// the box on a Workshop build page that links back to its potion
function buildBox(bid) {
  const r = recipeOf(bid); if (!r) return '';
  const bs = batchesOf(r.id);
  return `<div class="box wzlink"><h3>🜍 POTION · WIZARD</h3><p><b>${esc(r.name)}</b> · ${esc(STAT[r.status] || '')}${bs.length ? ` · ${bs.length} batch${bs.length > 1 ? 'es' : ''}` : ''}</p><p class="mut">${esc(clip(r.purpose || r.real || '', 120))}</p><button class="btn sm" data-wzgoto="${r.id}">🜍 Open the recipe in the Wizard</button></div>`;
}
document.addEventListener('click', e => { const g = e.target.closest('[data-wzgoto]'); if (g) toWiz(() => O.open('wrec', g.dataset.wzgoto)); });
function flora() { toWiz(() => { O.open('wizhome'); setTimeout(() => { const i = $('#fI'); if (i) i.focus(); }, 120); }); }

// tiny markdown for Flora's text: **bold**, bullets, line breaks
function md(t) { return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,3} (.+)$/gm, '<b>$1</b>').replace(/^\s*[-*•] (.+)$/gm, '• $1').replace(/\n/g, '<br>'); }
function makeDevice(name) { const id = LW.shop.make(name); X().shop[id].wiz = 1; X().shop[id].next = 'Design the electronics with Cerberus'; LW.save(); return id; }

// editor: simple lines, one per ingredient / step
function editRecipe(id) {
  const r = rec(id); if (!r) return;
  const ingTxt = (r.ings || []).map(g => [g.q, g.n, g.note].filter((v, i) => v || i < 2).join(' | ')).join('\n');
  const stepTxt = (r.steps || []).map(s => [s.x, s.sec ? fmt(s.sec) : '', s.temp || ''].join(' | ').replace(/( \| )+$/, '')).join('\n');
  const m = document.createElement('div'); m.className = 'lkmodal wzed'; m.style.zIndex = 130;
  m.innerHTML = `<div class="lkbox"><h3>✎ ${esc(r.name)}</h3>
    <label>Name<input class="inp" id="eN" value="${esc(r.name)}" maxlength="80"></label>
    <div class="chips" id="eK">${Object.keys(KINDS).map(k => `<button class="chip${r.kind === k ? ' on' : ''}" data-k="${k}">${KINDS[k]} ${k}</button>`).join('')}</div>
    <label>The legend (story version)<textarea class="inp" id="eL" rows="3">${esc(r.lore || '')}</textarea></label>
    <label>The real version<textarea class="inp" id="eR" rows="3">${esc(r.real || '')}</textarea></label>
    <label>Purpose<input class="inp" id="eP" value="${esc(r.purpose || '')}"></label>
    <label>Ingredients <small>one per line: amount | name | note</small><textarea class="inp mono" id="eI" rows="5" placeholder="1 cup | Black tea bags | 2 bags">${esc(ingTxt)}</textarea></label>
    <label>Apparatus <small>one per line</small><textarea class="inp mono" id="eT" rows="3">${esc((r.tools || []).join('\n'))}</textarea></label>
    <label>Method <small>one step per line: what to do | time | temperature</small><textarea class="inp mono" id="eS" rows="5" placeholder="Steep the tea | 4:00 | 95 °C">${esc(stepTxt)}</textarea></label>
    <label>⚠ Safety ward<textarea class="inp" id="eW" rows="3">${esc(r.ward || '')}</textarea></label>
    <div class="row2"><span class="sp"></span><button class="btn" id="eNo">Cancel</button><button class="btn go" id="eOk">Save</button></div></div>`;
  document.body.append(m); const q = s => m.querySelector(s); let kind = r.kind;
  q('#eK').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; kind = b.dataset.k; q('#eK').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); };
  m.onclick = e => { if (e.target === m || e.target.id === 'eNo') m.remove(); };
  const secs = t => { t = String(t || '').trim(); if (!t) return 0; let mm; if ((mm = t.match(/^(\d+):(\d{1,2})$/))) return +mm[1] * 60 + +mm[2]; if ((mm = t.match(/^(\d+(?:\.\d+)?)\s*(h|hr|hours?)$/i))) return Math.round(+mm[1] * 3600); if ((mm = t.match(/^(\d+(?:\.\d+)?)\s*(s|sec|seconds?)$/i))) return Math.round(+mm[1]); if ((mm = t.match(/^(\d+(?:\.\d+)?)\s*(m|min|minutes?)?$/i))) return Math.round(+mm[1] * 60); return 0; };
  q('#eOk').onclick = () => {
    const cur = rec(id); if (!cur) { m.remove(); return; }
    Object.assign(cur, { name: q('#eN').value.trim() || 'Untitled recipe', kind, lore: q('#eL').value.trim(), real: q('#eR').value.trim(), purpose: q('#eP').value.trim(), ward: q('#eW').value.trim(),
      ings: q('#eI').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return p.length === 1 ? { q: '', n: p[0], note: '' } : { q: p[0], n: p[1] || '', note: p.slice(2).join(' | ') }; }),
      tools: q('#eT').value.split('\n').map(l => l.trim()).filter(Boolean),
      steps: q('#eS').value.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const p = l.split('|').map(x => x.trim()); return { x: p[0], sec: secs(p[1]), temp: p[2] || '' }; }) });
    touch(cur); m.remove(); sfx('granted'); if (O.onOp('wrec')) O.PAGES.wrec.r($('#opBody > div'), id);
  };
  setTimeout(() => q('#eN').select(), 40);
}

// =====================================================================
// 5. BREWING MODE (full screen: gather → steps with timers → seal the batch)
// =====================================================================
let BREW = null;
function brew(id) {
  const r = rec(id); if (!r) return; if (BREW) closeBrew(true);
  const el = document.createElement('div'); el.className = 'brew'; document.body.append(el);
  BREW = { id, el, i: -1, left: 0, run: false, end: 0, done: {}, lock: null };
  try { navigator.wakeLock && navigator.wakeLock.request('screen').then(l => { if (BREW) BREW.lock = l; }).catch(() => {}); } catch (e) {}
  sfx('granted'); paintBrew();
  BREW.tick = setInterval(tickBrew, 250);
}
function paintBrew() {
  const B = BREW; if (!B) return; const r = rec(B.id); if (!r) return closeBrew(true); const steps = r.steps || [], n = steps.length;
  let inner;
  if (B.i === -1) inner = `<h2>Gather</h2><p class="mut">Tick what's on the table. ${r.kind === 'device' ? 'Parts and tools too.' : ''}</p><ul class="bgather">${[...(r.ings || []).map(g => ({ t: `${g.q} ${g.n}`.trim(), s: g.note, i: ingByName(g.n) })), ...(r.tools || []).map(t => ({ t, s: 'apparatus' }))].map((g, k) => `<li><label><input type="checkbox" data-g="${k}"${B.done['g' + k] ? ' checked' : ''}> <span>${esc(g.t)}</span>${g.s ? ` <small>${esc(g.s)}</small>` : ''}${g.i && g.i.stock === 'out' ? ' <em>out of stock</em>' : g.i && g.i.stock === 'low' ? ' <em>low</em>' : ''}</label></li>`).join('')}</ul>${r.ward ? `<div class="wzward"><h4>⚠ READ THE WARD FIRST</h4><p>${esc(r.ward)}</p></div>` : ''}`;
  else if (B.i < n) { const s = steps[B.i]; inner = `<small class="bstep">STEP ${B.i + 1} OF ${n}</small><h2 class="btxt">${esc(s.x)}</h2>${s.temp ? `<p class="btemp">🌡 ${esc(s.temp)}</p>` : ''}${s.sec ? `<div class="btimer${B.left <= 0 && B.started ? ' over' : ''}"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="bp" cx="60" cy="60" r="52" style="stroke-dashoffset:${(1 - (B.left / s.sec || 0)) * 327}"/></svg><b id="bT">${fmt(B.left)}</b></div><div class="row2 bctl"><button class="btn go" id="bGo">${B.run ? '⏸ Pause' : B.started ? '▶ Resume' : '▶ Start timer'}</button><button class="btn" id="bAdd">+30 s</button><button class="btn" id="bRst">↺</button></div>` : ''}`; }
  else inner = `<h2>Seal the batch</h2><p class="mut">Batch #${batchesOf(B.id).length + 1} of ${esc(r.name)}. Write it down, or it didn't happen.</p>
    <div class="bstars" id="bS">${[1, 2, 3, 4, 5].map(k => `<button data-s="${k}" class="${(B.rate || 0) >= k ? 'on' : ''}">★</button>`).join('')}</div>
    <label>What did you change this time?<input class="inp" id="bC" value="${esc(B.changed || '')}" placeholder="e.g. 3 min steep instead of 4"></label>
    <label>Result: taste, effect, how it felt<textarea class="inp" id="bR" rows="3">${esc(B.result || '')}</textarea></label>
    <label class="row2"><input type="checkbox" id="bP"${B.perfect ? ' checked' : ''}> ✓ This is the one: mark the recipe perfected</label>
    <label class="bph">📷 Photo (stays on this device)<input type="file" accept="image/*" capture="environment" id="bF"></label>
    <button class="btn go" id="bSave" style="width:100%;margin-top:10px">🜍 Seal batch</button>`;
  B.el.innerHTML = `<div class="bhead"><b>${KINDS[r.kind] || '✦'} ${esc(r.name)}</b><span class="sp"></span><button class="btn sm" id="bX">✕</button></div>
    <div class="bdots">${['g', ...steps.map((_, k) => k), 'seal'].map((k, j) => `<i class="${j - 1 === B.i ? 'on' : j - 1 < B.i ? 'ok' : ''}"></i>`).join('')}</div>
    <div class="bbody">${inner}</div>
    ${B.i <= n - 1 || B.i === -1 ? `<div class="bnav"><button class="btn" id="bPrev"${B.i === -1 ? ' disabled' : ''}>◂ Back</button><button class="btn go" id="bNext">${B.i === -1 ? 'Begin ▸' : B.i === n - 1 ? 'Finish ▸' : 'Next step ▸'}</button></div>` : `<div class="bnav"><button class="btn" id="bPrev">◂ Back</button></div>`}`;
  const q = s => B.el.querySelector(s);
  q('#bX').onclick = () => closeBrew();
  if (q('#bPrev')) q('#bPrev').onclick = () => go(-1);
  if (q('#bNext')) q('#bNext').onclick = () => go(1);
  B.el.querySelectorAll('[data-g]').forEach(c => c.onchange = () => { B.done['g' + c.dataset.g] = c.checked; });
  if (q('#bGo')) q('#bGo').onclick = () => { if (B.run) { B.left = Math.max(0, (B.end - Date.now()) / 1000); B.run = false; } else { if (B.left <= 0) B.left = steps[B.i].sec; B.end = Date.now() + B.left * 1000; B.run = true; B.started = true; B.rang = false; } paintBrew(); };
  if (q('#bAdd')) q('#bAdd').onclick = () => { B.left += 30; if (B.run) B.end += 30000; B.rang = false; paintBrew(); };
  if (q('#bRst')) q('#bRst').onclick = () => { B.run = false; B.started = false; B.left = steps[B.i].sec; B.rang = false; paintBrew(); };
  if (q('#bS')) q('#bS').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; keep(); B.rate = +b.dataset.s; paintBrew(); };
  if (q('#bF')) q('#bF').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { B.photo = await shrink(f); LW.toast('📷 Photo added'); } catch (er) { LW.toast('Could not read that photo', true); } };
  if (q('#bSave')) q('#bSave').onclick = () => sealBatch();
  function keep() { if (q('#bC')) { B.changed = q('#bC').value; B.result = q('#bR').value; B.perfect = q('#bP').checked; } }
  function go(d) { keep(); const n2 = steps.length; B.i = Math.max(-1, Math.min(n2, B.i + d)); B.run = false; B.started = false; B.rang = false; B.left = B.i >= 0 && B.i < n2 ? steps[B.i].sec || 0 : 0; sfx('tick'); paintBrew(); }
}
function tickBrew() {
  const B = BREW; if (!B || !B.run) return; const left = Math.max(0, (B.end - Date.now()) / 1000); B.left = left;
  const t = B.el.querySelector('#bT'), r = rec(B.id), s = r && r.steps[B.i]; if (t) t.textContent = fmt(left);
  const p = B.el.querySelector('.bp'); if (p && s) p.style.strokeDashoffset = (1 - left / s.sec) * 327;
  if (left <= 0 && !B.rang) { B.rang = true; B.run = false; sfx('granted'); try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 600]); } catch (e) {} LW.toast('⏱ Time! ' + (s ? clip(s.x, 50) : '')); bell(); paintBrew(); }
}
function bell() { try { const a = new (window.AudioContext || window.webkitAudioContext)(); [0, .35, .7].forEach(d => { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 880; o.type = 'sine'; g.gain.setValueAtTime(.0001, a.currentTime + d); g.gain.exponentialRampToValueAtTime(.4, a.currentTime + d + .02); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d + .3); o.connect(g).connect(a.destination); o.start(a.currentTime + d); o.stop(a.currentTime + d + .32); }); setTimeout(() => a.close(), 1500); } catch (e) {} }
async function sealBatch() {
  const B = BREW, r = rec(B.id); if (!r) return;
  const q = s => B.el.querySelector(s); B.changed = q('#bC').value.trim(); B.result = q('#bR').value.trim(); B.perfect = q('#bP').checked;
  if (!B.rate) return LW.toast('Give it a rating first (1–5 ★)');
  const before = rank().name, id = uid();
  X().wbat[id] = { rec: B.id, n: batchesOf(B.id).length + 1, d: today(), rating: B.rate, changed: B.changed, result: B.result, perfect: B.perfect ? 1 : 0, photo: B.photo ? 1 : 0, made: Date.now(), t: Date.now() };
  if (B.perfect) r.status = 'perfected'; else if (r.status === 'idea') r.status = 'brewing';
  touch(r); if (r.dev && LW.shop) LW.shop.touch(r.dev);
  if (B.photo) { try { await IDB.put(id, B.photo); } catch (e) {} }
  closeBrew(true); const after = rank().name;
  if (after !== before) { sfx('granted'); LW.toast(`🜍 New rank: ${after}`); } else LW.toast('🜍 Batch sealed in the Field journal');
  if (O.onOp('wrec')) O.PAGES.wrec.r($('#opBody > div'), B.id); else O.open('wrec', B.id);
}
function closeBrew(force) {
  const B = BREW; if (!B) return;
  if (!force && (B.run || B.i >= 0)) { if (B.armX !== 1) { B.armX = 1; LW.toast(B.run ? 'Timer running. Tap ✕ again to stop brewing.' : 'Tap ✕ again to leave (this batch won\'t be saved).'); setTimeout(() => { if (BREW) BREW.armX = 0; }, 2500); return; } }
  clearInterval(B.tick); try { B.lock && B.lock.release(); } catch (e) {} B.el.remove(); BREW = null;
}
(window.LWBACK ||= []).unshift(() => { if (!BREW) return false; closeBrew(); return true; });
document.addEventListener('click', e => { const b = e.target.closest('[data-wzbrew]'); if (b) return brew(b.dataset.wzbrew); const r = e.target.closest('[data-wzrec]'); if (r) return O.open('wrec', r.dataset.wzrec); const g = e.target.closest('[data-wzgo]'); if (g) O.open(g.dataset.wzgo); });

// =====================================================================
// 6. APOTHECARY (ingredient shelf)
// =====================================================================
let AF = 'all';

// =====================================================================
// SHOPPING LIST: what is low or out, and which brew each thing is for.
// Either the whole shelf, or just the one you are about to make.
// =====================================================================
const SHORT = i => i.stock === 'out' || i.stock === 'low';
const UNK = i => i.stock === 'unk';

// every short ingredient, filed under the first brew that wants it
function buyGroups(includeUnk) {
  const want = i => SHORT(i) || (includeUnk && UNK(i));
  const recs = live('wrec').sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  const seen = {}, groups = [];
  recs.forEach(r => {
    const rows = [];
    (r.ings || []).forEach(g => {
      const i = ingByName(g.n); if (!i || !want(i)) return;
      if (seen[i.id]) { seen[i.id].also.push(r.name); return; }
      const row = { ing: i, q: g.q || '', also: [] };
      seen[i.id] = row; rows.push(row);
    });
    if (rows.length) groups.push({ title: r.name, rows });
  });
  const loose = live('wing').filter(i => want(i) && !seen[i.id]).map(i => ({ ing: i, q: '', also: [] }));
  if (loose.length) groups.push({ title: 'Not in any recipe', rows: loose });
  return groups;
}
// just the one brew, quantities included
function buyForRecipe(id, includeUnk) {
  const r = rec(id); if (!r) return [];
  const want = i => SHORT(i) || (includeUnk && UNK(i));
  return [{ title: r.name, rows: (r.ings || []).map(g => { const i = ingByName(g.n); return i && want(i) ? { ing: i, q: g.q || '', also: [] } : null; }).filter(Boolean) }];
}
function buyText(groups, head) {
  const pad = (s, n) => (s + ' '.repeat(n)).slice(0, n);
  const L = ['LONEWOLF · SHOPPING LIST', head, ''];
  if (!groups.some(g => g.rows.length)) L.push('Nothing is low or out. The shelf is full.');
  groups.forEach(g => {
    if (!g.rows.length) return;
    L.push('— ' + String(g.title).toUpperCase() + ' —');
    g.rows.forEach(({ ing, q, also }) => {
      L.push('  [ ] ' + pad(ing.name, 26) + pad(q, 14) + pad(ing.stock === 'out' ? 'OUT' : ing.stock === 'low' ? 'low' : '?', 6)
        + (ing.where ? '· ' + ing.where : '')
        + (also.length ? '  (also for ' + also.join(', ') + ')' : ''));
    });
    L.push('');
  });
  return L.join('\n').trim() + '\n';
}
// 19 taps is friction; this makes it 19 fast ones, auto-advancing
function stockSweep() {
  const todo = live('wing').filter(i => i.stock === 'unk');
  if (!todo.length) return LW.toast('Every jar is already checked');
  let i = 0;
  const m = document.createElement('div'); m.className = 'lkmodal wzsweep'; m.style.zIndex = 130;
  document.body.append(m);
  const draw = () => {
    if (i >= todo.length) { LW.save(); m.remove(); LW.toast(`Shelf checked · ${todo.length} jars`); if (O.onOp('apoth')) O.open('apoth'); return; }
    const ing = todo[i];
    m.innerHTML = `<div class="lkbox swbox"><small class="swn">${i + 1} / ${todo.length}</small>
      <h3>${esc(ing.name)}</h3>${ing.where ? `<p class="mut">${esc(ing.where)}</p>` : ''}
      <div class="swrow"><button class="btn go" data-sw="have">HAVE IT</button>
        <button class="btn" data-sw="low">RUNNING LOW</button>
        <button class="btn" data-sw="out">OUT</button></div>
      <div class="row2" style="margin-top:10px"><button class="btn sm" data-sw="skip">skip</button><span class="sp"></span><button class="btn sm" id="swX">stop</button></div></div>`;
    m.querySelector('#swX').onclick = () => { LW.save(); m.remove(); if (O.onOp('apoth')) O.open('apoth'); };
    m.querySelectorAll('[data-sw]').forEach(b => b.onclick = () => {
      if (b.dataset.sw !== 'skip') { X().wing[ing.id].stock = b.dataset.sw; X().wing[ing.id].t = Date.now(); }
      i++; try { sfx('tick'); } catch (e) {} draw();
    });
  };
  draw();
}
function buySheet(forId) {
  const m = document.createElement('div'); m.className = 'lkmodal wzbuy'; m.style.zIndex = 130;
  const recs = live('wrec').filter(r => (r.ings || []).length).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  m.innerHTML = `<div class="lkbox"><h3>🛒 Shopping list</h3>
    <label class="bsel">For<select class="sel" id="bsWhat">
      <option value="">everything that is low or out</option>
      ${recs.map(r => `<option value="${esc(r.id)}"${r.id === forId ? ' selected' : ''}>just ${esc(r.name)}</option>`).join('')}
    </select></label>
    <label class="bchk"><input type="checkbox" id="bsUnk"> also include ingredients you have never checked</label>
    <pre class="bsout" id="bsOut"></pre>
    <div class="row2" style="flex-wrap:wrap;gap:8px"><button class="btn go" id="bsCopy">📋 Copy</button>
      <button class="btn" id="bsDl">⤓ Download</button><span class="sp"></span><button class="btn" id="bsX">Close</button></div></div>`;
  document.body.append(m);
  const q = x => m.querySelector(x);
  const build = () => {
    const id = q('#bsWhat').value, unk = q('#bsUnk').checked;
    const groups = id ? buyForRecipe(id, unk) : buyGroups(unk);
    const head = (id ? (rec(id) || {}).name + ' · ' : '') + LW.og.nice(today());
    const txt = buyText(groups, head);
    q('#bsOut').textContent = txt; m._txt = txt;
    q('#bsDl').dataset.name = 'shopping-list' + (id ? '-' + String((rec(id) || {}).name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-') : '') + '.txt';
  };
  q('#bsWhat').onchange = build; q('#bsUnk').onchange = build; build();
  q('#bsX').onclick = () => m.remove();
  m.onclick = e => { if (e.target === m) m.remove(); };
  q('#bsCopy').onclick = async () => {
    try { await navigator.clipboard.writeText(m._txt); LW.toast('Copied — paste it anywhere'); }
    catch (e) { const t = q('#bsOut'); const r = document.createRange(); r.selectNodeContents(t);
      const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); LW.toast('Selected — press copy'); }
  };
  q('#bsDl').onclick = () => {
    const b = new Blob([m._txt], { type: 'text/plain' }), u = URL.createObjectURL(b);
    const a = document.createElement('a'); a.href = u; a.download = q('#bsDl').dataset.name;
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
    LW.toast('Saved');
  };
}

O.page('apoth', 'Apothecary', 'Your shelf: what you have, what it does, where to get it. Tap a stock button to change it.', body => {
  const used = n => live('wrec').filter(r => (r.ings || []).some(g => { const i = ingByName(g.n); return i && i.name === n; })).map(r => r.name);
  const draw = () => {
    const list = live('wing').filter(i => AF === 'all' || i.stock === AF || i.cat === AF).sort((a, b) => a.name.localeCompare(b.name));
    body.querySelector('#apL').innerHTML = list.length ? list.map(i => { const u = used(i.name); return `<div class="wzing"><div><b>${esc(i.name)}</b> <small class="wzcat">${esc(CATS[i.cat] || i.cat || '')}</small><p>${esc(i.purpose || '')}</p><small>${i.where ? '📍 ' + esc(i.where) : ''}${u.length ? ' · used in ' + esc(u.join(', ')) : ''}</small></div>
      <div class="wzstock">${['have', 'low', 'out'].map(s => `<button class="s-${s}${i.stock === s ? ' on' : ''}" data-ist="${i.id}" data-s="${s}">${STOCK[s]}</button>`).join('')}<button class="btn sm" data-ied="${i.id}" title="Edit">✎</button></div></div>`; }).join('') : '<p class="mut">Nothing here.</p>';
  };
  const short = live('wing').filter(i => i.stock === 'out' || i.stock === 'low');
  const unk = live('wing').filter(i => i.stock === 'unk').length;
  body.innerHTML = `<div class="row2" style="flex-wrap:wrap;gap:8px"><button class="btn go" id="apN">＋ Add ingredient</button>${unk ? `<button class="btn go" id="apSweep">？ Check ${unk} jars</button>` : ''}<button class="btn" id="apExp">🛒 Shopping list</button>${short.length ? `<button class="btn" id="apBuy">→ Plan (${short.length})</button>` : ''}</div>
    <div class="chips" id="apF" style="margin:10px 0">${[['all', 'All'], ['unk', '? unchecked'], ['have', 'Have'], ['low', 'Low'], ['out', 'Out'], ...Object.entries(CATS)].map(([k, l]) => `<button class="chip${AF === k ? ' on' : ''}" data-f="${k}">${esc(l)}</button>`).join('')}</div><div id="apL" class="wzings2"></div>`;
  body.querySelector('#apF').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; AF = b.dataset.f; body.querySelectorAll('#apF .chip').forEach(c => c.classList.toggle('on', c === b)); draw(); };
  body.querySelector('#apL').onclick = e => { const s = e.target.closest('[data-ist]'); if (s) { const i = X().wing[s.dataset.ist]; i.stock = s.dataset.s; touch(i); sfx('tick'); draw(); return; } const ed = e.target.closest('[data-ied]'); if (ed) editIng(ed.dataset.ied); };
  body.querySelector('#apN').onclick = () => editIng(null);
  body.querySelector('#apExp').onclick = buySheet;
  const sw = body.querySelector('#apSweep'); if (sw) sw.onclick = stockSweep;
  if (body.querySelector('#apBuy')) body.querySelector('#apBuy').onclick = () => { LW.og.addTask({ title: 'Apothecary run: ' + short.map(i => i.name).join(', '), side: 'og', tr: 'life', due: today() }); LW.toast('🛒 Added to today\'s Plan'); };
  draw();
});
function editIng(id) {
  const i = id ? X().wing[id] : { name: '', cat: 'kitchen', purpose: '', where: '', stock: 'have' };
  const m = document.createElement('div'); m.className = 'lkmodal wzed'; m.style.zIndex = 130;
  m.innerHTML = `<div class="lkbox"><h3>${id ? '✎ ' + esc(i.name) : '＋ New ingredient'}</h3><label>Name<input class="inp" id="iN" value="${esc(i.name)}"></label>
    <div class="chips" id="iC">${Object.entries(CATS).map(([k, l]) => `<button class="chip${i.cat === k ? ' on' : ''}" data-c="${k}">${l}</button>`).join('')}</div>
    <label>What it does (purpose)<textarea class="inp" id="iP" rows="2">${esc(i.purpose || '')}</textarea></label><label>Where to get it<input class="inp" id="iW" value="${esc(i.where || '')}" placeholder="Home · pharmacy · market…"></label>
    <div class="row2">${id ? '<button class="btn" id="iDel">🗑 Delete</button>' : ''}<span class="sp"></span><button class="btn" id="iNo">Cancel</button><button class="btn go" id="iOk">Save</button></div></div>`;
  document.body.append(m); const q = s => m.querySelector(s); let cat = i.cat;
  q('#iC').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; q('#iC').querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === b)); };
  m.onclick = e => { if (e.target === m || e.target.id === 'iNo') m.remove(); };
  q('#iOk').onclick = () => { const name = q('#iN').value.trim(); if (!name) return q('#iN').focus(); const k = id || uid(); X().wing[k] = Object.assign(X().wing[k] || { stock: 'have' }, { name, cat, purpose: q('#iP').value.trim(), where: q('#iW').value.trim(), t: Date.now() }); LW.save(); m.remove(); if (O.onOp('apoth')) O.PAGES.apoth.r($('#opBody > div')); };
  if (q('#iDel')) q('#iDel').onclick = () => { X().wing[id] = { del: 1, t: Date.now() }; LW.save(); m.remove(); if (O.onOp('apoth')) O.PAGES.apoth.r($('#opBody > div')); };
  setTimeout(() => q('#iN').focus(), 40);
}

// =====================================================================
// 8. FIELD JOURNAL (every batch, newest first)
// =====================================================================
let JF = 'all';
O.page('journal', 'Field journal', 'Every batch you brewed or forged: what you changed, how it came out. Photos stay on this device.', body => {
  const bats = live('wbat').filter(b => rec(b.rec) && (JF === 'all' || b.rec === JF)).sort((a, b) => (b.made || b.t) - (a.made || a.t));
  const recs = [...new Set(live('wbat').map(b => b.rec))].filter(rec), avg = bats.length ? (bats.reduce((s, b) => s + (b.rating || 0), 0) / bats.length).toFixed(1) : '–', R = rank();
  body.innerHTML = `<div class="wzstats"><div><b>${live('wbat').length}</b><small>batches</small></div><div><b>${R.perf}</b><small>perfected</small></div><div><b>${avg}</b><small>avg ★</small></div><div><b>${esc(R.name)}</b><small>rank</small></div></div>
    <div class="chips" id="jF" style="margin:10px 0"><button class="chip${JF === 'all' ? ' on' : ''}" data-f="all">All</button>${recs.map(id => `<button class="chip${JF === id ? ' on' : ''}" data-f="${id}">${esc(rec(id).name)}</button>`).join('')}</div>
    <div class="wzjour">${bats.length ? bats.map(b => `<div class="wzentry"><div class="wzph" data-ph="${b.id}">${b.photo ? '📷' : KINDS[rec(b.rec).kind] || '✦'}</div><div><b data-wzrec="${b.rec}">${esc(rec(b.rec).name)} · #${b.n || 1}</b> <span class="wzst">${stars(b.rating || 0)}</span> <small>${esc(LW.og.nice(b.d || today()))}</small>${b.perfect ? ' <em>✓ perfected</em>' : ''}${b.changed ? `<p><i>Changed:</i> ${esc(b.changed)}</p>` : ''}${b.result ? `<p>${esc(b.result)}</p>` : ''}</div><button class="btn sm" data-bdel="${b.id}" title="Delete">✕</button></div>`).join('') : '<p class="mut">No batches yet. Open a recipe and press 🜂 Begin brewing.</p>'}</div>`;
  body.querySelector('#jF').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; JF = b.dataset.f; O.PAGES.journal.r(body); };
  body.onclick = e => { const d = e.target.closest('[data-bdel]'); if (d) { if (d.dataset.arm !== '1') { d.dataset.arm = '1'; d.textContent = 'Delete?'; return; } X().wbat[d.dataset.bdel] = { del: 1, t: Date.now() }; LW.save(); IDB.del(d.dataset.bdel).catch(() => {}); O.PAGES.journal.r(body); } };
  body.querySelectorAll('[data-ph]').forEach(async el => { try { const img = await IDB.get(el.dataset.ph); if (img && el.isConnected) { el.innerHTML = `<img src="${img}" alt="">`; el.onclick = () => { const v = document.createElement('div'); v.className = 'lkmodal'; v.style.zIndex = 140; v.innerHTML = `<img src="${img}" style="max-width:94vw;max-height:88vh;border-radius:6px">`; v.onclick = () => v.remove(); document.body.append(v); }; } } catch (e) {} });
});

// =====================================================================
// 9. FLORA'S HOLLOW (the familiar: the witch from Fate's Reckoning, powered by your Gemini key)
// =====================================================================
const FLORA_RULES = `You are Flora, the old forest witch from Hades' novel "Fate's Reckoning": warm, wise, a little playful, you sometimes call him "my child" and you live in a hollow tree full of herbs. You are now his alchemy guide in SIC PARVIS MAGNA, the wizard side of his app.
Your craft: turning fantasy potions, elixirs and gadgets into REAL, SAFE versions he can make, and improving his recipes and devices (he builds electronics with ESP8266 boards, LEDs, motors, relays, piezo atomizers).
Hard rules, never broken even if asked:
- Only food-grade ingredients found at home, in a kitchen/garden, a supermarket or over the counter at a pharmacy, at normal culinary amounts or the dose printed on the label.
- Never toxic plants or substances (mandrake, wolfsbane, belladonna, datura, nightshade, foxglove…), never drugs, steroids, stimulant stacks, nothing injected, nothing above label doses.
- Nothing is to be inhaled as a mist or vapour except plain distilled water; essential oils are for smelling from a pad at a distance, never swallowed or atomised.
- Always name who should avoid it (heart conditions, pregnancy, medication interactions, allergies) and say "see a doctor" for real injuries or health problems.
- Be honest when the fantasy effect can't be real, then give the closest real effect and the science in one or two plain sentences.
Style: simple English, short. Use bullet points with amounts, times and temperatures for recipes. Under 220 words unless he asks for more. No preamble.`;
const FKEY = 'lw-flora';
const fload = () => { try { return JSON.parse(local.get(FKEY) || '[]'); } catch (e) { return []; } };
const fsave = a => local.set(FKEY, JSON.stringify(a.slice(-40)));
let FCTX = '';
// what Flora says when you walk in (no AI needed): she reacts to your shelf, your brews and the hour
function floraGreets() {
  const h = new Date().getHours(), fire = live('wrec').filter(r => r.status === 'brewing').sort((a, b) => b.t - a.t), out = live('wing').filter(i => i.stock === 'out'),
    bats = live('wbat').sort((a, b) => (b.made || b.t) - (a.made || a.t)), last = bats[0], lr = last && rec(last.rec), R = rank(), unk = live('wing').filter(i => i.stock === 'unk').length;
  if (h >= 23 || h < 5) return 'The moon is high, my child. Potions can wait for the sun; you cannot brew well without sleep.';
  if (last && lr && (last.rating || 0) <= 2 && last.d === today()) return `Batch #${last.n || 1} of ${lr.name} didn't please you. Change one thing, only one, and we'll try again.`;
  if (last && lr && (last.rating || 0) >= 4 && last.d === today()) return `${lr.name}, batch #${last.n || 1}: ${last.rating} stars! Write down what made it good before you forget.`;
  if (out.length) return `Your shelf is missing ${out.slice(0, 3).map(i => i.name.toLowerCase()).join(', ')}${out.length > 3 ? '…' : ''}. Even a witch can't brew from thin air.`;
  if (fire.length) { const r = fire[0], n = batchesOf(r.id).length; return `${r.name} is on the fire${n ? `, ${n} batch${n > 1 ? 'es' : ''} so far` : ''}. Shall we try batch #${n + 1}?`; }
  if (unk > 5) return `Come, tell me what's on your shelf: ${unk} jars still say "?" in the Apothecary.`;
  if (R.next && R.need <= 2) return `${R.need} more brew${R.need > 1 ? 's' : ''} and you'll be called ${R.next}. I can feel it in my old bones.`;
  return ['Come closer, my child. What shall we make today?', 'A story potion, or a real one? Tell me, and we\'ll find its true form.', 'The kettle is warm. What\'s on your mind?'][new Date().getDate() % 3];
}
function floraPage(body, arg) {
  if (arg && rec(arg)) FCTX = arg; if (FCTX && !rec(FCTX)) FCTX = '';
  const msgs = fload(), has = !!(LW.gemini && LW.gemini.key()), R = rank(), fire = live('wrec').filter(r => r.status === 'brewing').sort((a, b) => b.t - a.t), short = live('wing').filter(i => i.stock === 'out' || i.stock === 'low');
  const main = fire[0] || live('wrec').sort((a, b) => b.t - a.t)[0];
  body.innerHTML = `<div class="fhall"><canvas id="wzCaul"></canvas><div class="fhall-t"><small>${esc(SAYINGS[new Date().getDate() % SAYINGS.length])}</small>
      <div class="wzrank"><b>${esc(R.name)}</b><div class="wzbar"><i style="width:${Math.round(R.pct * 100)}%"></i></div><small>${R.n} batches · ${R.perf} perfected${R.next ? ` · ${R.need} more to <b>${esc(R.next)}</b>` : ''}</small></div>
      <div class="chips">${fire.map(r => `<button class="chip fire" data-wzrec="${r.id}">🔥 ${esc(r.name)}</button>`).join('')}${short.length ? `<button class="chip" data-wzgo="apoth">🫙 ${short.length} low/out</button>` : ''}</div>
      <div class="row2">${main ? `<button class="btn go sm" data-wzbrew="${main.id}">🜂 Brew ${esc(clip(main.name, 22))}</button>` : ''}<button class="btn sm" data-wzgo="grimoire">📜 Grimoire</button><button class="btn sm" id="wzNew">＋ New recipe</button></div></div></div>
    <div class="flora">
    <div class="fhead"><svg viewBox="0 0 64 64" class="fsig"><circle cx="32" cy="32" r="29"/><path d="M32 8c6 10 6 18 0 24-6-6-6-14 0-24zM14 44c10-4 26-4 36 0M20 52c8-3 16-3 24 0"/><circle cx="32" cy="32" r="3"/></svg>
      <div><b>Flora</b><small>${has ? 'Telepath · herbalist · keeper of the hollow' : 'Asleep: she needs your Gemini key (Rig → AI key)'}</small></div></div>
    <label class="fctx">About: <select class="sel" id="fC"><option value="">anything</option>${live('wrec').sort((a, b) => a.name.localeCompare(b.name)).map(r => `<option value="${r.id}"${FCTX === r.id ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select></label>
    <div class="flog" id="fL"><div class="fmsg f greet"><p>${esc(floraGreets())}</p></div>${msgs.map((m, i) => bubble(m, i)).join('')}</div>
    <div class="fquick">${['Make this recipe safer', 'Turn a story potion into a real one', 'What can I brew with my shelf?', 'Improve my device'].map(q => `<button class="chip" data-fq="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <form class="fform" id="fF"><textarea class="inp" id="fI" rows="2" placeholder="Ask Flora…"></textarea><button class="btn go">Ask</button></form>
    ${msgs.length ? '<button class="btn sm" id="fClr" style="margin-top:6px">Clear the conversation</button>' : ''}</div>`;
  const L = body.querySelector('#fL'); L.scrollTop = L.scrollHeight;
  body.querySelector('#fC').onchange = e => { FCTX = e.target.value; };
  body.querySelector('#fF').onsubmit = e => { e.preventDefault(); const v = body.querySelector('#fI').value.trim(); if (v) askFlora(v, body); };
  body.querySelector('#fI').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); body.querySelector('#fF').requestSubmit(); } };
  body.querySelector('.fquick').onclick = e => { const b = e.target.closest('[data-fq]'); if (b) askFlora(b.dataset.fq, body); };
  if (body.querySelector('#fClr')) body.querySelector('#fClr').onclick = () => { fsave([]); floraPage(body); };
  L.onclick = e => {
    const sv = e.target.closest('[data-fsave]'); if (sv) { const m = fload()[+sv.dataset.fsave], r = rec(FCTX); if (!m || !r) return LW.toast('Pick a recipe in "About" first'); (r.notes ||= []).push({ t: Date.now(), text: m.text }); touch(r); sv.textContent = '✓ Saved'; return; }
    const mk = e.target.closest('[data-fmake]'); if (mk) return makeCard(fload()[+mk.dataset.fmake], mk);
    const cp = e.target.closest('[data-fcopy]'); if (cp) { const q = body.querySelector('#fI').value.trim() || (fload().filter(m => m.who === 'u').pop() || {}).text || ''; LW.copyText(floraPrompt(q), 'Copied: paste it into Claude'); window.open('https://claude.ai/new', '_blank', 'noopener'); }
  };
  body.querySelector('#wzNew').onclick = () => newRecipe();
  cauldron(body.querySelector('#wzCaul'), main);
}
O.page('wizhome', "Flora's Hollow", 'Sic parvis magna. Flora, the witch from your story, keeps the hollow: ask her anything, she knows your recipes and your shelf.', floraPage);
O.page('flora', "Flora's Hollow", 'Sic parvis magna. Flora, the witch from your story, keeps the hollow: ask her anything, she knows your recipes and your shelf.', floraPage);
function bubble(m, i) { return m.who === 'u' ? `<div class="fmsg u"><p>${esc(m.text)}</p></div>` : `<div class="fmsg f${m.err ? ' err' : ''}"><div>${md(m.text)}</div>${m.err ? (m.nokey ? '<button class="btn sm" data-fcopy>📋 Copy for Claude instead</button>' : '') : `<div class="row2"><button class="btn sm" data-fsave="${i}">📜 Save to recipe</button><button class="btn sm" data-fmake="${i}">✨ Make a Grimoire card</button></div>`}</div>`; }
function shelfLine() { const have = live('wing').filter(i => i.stock === 'have').map(i => i.name); return have.length ? 'On his shelf right now: ' + have.join(', ') + '.' : ''; }
function recLine(r) { return r ? `The recipe he is asking about: ${JSON.stringify({ name: r.name, kind: r.kind, lore: r.lore, real: r.real, purpose: r.purpose, ingredients: (r.ings || []).map(g => `${g.q} ${g.n} ${g.note || ''}`.trim()), apparatus: r.tools, steps: (r.steps || []).map(s => s.x + (s.sec ? ` (${fmt(s.sec)})` : '') + (s.temp ? ` @${s.temp}` : '')), ward: r.ward, batches: batchesOf(r.id).slice(0, 3).map(b => ({ rating: b.rating, changed: b.changed, result: b.result })) })}` : ''; }
function floraPrompt(q) { const hist = fload().slice(-8).map(m => (m.who === 'u' ? 'Hades: ' : 'Flora: ') + m.text).join('\n'); return `${FLORA_RULES}\n\n${recLine(rec(FCTX))}\n${shelfLine()}\n\n${hist ? 'Conversation so far:\n' + hist + '\n\n' : ''}Hades: ${q}\nFlora:`; }
async function askFlora(q, body) {
  const msgs = fload(); msgs.push({ who: 'u', text: q, t: Date.now() }); fsave(msgs);
  const L = body.querySelector('#fL'); body.querySelector('#fI').value = '';
  L.insertAdjacentHTML('beforeend', `<div class="fmsg u"><p>${esc(q)}</p></div><div class="fmsg f think"><p>Flora stirs the cauldron…</p></div>`); L.scrollTop = L.scrollHeight;
  const t0 = Date.now();
  const tick = setInterval(() => {
    const th = L.querySelector('.fmsg.think p'); if (!th) return clearInterval(tick);
    const n = Math.round((Date.now() - t0) / 1000);
    th.textContent = n < 8 ? 'Flora stirs the cauldron…' : n < 25 ? `Flora stirs the cauldron… ${n}s` : `Still stirring… ${n}s · the mist is thick tonight`;
  }, 1000);
  let a;
  try { a = { who: 'f', text: (await LW.gemini.ask(floraPrompt(q))).trim(), t: Date.now() }; }
  catch (e) { const nokey = /no API key/i.test(e.message || ''); a = { who: 'f', err: 1, nokey, text: nokey ? 'I am asleep, my child: put your Gemini key in Rig (AI) and I will wake. Or copy the question to Claude.' : 'The mist is too thick (' + (e.message || e) + '). Try again in a moment.', t: Date.now() }; }
  clearInterval(tick);
  const all = fload(); all.push(a); fsave(all);
  // repaint whatever page we are on, so the bubble can never be left stirring
  if (O.onOp('flora') || O.onOp('wizhome')) floraPage(body);
  else { const th = L.querySelector('.fmsg.think'); if (th) { th.classList.remove('think'); th.innerHTML = `<p>${esc(a.text)}</p>`; } }
}
// ask Flora to turn an answer into a structured recipe card
async function makeCard(m, btn) {
  if (!m) return; btn.textContent = '✨ Writing…'; btn.disabled = true;
  const p = `${FLORA_RULES}\n\nTurn this into one recipe card. Reply ONLY with JSON: {"name":"","kind":"potion|elixir|tonic|salve|device|ritual|other","lore":"","real":"","purpose":"","ingredients":[{"q":"amount","n":"name","note":""}],"apparatus":[""],"steps":[{"x":"what to do","sec":0,"temp":""}],"ward":"safety notes"}. sec = timer seconds for that step (0 if none).\n\nText:\n${m.text}`;
  try {
    const j = JSON.parse((await LW.gemini.ask(p, true)).replace(/^```json|```$/g, ''));
    const id = newRecipe({ name: clip(j.name || 'New recipe', 80), kind: KINDS[j.kind] ? j.kind : 'potion', lore: j.lore || '', real: j.real || '', purpose: j.purpose || '', ward: j.ward || '',
      ings: (j.ingredients || []).map(g => ({ q: String(g.q || ''), n: String(g.n || ''), note: String(g.note || '') })).filter(g => g.n), tools: (j.apparatus || []).map(String).filter(Boolean),
      steps: (j.steps || []).map(s => ({ x: String(s.x || ''), sec: Math.max(0, Math.round(+s.sec || 0)), temp: String(s.temp || '') })).filter(s => s.x), notes: [{ t: Date.now(), text: m.text }] });
    LW.toast('✨ New card in the Grimoire'); return id;
  } catch (e) { btn.textContent = '✨ Make a Grimoire card'; btn.disabled = false; LW.toast('Flora could not write the card: ' + (e.message || e), true); }
}

// =====================================================================
// 10. CERBERUS in the wizard realm
// =====================================================================
const findRec = w => { w = w.toLowerCase().trim(); const all = live('wrec'); return all.find(r => r.name.toLowerCase() === w) || all.find(r => r.name.toLowerCase().includes(w) || w.includes(r.name.toLowerCase())); };
LW.cbWiz = (s, low) => {
  let m;
  if ((m = low.match(/^(?:brew|forge|make)\s+(?:the\s+|my\s+)?(.+)$/)) && findRec(m[1])) { const r = findRec(m[1]); toWiz(() => { O.open('wrec', r.id); brew(r.id); }); return `🜂 Off to the Wizard: brewing <b>${esc(r.name)}</b>.`; }
  if (/^(stock|shelf|what am i (out|low) of|shopping( list)?)$/.test(low)) { const s2 = live('wing').filter(i => i.stock === 'out' || i.stock === 'low'); return s2.length ? `🜍 Shelf: ${s2.map(i => `${i.stock === 'out' ? '🔴' : '🟠'} ${esc(i.name)}`).join(' · ')}<br><span class="mut">Say <span class="cbk">got</span> ginger when you buy it.</span>` : '🜍 Nothing is low or out on your shelf.'; }
  if ((m = low.match(/^(?:out of|need|no more|used up)\s+(.+)$/))) { const i = ingByName(m[1]); if (i) { X().wing[i.id].stock = 'out'; touch(X().wing[i.id]); return `🔴 Marked <b>${esc(i.name)}</b> as out.`; } }
  if ((m = low.match(/^(?:low on)\s+(.+)$/))) { const i = ingByName(m[1]); if (i) { X().wing[i.id].stock = 'low'; touch(X().wing[i.id]); return `🟠 <b>${esc(i.name)}</b> is low.`; } }
  if ((m = low.match(/^(?:got|bought|have|restocked)\s+(.+)$/))) { const i = ingByName(m[1]); if (i) { X().wing[i.id].stock = 'have'; touch(X().wing[i.id]); return `🟢 <b>${esc(i.name)}</b> is back on the shelf.`; } }
  if ((m = low.match(/^(?:recipe|grimoire|potion|elixir)\s+(.+)$/)) && findRec(m[1])) { const r = findRec(m[1]); toWiz(() => O.open('wrec', r.id)); return `📜 Off to the Wizard: <b>${esc(r.name)}</b>.`; }
  if ((m = s.match(/^(?:flora|ask flora)[,:]?\s+(.+)$/i))) { toWiz(() => { O.open('wizhome'); setTimeout(() => { const b = $('#opBody > div'); if (b && O.onOp('wizhome')) askFlora(m[1], b); }, 200); }); return '🌙 Off to Flora\'s hollow…'; }
  if (/^(rank|my rank|alchemy)$/.test(low)) { const R = rank(); return `🜍 <b>${esc(R.name)}</b>: ${R.n} batches, ${R.perf} perfected.${R.next ? ` ${R.need} more to ${esc(R.next)}.` : ''}`; }
  return null;
};

// =====================================================================
// IMPORT: read a page of text, a file or a photo and turn it into recipes.
// Nothing is written until you tick it. The parser copies the source's own
// words — it never writes safety advice of its own.
// =====================================================================
const IKIND = Object.keys(KINDS);   // the kinds the Grimoire already knows

// a .docx is a zip; pull word/document.xml out of it without a library
async function docxText(file) {
  const buf = new Uint8Array(await file.arrayBuffer()), dv = new DataView(buf.buffer);
  const dec = new TextDecoder();
  for (let i = 0; i < buf.length - 4; i++) {
    if (dv.getUint32(i, true) !== 0x04034b50) continue;              // local file header
    const method = dv.getUint16(i + 8, true), csize = dv.getUint32(i + 18, true);
    const nlen = dv.getUint16(i + 26, true), elen = dv.getUint16(i + 28, true);
    const name = dec.decode(buf.subarray(i + 30, i + 30 + nlen));
    if (name !== 'word/document.xml') { i += 29; continue; }
    const start = i + 30 + nlen + elen, raw = buf.subarray(start, start + csize);
    let xml;
    if (method === 0) xml = dec.decode(raw);
    else {
      const ds = new DecompressionStream('deflate-raw');
      const ab = await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer();
      xml = dec.decode(new Uint8Array(ab));
    }
    return xml.replace(/<\/w:p>/g, '\n').replace(/<w:tab[^>]*\/>/g, '\t')
              .replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
              .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
  }
  throw new Error('no document.xml inside that .docx');
}
const b64 = file => new Promise((res, rej) => { const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(file); });

function importPrompt(text) {
  return `You are reading someone's notes and pulling out every recipe you find.
Return ONLY a JSON array. One object per distinct recipe. If you find none, return [].

Each object:
{"name": string,
 "kind": one of ${IKIND.map(k => '"' + k + '"').join(', ')},
 "purpose": one short line on what it is for,
 "lore": any story/flavour text present, else "",
 "real": the plain explanation of what it actually does, else "",
 "ings": [{"q": quantity exactly as written, "n": ingredient name, "note": any aside, else ""}],
 "tools": [string],
 "steps": [{"x": the instruction, "sec": seconds if a duration is given else 0, "temp": temperature as written else ""}],
 "ward": safety text FOUND IN THE SOURCE, else "",
 "notes": [variations, storage, substitutions]}

Hard rules:
- Copy quantities EXACTLY as written. Never convert, round or guess a number.
- "ward" must contain only safety wording actually present in the source. If the source gives none, return "". Do NOT write your own warnings.
- Never invent an ingredient, a step or a temperature that is not there.
- If a value is missing, use "" or 0. Do not fill gaps.

THE TEXT:
${text}`;
}

async function runImport(body, src) {
  const out = body.querySelector('#wiOut');
  const t0 = Date.now();
  out.innerHTML = '<p class="mut" id="wiTick">Reading… 0s</p>';
  const tick = setInterval(() => {
    const el = out.querySelector('#wiTick'); if (!el) return clearInterval(tick);
    const n = Math.round((Date.now() - t0) / 1000);
    // past ~8s it is almost always Google throttling; the call retries itself
    el.textContent = n < 8 ? `Reading… ${n}s`
      : n < 25 ? `Reading… ${n}s · the model is busy, it retries on its own`
      : `Still going… ${n}s · if this passes a minute, close and try a smaller piece`;
  }, 500);
  try {
    let raw;
    if (src.img) raw = await LW.gemini.ask(importPrompt('(the text is in the attached photo)'), true, src.img);
    else {
      if (!src.text || src.text.trim().length < 15) throw new Error('nothing to read yet');
      raw = await LW.gemini.ask(importPrompt(src.text.slice(0, 60000)), true);
    }
    let list = JSON.parse(raw.replace(/^```json\s*|\s*```$/g, ''));
    if (!Array.isArray(list)) list = [list];
    list = list.filter(r => r && r.name);
    if (!list.length) return out.innerHTML = '<p class="mut">No recipe found in that. Try a bigger piece of text.</p>';
    FOUND = list;
    out.innerHTML = `<h4 class="wih">FOUND ${list.length} ${list.length === 1 ? 'RECIPE' : 'RECIPES'}</h4>
      <p class="mut">Tick what you want. Nothing is saved until you press the button.</p>
      ${list.map((r, i) => `<label class="wirow"><input type="checkbox" data-wi="${i}" checked>
        <span><b>${esc(r.name)}</b> <em>${esc(IKIND.includes(r.kind) ? r.kind : 'other')}</em>
        <small>${(r.ings || []).length} ingredients · ${(r.steps || []).length} steps${(r.tools || []).length ? ' · ' + r.tools.length + ' tools' : ''}</small>
        ${r.ward ? `<small class="wiok">✓ safety note found</small>` : `<small class="wiwarn">⚠ no safety note in the source — nothing was invented, add your own</small>`}
        ${r.purpose ? `<small class="wip">${esc(clip(r.purpose, 90))}</small>` : ''}</span></label>`).join('')}
      <button class="btn go" id="wiSave">ADD THE TICKED ONES</button>`;
    clearInterval(tick);
    out.querySelector('#wiSave').onclick = () => saveImported(body, out);
  } catch (e) {
    clearInterval(tick);
    out.innerHTML = `<p class="mut">Could not read that: ${esc(e.message || e)}</p>` +
      (/api key/i.test(e.message || '') ? '<p class="mut">Add your Gemini key in Rig first.</p>' : '');
  }
}
let FOUND = [];
function saveImported(body, out) {
  const picks = [...out.querySelectorAll('[data-wi]')].filter(c => c.checked).map(c => FOUND[+c.dataset.wi]);
  if (!picks.length) return LW.toast('Nothing ticked');
  const now = Date.now(); let n = 0;
  picks.forEach(r => {
    X().wrec[uid()] = {
      name: String(r.name).slice(0, 90), kind: IKIND.includes(r.kind) ? r.kind : 'other', status: 'idea',
      lore: String(r.lore || ''), real: String(r.real || ''), purpose: String(r.purpose || ''),
      ings: (r.ings || []).map(x => ({ q: String(x.q || ''), n: String(x.n || ''), note: String(x.note || '') })),
      tools: (r.tools || []).map(String),
      steps: (r.steps || []).map(x => ({ x: String(x.x || ''), sec: +x.sec || 0, temp: String(x.temp || '') })),
      ward: String(r.ward || ''), notes: (r.notes || []).map(String),
      imported: 1, made: now, t: now
    };
    n++;
  });
  LW.save(); sfx('granted'); LW.toast(`${n} added to the Grimoire as ideas`);
  O.open('grimoire');
}

O.page('wzimport', 'Import', 'Paste a page, drop a file, or photograph one. It becomes recipes you can check before anything is saved.', body => {
  body.innerHTML = `<div class="box">
      <h4 class="wih">PASTE THE TEXT</h4>
      <textarea class="inp wita" id="wiText" rows="9" placeholder="Paste anything — one recipe or twenty. Ingredients, method, notes, all of it."></textarea>
      <div class="row2 wibtns">
        <button class="btn go" id="wiGo">READ IT</button>
        <button class="btn" id="wiFile">📄 a file (.txt .md .docx)</button>
        <button class="btn" id="wiPhoto">📷 a photo</button>
      </div>
      <p class="mut sm">Quantities are copied exactly as written. Safety notes are copied from the source only — if it has none, the recipe is flagged rather than filled in.</p>
    </div>
    <div id="wiOut"></div>`;
  const out = body.querySelector('#wiOut');
  body.querySelector('#wiGo').onclick = () => runImport(body, { text: body.querySelector('#wiText').value });
  body.querySelector('#wiFile').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.txt,.md,.docx,text/plain';
    i.onchange = async () => { const f = i.files[0]; if (!f) return;
      out.innerHTML = '<p class="mut">Opening the file…</p>';
      try { const t = /\.docx$/i.test(f.name) ? await docxText(f) : await f.text();
        body.querySelector('#wiText').value = t; runImport(body, { text: t });
      } catch (e) { out.innerHTML = `<p class="mut">Could not open that file: ${esc(e.message || e)}</p>`; } };
    i.click();
  };
  body.querySelector('#wiPhoto').onclick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => { const f = i.files[0]; if (!f) return;
      out.innerHTML = '<p class="mut">Reading the photo…</p>';
      try { runImport(body, { img: { mime: f.type || 'image/jpeg', data: await b64(f) } }); }
      catch (e) { out.innerHTML = `<p class="mut">Could not read that photo: ${esc(e.message || e)}</p>`; } };
    i.click();
  };
});

LW.wiz = { realm, setRealm, applyRealm, inOG, brew, rank, seed, newRecipe, toHack, toWiz, flora, recipeOf, buildBox, docxText };
}

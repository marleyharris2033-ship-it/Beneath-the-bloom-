// ---------- Training treats (11 Dec 2026) ----------
// The developer: a rescued Bloombeast joins at level 10 at most (RESCUE_MAX in src/expedition.js) "then need training up either with xp
// treats (we can get different rarity of treats throughout the game for different tasks or interactions) or rearing at the ranch".
// Five treats by rarity, each worth XP to whichever Bloombeast you give it to (partner, party or herd). Where they come from (all starting
// values, the developer's to tune): trainers and the notice board a Sprout; run chests a Sprout or a Bud; elites, the cursed shrine and
// bounties a Bud; the guardian a Bloom every win and a Blossom the first time in each region; the daily challenge a Bloom; the collection's
// rewards; Rowan's shop (Sprouts, Buds from ranch tier 2, Blooms from tier 3, a few a day); Hollis's pearl swaps (Blossoms and Heartwoods).
const TREATS = [
  { id: 'xp_treat_0', name: 'Sprout Treat', rar: 'Common', xp: 150, sell: 30 },
  { id: 'xp_treat_1', name: 'Bud Treat', rar: 'Uncommon', xp: 400, sell: 80 },
  { id: 'xp_treat_2', name: 'Bloom Treat', rar: 'Rare', xp: 1000, sell: 200 },
  { id: 'xp_treat_3', name: 'Blossom Treat', rar: 'Epic', xp: 2500, sell: 500 },
  { id: 'xp_treat_4', name: 'Heartwood Treat', rar: 'Legendary', xp: 6000, sell: 1200 },
];
const MON_LV_MAX = 100;
for (const t of TREATS) ITEMS[t.id] = { name: t.name, icon: ASSETS['i_' + t.id] ? 'i_' + t.id : 'i_kibble', mxp: t.xp, sell: t.sell, stack: 99, rar: t.rar,
  desc: `${t.rar} training treat. Give it to any of your Bloombeasts for ${t.xp.toLocaleString()} XP.` };
const treatId = r => TREATS[Math.max(0, Math.min(4, r))].id;
// what a record's next level needs, and giving XP to any record (the partner levels as in a fight, grows and can evolve)
const monNeedOf = c => Math.round(xpNext(c.lv) * .9);
function monXpGive(c, xp, cap = MON_LV_MAX) { if (!c || c.lv >= cap) return 0; const lv0 = c.lv, me = c === S.mon, sp0 = me ? monSp() : null; c.xp = (c.xp || 0) + xp;
  while (c.lv < cap && c.xp >= monNeedOf(c)) { c.xp -= monNeedOf(c); c.lv++; c.pts = (c.pts || 0) + PTS_PER_LV; }
  if (c.lv >= cap) c.xp = 0;
  if (!me && c.lv > lv0) monRename(c);
  if (me && c.lv > lv0) { S.mon.hp = monMax(); const sc = window.scene; if (sc && sc.evolve && monSp() !== sp0) sc.time.delayedCall(700, () => sc.evolve(sp0)); }
  return c.lv - lv0; }
// a treat found or earned: into the inventory, or onto a run's finds
function treatGet(r, n = 1, sc) { const id = treatId(r); if (S.run && typeof rwGain === 'function') return rwGain(id, n); if (!invRoom(id, n)) return 0; addItem(id, n); return n; }
// giving treats: choose the treat and how many, then tap the Bloombeast
let treatSel = null, treatN = 1;
function openTreats(id) { const have = TREATS.filter(t => invCount(t.id)); if (!have.length) return toast('You have no training treats. Trainers, chests, bounties and Rowan all have some.', 3000);
  if (id && invCount(id)) treatSel = id; if (!treatSel || !invCount(treatSel)) treatSel = have[0].id; const T0 = TREATS.find(t => t.id === treatSel), own = invCount(treatSel); treatN = Math.max(1, Math.min(treatN, own));
  const mons = typeof monAll === 'function' ? monAll() : [S.mon];
  const cap = MON_LV_MAX, row = c => { const f = c === S.mon ? monSp() : formAt(c.sp, c.lv), Q = SPECIES[f], nx = monNeedOf(c), full = c.lv >= cap, pct = full ? 100 : Math.round(100 * (c.xp || 0) / nx);
    return `<div class="row shop trow"><span class="tpic">${typeof monPic === 'function' ? monPic(f, 36) : ''}</span><span><b>${c.name}</b> · Lv ${c.lv}<br><small>${Q.type} · ${c === S.mon ? 'beside you' : (S.team || []).includes(c) ? 'in your party' : 'at home'}</small><i class="tbar"><i style="width:${pct}%"></i></i></span><button class="mbtn go" data-tm="${c.id}"${full ? ' disabled' : ''}>${full ? 'Top level' : `Give ${treatN}`}</button></div>`; };
  modal(`<h2>Training treats</h2><p>Choose a treat and how many, then who gets them.</p>
    <div class="tpick">${TREATS.map(t => { const n = invCount(t.id); return `<button class="tt${t.id === treatSel ? ' on' : ''}" data-tt="${t.id}"${n ? '' : ' disabled'}><img src="${ASSETS[ITEMS[t.id].icon] || ''}" alt=""><small>${t.name.replace(' Treat', '')}</small><i>${n}</i></button>`; }).join('')}</div>
    <p style="margin:4px 0"><b>${T0.name}</b> · ${T0.rar} · ${T0.xp.toLocaleString()} XP each</p>
    <div class="row tamt"><button class="mbtn" data-tn="-1">−</button><b>${treatN}</b><button class="mbtn" data-tn="1">+</button><button class="mbtn" data-tn="max">Max</button><small>${(T0.xp * treatN).toLocaleString()} XP</small></div>
    ${mons.filter(Boolean).map(row).join('')}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    document.querySelectorAll('#mbox [data-tt]').forEach(b => b.onclick = () => { treatSel = b.dataset.tt; treatN = 1; sfx('menu'); openTreats(); });
    document.querySelectorAll('#mbox [data-tn]').forEach(b => b.onclick = () => { const v = b.dataset.tn; treatN = v === 'max' ? invCount(treatSel) : Math.max(1, Math.min(invCount(treatSel), treatN + +v)); sfx('menu'); openTreats(); });
    document.querySelectorAll('#mbox [data-tm]').forEach(b => b.onclick = () => { const c = mons.find(m => m && String(m.id) === b.dataset.tm); if (!c) return; const T = TREATS.find(t => t.id === treatSel), n = Math.min(treatN, invCount(treatSel)); if (!T || !n) return;
      if (c.lv >= cap) return; const k = Math.min(n, Math.max(1, Math.ceil(monXpLeft(c, cap) / T.xp))); invRemove(treatSel, k); const up = monXpGive(c, T.xp * k, cap); sfx('eat'); setTimeout(() => sfx(up ? 'level_up' : 'heal'), 200);
      toast(up ? `${c.name} grew to level ${c.lv}!` : `${c.name} enjoyed ${k === 1 ? 'the' : k} ${k === 1 ? T.name : T.name.replace('Treat', 'Treats')}. (+${(T.xp * k).toLocaleString()} XP)`, 2400); save(); ui(); openTreats(); }); }); }
// XP to the cap, so Max never wastes treats. Treats have no cap of their own since 14 Dec 2026 (the developer chose "No cap": they used to stop at
// your own level, RANCH_CAP, the balance check of 11 Dec 2026); the ranch's rearing and raid defenders still stop at your level
function monXpLeft(c, cap = MON_LV_MAX) { let lv = c.lv, t = -(c.xp || 0); while (lv < cap) { t += Math.round(xpNext(lv) * .9); lv++; } return Math.max(0, t); }
// Rowan's treat shop: a few a day, more kinds as his ranch grows (starting values)
const TREAT_SHOP = [[0, 120, 5, 1], [1, 400, 3, 2], [2, 1200, 2, 3]];   // [rarity, price, a day, ranch tier]
function openTreatShop() { const t = bTier('rowan'), D = S.treatShop = S.treatShop && S.treatShop.day === S.day ? S.treatShop : { day: S.day, n: {} };   /* S.treatShop: new field */
  pickMenu({ id: 'treat_shop', title: "Rowan's treats", intro: `You have ${S.gold.toLocaleString()}g. "Good food and a bit of patience. That's all training is."`, redraw: openTreatShop,
    rows: TREAT_SHOP.map(([r, price, per, tier]) => { const T = TREATS[r], left = per - (D.n[r] || 0), ok = t >= tier, max = ok ? Math.max(0, Math.min(left, Math.floor(S.gold / price), roomFor(T.id))) : 0;
      return { k: T.id, icon: ITEMS[T.id].icon, name: T.name, sub: ok ? `${T.xp.toLocaleString()} XP · ${left} left today${invCount(T.id) ? ` · you have ${invCount(T.id)}` : ''}` : `When the ranch is tier ${tier}`, tag: `${price}g`, max,
        why: !ok ? `Ranch tier ${tier}` : !left ? 'Sold out today' : S.gold < price ? `Needs ${price}g` : 'Your inventory is full', verb: 'Buy', cost: n => `${(n * price).toLocaleString()}g`,
        act: n => { if (S.gold < n * price) return false; S.gold -= n * price; D.n[r] = (D.n[r] || 0) + n; addItem(T.id, n); sfx('coin'); return true; } }; }) }); }
// hook Rowan's shop and the treats onto his building
if (RESIDENTS.rowan) RESIDENTS.rowan.extra = [...(RESIDENTS.rowan.extra || []), ['Treats', () => openTreatShop()], ['Give treats', () => openTreats()]];
// Hollis's pearl swaps carry the two rarest
if (typeof PEARL_SHOP !== 'undefined') PEARL_SHOP.push(['xp_treat_3', 6], ['xp_treat_4', 15]);
// the collection's rewards add treats
if (typeof DEX_REWARD !== 'undefined') { DEX_REWARD[3].xp_treat_1 = 2; DEX_REWARD[5].xp_treat_2 = 2; }
// ---------- Bloombeast eggs (11 Dec 2026, the developer: eggs "could be found on runs in chests or in nests") ----------
// One egg a region (egg_rootwood, egg_hollows; `egg` = its region). Found in nests in run rooms (a forage spot chosen by where it is,
// 1 in EGG_NEST, src/expedition.js) and in treasure chests (EGG_CHEST). Rowan keeps an incubator at his ranch: a slot a ranch tier
// (S.hatch, new field: [{ id, day }]); an egg hatches after EGG_DAYS mornings into one of its region's Bloombeasts, picked by their
// rescue weights, at level 1 with at least EGG_POT stars of potential in every stat. Starting values, the developer's to tune.
// Breeding is planned for the Wildwood Sanctuary (design/game-plan.md).
const EGG_NEST = 23, EGG_CHEST = .15, EGG_DAYS = 3, EGG_POT = 2;
const EGG_REG = { rootwood: { name: 'Rootwood Egg', pool: () => RW_CREATURES, where: 'the Rootwood' }, hollows: { name: 'Hollows Egg', pool: () => SH_CREATURES, where: 'the Sunken Hollows' } };
for (const [r, E] of Object.entries(EGG_REG)) ITEMS['egg_' + r] = { name: E.name, icon: ASSETS['i_egg_' + r] ? 'i_egg_' + r : 'i_egg', egg: r, stack: 99, sell: 0,
  desc: `A Bloombeast egg from ${E.where}, warm to the touch. Rowan can hatch it at his ranch: it takes ${EGG_DAYS} days, and what hatches has good potential.` };
const eggOf = () => 'egg_' + (typeof rwRegK === 'function' && rwRegK() === 'hollows' ? 'hollows' : 'rootwood');
const eggSlots = () => Math.max(0, bTier('rowan'));
const eggLeft = h => Math.max(0, h.day + EGG_DAYS - S.day);
function eggHatch(i) { const H = S.hatch || [], h = H[i]; if (!h || eggLeft(h)) return; const E = EGG_REG[ITEMS[h.id].egg] || EGG_REG.rootwood, pool = E.pool().filter(c => SPECIES[c.sp]);
  let r = Math.random() * pool.reduce((a, c) => a + c.w, 0), pick = pool[0]; for (const c of pool) { r -= c.w; if (r <= 0) { pick = c; break; } }
  const m = monNew(pick.sp, 1, false, EGG_POT); H.splice(i, 1); stat('hatched'); SND.jingle && SND.jingle('befriend'); sfx('level_up');
  (S.seen = S.seen || {})[m.sp] = 1; (S.ranch = S.ranch || []).push(m); save(); ui();   /* hatchlings go to the herd at home; Party & box moves them */
  modal(`<h2>${m.name} hatched!</h2><div style="text-align:center">${typeof monPic === 'function' ? monPic(m.sp, 72) : ''}</div><p>A brand-new ${SPECIES[m.sp].type} Bloombeast, level 1. It's with the herd at the ranch.</p>${potHtml(m)}<div class="row"><button class="mbtn go" id="hOk">Lovely</button><button class="mbtn" id="hParty">Party &amp; box</button></div>`, () => { $('hOk').onclick = () => closeModal(); $('hParty').onclick = () => openParty(); }); }
function openHatch() { const H = S.hatch = S.hatch || [], n = eggSlots(), eggs = Object.keys(EGG_REG).map(r => 'egg_' + r).filter(id => invCount(id));
  const slot = i => { const h = H[i]; if (!h) return `<div class="row shop"><span><b>Empty nest box</b><br><small>${eggs.length ? 'Put an egg in to keep it warm.' : 'Eggs come from nests and chests on runs.'}</small></span>${eggs.map(id => `<button class="mbtn" data-egg="${id}" data-i="${i}">${ITEMS[id].name}</button>`).join('')}</div>`;
    const left = eggLeft(h); return `<div class="row shop"><img src="${ASSETS[ITEMS[h.id].icon] || ''}" style="width:32px;image-rendering:pixelated" alt=""><span><b>${ITEMS[h.id].name}</b><br><small>${left ? `Hatches in ${left} day${left === 1 ? '' : 's'}` : 'It\'s wobbling!'}</small></span>${left ? '' : `<button class="mbtn go" data-hatch="${i}">Hatch</button>`}</div>`; };
  modal(`<h2>Rowan's incubator</h2><p>"Keep them warm, turn them now and then, and in ${EGG_DAYS} days you'll have a new friend." A nest box for each tier of the ranch (${n} now).</p>${Array.from({ length: Math.max(n, H.length) }, (_, i) => slot(i)).join('')}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    document.querySelectorAll('#mbox [data-egg]').forEach(b => b.onclick = () => { const id = b.dataset.egg; if (!invCount(id) || H.length >= n) return; invRemove(id, 1); H.push({ id, day: S.day }); sfx('click'); save(); ui(); openHatch(); });
    document.querySelectorAll('#mbox [data-hatch]').forEach(b => b.onclick = () => { closeModal(); eggHatch(+b.dataset.hatch); }); }); }
if (RESIDENTS.rowan) RESIDENTS.rowan.extra.push(['Eggs', () => openHatch()]);

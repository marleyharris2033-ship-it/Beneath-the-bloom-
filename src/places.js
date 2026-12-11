// ---------- The places beyond the valley's ways out (11 Dec 2026, design/game-plan.md "The valley grows"; every number a starting value,
// the developer's to tune). Walking out along an open way (or pressing USE on its sign) opens the place's page; each place's own map waits
// on the developer's art, so for now a place is a page of things to do there, and the Proving Grounds' fights happen on the valley road.
// - The Lakeshore (west, once Arthur's Glowfin quest is done): jetty fishing with its own fish by hour and weather (`lakeRoll`), played
//   in the page (`lakeFish`: wait, strike, then reel while the fish is in the green), the rowboat to the deep water once a day, and three
//   crab pots baited overnight (`S.lake`, new field: pots [{day, bait}], boat = day).
// - The Proving Grounds (south, after the first night raid): a weekly ladder of ten rungs (`PG_RUNGS`, first clear of each rung a week
//   pays), trainer rematches (three of your seen Bloombeasts a day), raid practice (a raid with Hollis's towers and nothing at stake).
//   The fights are on the road just inside the gate (`PG_SPOT`); you can't be knocked out there, you just lose (`arenaEnd`). `S.pg`, new field.
// - The Wildwood Sanctuary (east, ranch tier 3): the herd roams (the ranch rears `SANCT_REAR` more), the nesting grove (two of the herd
//   left together overnight may give an egg of either's line, stars from one parent or the other, a small chance of one more), and a
//   wild Bloombeast visits each morning to be befriended with Bloombeast food. `S.sanct`, new field.
const PLACE_IN = { west: [0, 69, 2, 4], south: [69, 109, 6, 3], east: [W - 2, 53, 2, 4] };   /* where walking out opens the place: x, y, w, h */
const placeOf = (x, y) => Object.keys(PLACE_IN).find(id => { const [x0, y0, w, h] = PLACE_IN[id]; return x >= x0 && x < x0 + w && y >= y0 && y < y0 + h; });
let placeHere = null;
function placeTick(sc, dt) { if (sc.scene.key !== 'farm' || S.run) return; arenaTick(sc, dt);
  // a crystal seed still owed (src/raids.js) is handed over as soon as there's room and nothing else is going on
  if ((placeTick.cs = (placeTick.cs || 0) - dt) <= 0) { placeTick.cs = 3; if (crystalOwed() && !sc.raid && !modalOpen() && !document.body.classList.contains('talking')) {
      if (crystalGive()) toast('Hollis left the crystal seed he found at the Rootgate with you: the Settlement Crystal is in your inventory.', 4200);
      else if (!placeTick.told) { placeTick.told = 1; toast('Hollis has the crystal seed for you: make room in your inventory.', 3600); } } }
  // the end of chapter 2: the first raid beaten and the crystal planted (src/raids.js) brings the chapter's title card, once
  { const R = raidS(); if (R.tut === 'done' && !R.ch2 && raidCrystal() && !sc.raid && !sc.arena && !modalOpen() && !document.body.classList.contains('talking') && sc.titleCard) { R.ch2 = S.day; save();
      sc.titleCard(() => toast('Chapter 2 is done. Raids will keep coming; the ways out of the valley are opening. The next region comes in a later update.', 5200), 'THE HOLLOWS RESTORED', 'The valley stands through the night.'); } }
  const id = placeOf(sc.p.tx, sc.p.ty); if (id === placeHere) return; placeHere = id;
  if (id && !exitShut(id) && !modalOpen() && !sc.raid && !sc.arena) openPlace(id); }
function openPlace(id) { const F = { west: openLake, south: openProving, east: openSanct }[id]; if (F) { sfx('door'); F(); } else exitTalk(id); }
const placeLeave = () => { closeModal(); const sc = window.scene; if (!sc || !sc.p) return; const id = placeOf(sc.p.tx, sc.p.ty); if (!id) return;
  const [dx, dy] = { west: [3, 0], south: [0, -3], east: [-3, 0] }[id]; let x = sc.p.tx + dx, y = sc.p.ty + dy; if (!sc.passable(x, y)) [x, y] = [sc.p.tx + Math.sign(dx), sc.p.ty + Math.sign(dy)];
  if (sc.passable(x, y)) { sc.p.tx = x; sc.p.ty = y; sc.p.x = x * T + 8; sc.p.y = y * T + 8; if (sc.setTile) sc.setTile(x, y); } placeHere = placeOf(sc.p.tx, sc.p.ty); };
const placeHead = (title, sub) => `<h2>${title}</h2><p class="dtip" style="margin-top:-4px">${sub}</p>`;
const placeBtn = (id, label, dis, go) => `<button class="mbtn${go ? ' go' : ''}" id="${id}"${dis ? ' disabled' : ''}>${label}</button>`;

// ===== The Lakeshore =====
FISH.lake_crab = ['Lake Crab', 120, 0];
ITEMS.lake_crab = { name: 'Lake Crab', sell: 120, icon: 'i_lake_crab', stack: 999, desc: 'From the Lakeshore\'s crab pots. Sells for 120g; Arthur and Hazel like them.' };
const LAKE_POTS = 3, LAKE_BOAT_EN = 8, LAKE_FISH_EN = 2;
const lakeS = () => { const L = S.lake = S.lake || {}; L.pots = L.pots || Array.from({ length: LAKE_POTS }, () => null); return L; };
// what bites at the lake: by the hour and the weather
function lakeOdds(deep) { const h = Math.floor(S.time / 60) % 24, rain = !!S.rain, dawn = h >= 5 && h < 9, dusk = h >= 17 && h < 21, night = h >= 21 || h < 5;
  const w = { minnow: deep ? .2 : 3, carp: 2, sunfish: dawn ? 2 : 1, silver_perch: 1.2, pike: (deep ? 2.5 : 1) * (rain ? 2 : 1), salmon: (deep ? 2 : .8) * (dawn ? 3 : 1),
    eel: night ? 2.5 : .3, catfish: (dusk || night ? 2 : .5) * (rain ? 1.5 : 1), rainbow_trout: dusk ? 2 : .8, glowfin: night ? (deep ? 1.2 : .4) : 0, seaweed: deep ? .3 : 1.2, old_boot: deep ? .1 : .8, treasure_chest: deep ? .8 : .15 };
  return Object.entries(w).filter(q => q[1] > 0 && ITEMS[q[0]]); }
function lakeRoll(deep) { const L = lakeOdds(deep); let r = Math.random() * L.reduce((a, q) => a + q[1], 0); for (const [id, w] of L) if ((r -= w) <= 0) return id; return 'minnow'; }
function lakeBiting() { const L = lakeOdds(false).sort((a, b) => b[1] * itemSell(b[0]) - a[1] * itemSell(a[0])).slice(0, 4);
  return L.map(q => ITEMS[q[0]].name).join(', '); }
const lakeRod = () => S.inv.find(q => q && ROD[q.id]);
function openLake() { const L = lakeS(), rod = lakeRod(), boat = L.boat === S.day, h = S.time;
  const pots = L.pots.map((p, i) => { const ready = p && S.day > p.day;
    return `<div class="row shop"><img src="${ASSETS.i_lake_crab || ''}" style="width:28px;image-rendering:pixelated;${p ? '' : 'opacity:.35'}" alt=""><span><b>Crab pot ${i + 1}</b><br><small>${!p ? 'Empty: bait it with Reed Bait or a Minnow' : ready ? 'Something is in it!' : 'Baited. Check it tomorrow.'}</small></span>${!p ? placeBtn('pot' + i, 'Bait it', !(invCount('reed_bait') || invCount('minnow'))) : ready ? placeBtn('pot' + i, 'Pull it up', false, 1) : ''}</div>`; }).join('');
  modal(placeHead('The Lakeshore', 'A long jetty out into the lake, Arthur\'s old rowboat tied at the end, and the far hills in the water.')
    + `<p><b>Biting now:</b> ${lakeBiting()}${S.rain ? ' (the rain has the pike up)' : ''}.</p>`
    + `<div class="row shop"><span><b>Fish from the jetty</b><br><small>${rod ? `With your ${ITEMS[rod.id].name}, ${LAKE_FISH_EN} energy a cast` : 'You need a fishing rod (Recipes › Farm › Farming)'}</small></span>${placeBtn('lJet', 'Cast', !rod, 1)}</div>`
    + `<div class="row shop"><span><b>Row out to the deep water</b><br><small>${boat ? 'You\'ve been out today. The boat needs to dry.' : `Once a day, ${LAKE_BOAT_EN} energy: bigger fish and the odd sunken chest`}</small></span>${placeBtn('lBoat', 'Row out', !rod || boat)}</div>`
    + pots + `<div class="row" style="justify-content:flex-end">${placeBtn('lLeave', 'Head back to the valley')}</div><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('lJet').onclick = () => lakeFish(false); $('lBoat').onclick = () => lakeFish(true); $('lLeave').onclick = placeLeave; $('mClose').onclick = placeLeave;
    L.pots.forEach((p, i) => { const b = $('pot' + i); if (!b) return; b.onclick = () => {
      if (!p) { const bait = invCount('reed_bait') ? 'reed_bait' : 'minnow'; if (!invCount(bait)) return; invRemove(bait, 1); L.pots[i] = { day: S.day, bait }; sfx('water'); save(); ui(); return openLake(); }
      const good = p.bait === 'reed_bait', r = Math.random(), id = r < (good ? .7 : .55) ? 'lake_crab' : r < .8 ? 'minnow' : r < .93 ? 'seaweed' : r < .98 ? 'old_boot' : 'treasure_chest', n = id === 'lake_crab' && Math.random() < (good ? .4 : .2) ? 2 : 1;
      if (!invRoom(id, n)) return toast('Your inventory is full!'); addItem(id, n); L.pots[i] = null; stat('crab'); sfx('item'); toast(`+${n} ${ITEMS[id].name}`); save(); ui(); openLake(); }; }); }); }
// the jetty and the rowboat: fished in the page
function lakeFish(deep) { const rod = lakeRod(), R = rod && ROD[rod.id]; if (!R) return; const en = deep ? LAKE_BOAT_EN : LAKE_FISH_EN;
  if (S.energy < en) return toast("You're exhausted. Go to bed to recover."); if (S.inv.every(q => q)) return toast('Your inventory is full!');
  S.energy -= en; if (deep) lakeS().boat = S.day; ui();
  const bait = invCount('reed_bait') > 0; if (bait) invRemove('reed_bait', 1);
  let id = lakeRoll(deep); if (bait || deep) { const g = lakeRoll(deep); if (itemSell(g) > itemSell(id)) id = g; }
  const hard = fishHard(id), need = 3 + Math.round(hard * 2) + (deep ? 1 : 0), zone = .26 + R.zone - hard * .06, F = { id, st: 'wait', hits: 0, miss: 0, pos: .5, v: .55 + hard * .5, z0: .5 - zone / 2, zone, t0: performance.now() };
  const wait = (R.wait[0] + Math.random() * (R.wait[1] - R.wait[0])) * (bait ? .8 : 1) * 1000;
  const draw = msg => { const el = $('lkBar'); if (!el) return; el.style.opacity = F.st === 'reel' ? 1 : .35; el.querySelector('.z').style.left = (F.z0 * 100) + '%'; el.querySelector('.z').style.width = (F.zone * 100) + '%'; el.querySelector('.f').style.left = (F.pos * 100) + '%';
    $('lkMsg').textContent = msg || (F.st === 'wait' ? 'Waiting for a bite…' : F.st === 'bite' ? 'A bite! Strike!' : `Reel when it's in the green: ${F.hits}/${need}${F.miss ? ` · ${3 - F.miss} slips left` : ''}`); };
  modal(`<h2>${deep ? 'Out on the deep water' : 'On the jetty'}</h2><p id="lkMsg">Waiting for a bite…</p><div id="lkBar" style="position:relative;height:26px;background:#2E5B6B;border:2px solid #3A3A50;border-radius:6px;overflow:hidden;margin:10px 0">
    <i class="z" style="position:absolute;top:0;bottom:0;background:#5BAF5B;opacity:.85"></i><i class="f" style="position:absolute;top:3px;width:12px;height:16px;margin-left:-6px;background:#1E2C34;border-radius:50% 50% 40% 40%"></i></div>
    <div class="row">${placeBtn('lkTap', 'Strike / Reel', false, 1)}${placeBtn('lkStop', 'Reel in')}</div><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    const end = msg => { clearInterval(F.iv); clearTimeout(F.tm); F.st = 'done'; if (msg) toast(msg, 2400); openLake(); };
    F.tm = setTimeout(() => { if (F.st !== 'wait') return; F.st = 'bite'; F.bt = performance.now(); sfx('water'); draw(); F.tm = setTimeout(() => { if (F.st === 'bite') end('It got away.'); }, FISH_BITE * 1000 + 300); }, wait);
    let last = performance.now(); F.iv = setInterval(() => { if (!$('lkBar')) { clearInterval(F.iv); clearTimeout(F.tm); return; } const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (F.st === 'reel') { F.pos += F.v * dt * F.dir; if (F.pos > .97 || F.pos < .03) { F.dir *= -1; F.pos = Math.max(.03, Math.min(.97, F.pos)); } if (Math.random() < dt * (.6 + hard)) F.dir *= -1; }
      else if (F.st === 'bite') F.pos = .5 + Math.sin(now / 60) * .03; draw(); }, 40);
    $('lkStop').onclick = () => end(F.st === 'reel' ? 'You let it go.' : ''); $('mClose').onclick = () => $('lkStop').click();
    $('lkTap').onclick = () => { if (F.st === 'wait') { clearTimeout(F.tm); return end('Too early: you pulled the float out of the water.'); }
      if (F.st === 'bite') { clearTimeout(F.tm); F.st = 'reel'; F.dir = 1; sfx('swing'); return draw(); }
      if (F.st !== 'reel') return; const inG = F.pos >= F.z0 && F.pos <= F.z0 + F.zone;
      if (inG) { F.hits++; sfx('pick'); F.z0 = Math.max(0, Math.min(1 - F.zone, Math.random() * (1 - F.zone))); } else { F.miss++; sfx('hurt'); }
      if (F.hits >= need) { if (!invRoom(F.id)) return end('Your inventory is full!'); addItem(F.id, 1); stat('fish'); (S.fishLog = S.fishLog || {})[F.id] = (S.fishLog[F.id] || 0) + 1; if (typeof bountyEv === 'function') bountyEv('fish', 1); sfx('item'); save(); ui(); return end(`Caught a ${ITEMS[F.id].name}!`); }
      if (F.miss >= 3) return end('The line went slack. It got away.'); draw(); };
    draw(); }); }

// ===== The Proving Grounds =====
const PG_SPOT = [72, 101], PG_EN = 10, PG_TRAINER_N = 3;
const PG_RUNGS = Array.from({ length: 10 }, (_, i) => { const n = i + 1; return { n, foes: 2 + Math.ceil(n / 2), up: n, elite: n === 5 || n === 10,
  pay: () => { const got = [], g = 60 * n; S.gold += g; got.push(g + 'g'); const t = treatId(n < 5 ? 0 : n < 10 ? 1 : 2); if (invRoom(t)) { addItem(t, 1); got.push(ITEMS[t].name); }
    if (n === 5 || n === 10) { const els = Object.keys(RUNE_GEM), r = runeId(els[Math.floor(Math.random() * els.length)], n === 10 ? 1 : 0); if (invRoom(r)) { addItem(r, 1); got.push(itemName(r)); } } return got.join(', '); } }; });
const pgS = () => { const P = S.pg = S.pg || {}, wk = Math.floor((S.day - 1) / 7); if (P.week !== wk) { P.week = wk; P.best = 0; } if (P.tday !== S.day) { P.tday = S.day; P.tn = 0; } return P; };
function openProving() { const P = pgS(), next = Math.min(10, (P.best || 0) + 1), left = 7 - ((S.day - 1) % 7);
  const rung = n => `<span class="pgr" style="display:inline-block;width:26px;height:26px;line-height:26px;margin:2px;border-radius:5px;text-align:center;font-weight:700;background:${n <= (P.best || 0) ? '#5BAF5B' : n === next ? '#F2B22B' : '#d9cba8'};color:#2a2a3a">${n}</span>`;
  modal(placeHead('The Proving Grounds', 'An old training ground with a sanded ring, a scoreboard and a gate that creaks. The keeper of the ladder is nowhere to be seen; the board keeps itself.')
    + `<p><b>This week's ladder</b> (resets in ${left} day${left === 1 ? '' : 's'}):<br>${Array.from({ length: 10 }, (_, i) => rung(i + 1)).join('')}</p>`
    + `<div class="row shop"><span><b>Rung ${next}${P.best >= 10 ? ' again' : ''}</b><br><small>${PG_RUNGS[next - 1].foes} foes${PG_RUNGS[next - 1].elite ? ', one of them an elite' : ''}, about level ${pgLv(next)}. ${P.best >= next ? 'Already cleared this week: no prize.' : 'Clear it for gold, a Training Treat' + (next % 5 ? '' : ' and a Runestone') + '.'} ${PG_EN} energy.</small></span>${placeBtn('pgLad', 'Fight', S.energy < PG_EN, 1)}</div>`
    + `<div class="row shop"><span><b>Trainer rematch</b><br><small>Three of the Bloombeasts you've met, one after another. ${PG_TRAINER_N - (P.tn || 0)} left today. Win: a Sprout Treat and gold.</small></span>${placeBtn('pgTr', 'Fight', (P.tn || 0) >= PG_TRAINER_N || S.energy < PG_EN)}</div>`
    + `<div class="row shop"><span><b>Raid practice</b><br><small>Three waves against three old watchtowers. Nothing at stake, good for learning where foes come from.</small></span>${placeBtn('pgRaid', 'Practise', S.energy < PG_EN)}</div>`
    + `<p class="dtip">Fights happen on the road just inside the gate. You can't be knocked out there: at your last breath the fight just ends.</p><div class="row" style="justify-content:flex-end">${placeBtn('pgLeave', 'Head back to the valley')}</div><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('pgLad').onclick = () => arenaStart('ladder', next); $('pgTr').onclick = () => arenaStart('trainer'); $('pgRaid').onclick = () => arenaStart('raid'); $('pgLeave').onclick = placeLeave; $('mClose').onclick = placeLeave; }); }
const pgLv = n => Math.max(3, S.hero.lv - 3) + n;
function arenaStart(kind, n) { const sc = window.scene; if (!sc || sc.scene.key !== 'farm' || S.energy < PG_EN) return; closeModal(); S.energy -= PG_EN; ui();
  let [x, y] = PG_SPOT; for (let r = 0; r < 6 && !sc.passable(x, y); r++) y--; sc.p.tx = x; sc.p.ty = y; sc.p.x = x * T + 8; sc.p.y = y * T + 8; if (sc.setTile) sc.setTile(x, y); placeHere = null;
  rwAnims(sc); const A = sc.arena = { kind, n, q: [], qt: 1.2, left: 0, at: [x, y] };
  if (kind === 'ladder') { const R = PG_RUNGS[n - 1], pool = raidPool(); for (let i = 0; i < R.foes; i++) A.q.push({ k: pool[Math.floor(Math.random() * pool.length)] || 'en_wolf', lv: pgLv(n) + (i % 2) });
    if (R.elite) A.q[A.q.length - 1].elite = 1; }
  if (kind === 'trainer') { const seen = Object.keys(S.seen || {}).filter(sp => SPECIES[sp] && sc.textures.exists(monTex(sp))), all = seen.length ? seen : ['acorrel', 'timberusk', 'brookdart'].filter(sp => SPECIES[sp]);
    for (let i = 0; i < 3; i++) A.q.push({ mon: all[Math.floor(Math.random() * all.length)], lv: S.hero.lv + i }); A.one = 1; pgS().tn = (pgS().tn || 0) + 1; }
  if (kind === 'raid') { sc.arena = null; raidStart(sc, [x, y - 2]); return; }
  toast(kind === 'ladder' ? `Rung ${n}: ${A.q.length} foes. Fight!` : 'A trainer\'s Bloombeasts, one after another. Fight!', 2200); }
function arenaMonFoe(sc, sp, tx, ty, lv) { const Q = SPECIES[sp], E = { name: Q.name, el: Q.type, role: Q.role || 'melee', hp: TRAINER_MON.hp, atk: TRAINER_MON.atk, def: TRAINER_MON.def, spd: 1.1, fx: Q.fx || 'leaf_whirl', w: 0, trainer: 1 };
  const w = { sp, en: E, x: tx * T + 8, y: ty * T + 12, dir: 'down', t: 1, lv, cool: 0, act: null, aggro: true, target: 'hero', ...foeStats(lv, WILD_ROLE[E.role] || WILD_ROLE.melee, E), home: [tx * T + 8, ty * T + 12], zone: { x0: tx - 2, y0: ty - 2, x1: tx + 2, y1: ty + 2 }, arena: 1 };
  w.hp = w.max; w.spr = sc.add.sprite(w.x, w.y, monTex(sp), 1).setOrigin(.5, spOY(sp)); w.spr.sp = sp; sc.wilds.push(w); return w; }
function arenaTick(sc, dt) { const A = sc.arena; if (!A || A.done) return;
  const live = sc.wilds.filter(w => w.arena && w.hp > 0);
  if (A.q.length && (!A.one || !live.length) && (A.qt -= dt) <= 0) { A.qt = .6; const f = A.q.shift(), [px, py] = A.at, sp = raidSpawns(sc, px, py, 7);
    const [sx, sy] = sp[Math.floor(Math.random() * sp.length)];
    const w = f.mon ? arenaMonFoe(sc, f.mon, sx, sy, f.lv) : raidFoe(sc, EN[f.k] && sc.textures.exists(f.k) ? f.k : 'en_wolf', sx, sy, f.lv, f.elite);
    w.arena = 1; w.raid = false; w.aggro = true; w.target = 'hero'; if (f.mon) toast(`Out comes ${SPECIES[f.mon].name}!`, 1400); return; }
  if (!A.q.length && !live.length) arenaEnd(sc, true); }
function arenaEnd(sc, won) { const A = sc.arena; if (!A || A.done) return; A.done = true; sc.arena = null;
  for (const w of sc.wilds.filter(w => w.arena)) { w.hp = 0; if (w.aura) w.aura.destroy(); sc.tweens.add({ targets: w.spr, alpha: 0, duration: 500, onComplete: () => { w.spr.destroy(); const i = sc.wilds.indexOf(w); if (i >= 0) sc.wilds.splice(i, 1); } }); }
  if (!won) { S.hero.hp = Math.max(1, S.hero.hp); toast('You yield. Catch your breath and try again.', 3000); save(); ui(); return; }
  const P = pgS(); let got = '';
  if (A.kind === 'ladder') { stat('pg'); if (A.n > (P.best || 0)) { P.best = A.n; got = PG_RUNGS[A.n - 1].pay(); } P.top = Math.max(P.top || 0, A.n); }
  if (A.kind === 'trainer') { stat('pgtr'); S.gold += 80; const t = treatId(0); got = '80g'; if (invRoom(t)) { addItem(t, 1); got += ', a Sprout Treat'; } }
  SND.jingle && SND.jingle('quest'); toast(A.kind === 'ladder' ? `Rung ${A.n} cleared!${got ? ' +' + got : ''}` : `Rematch won! +${got}`, 3400); save(); ui(); }

// ===== The Wildwood Sanctuary =====
const SANCT_REAR = .25, SANCT_NESTS = 2, SANCT_REST = 3, SANCT_ODDS = { line: .7, el: .55, any: .3 }, SANCT_STAR = .1;
const sanctS = () => S.sanct = S.sanct || { pair: [], eggs: [], rest: {} };
const sanctOpen = () => !exitShut('east');
function spBase(sp) { for (let g = 0; g < 4; g++) { const b = Object.keys(SPECIES).find(k => SPECIES[k].evo && SPECIES[k].evo[0] === sp); if (!b) break; sp = b; } return sp; }
const herdRec = id => (S.ranch || []).find(c => c.id === id);
function sanctPool() { const L = RW_CREATURES.slice(); if (S.sh && S.sh.open) L.push(...SH_CREATURES); return L.filter(c => SPECIES[c.sp]); }
// each morning: the pair in the grove may leave an egg, eggs warm, a wild Bloombeast comes by
function sanctMorning() { if (!sanctOpen()) return; const Z = sanctS();
  const [a, b] = Z.pair.map(herdRec); if (a && b && Z.eggs.length < SANCT_NESTS && !(Z.rest[a.id] > S.day) && !(Z.rest[b.id] > S.day)) {
    const ba = spBase(a.sp), bb = spBase(b.sp), odds = ba === bb ? SANCT_ODDS.line : SPECIES[a.sp].type === SPECIES[b.sp].type ? SANCT_ODDS.el : SANCT_ODDS.any;
    if (Math.random() < odds) { const pa = monPot(a), pb = monPot(b), pot = {}; for (const k of POT_STATS) pot[k] = Math.min(POT_MAX, (Math.random() < .5 ? pa[k] : pb[k]) + (Math.random() < SANCT_STAR ? 1 : 0));
      Z.eggs.push({ sp: Math.random() < .5 ? ba : bb, pot, day: S.day }); Z.rest[a.id] = Z.rest[b.id] = S.day + SANCT_REST; stat('bred'); setTimeout(() => toast('There\'s a new egg in the Sanctuary\'s nesting grove!', 3600), 3200); } }
  const pool = sanctPool(); if (pool.length && (!Z.visit || Z.visit.day !== S.day)) { const c = pool[Math.floor(Math.random() * pool.length)]; Z.visit = { day: S.day, sp: c.sp, lv: 3 + Math.floor(Math.random() * 5), tried: 0 }; } }
const sanctEggLeft = e => Math.max(0, e.day + EGG_DAYS - S.day);
const sanctPic = (rec, s) => `<span style="display:flex;justify-content:center;pointer-events:none">${denSpr(rec, s)}</span>`;   /* the species' own moving sprite, like the Den's */
function openSanct() { const Z = sanctS(), herd = (S.ranch || []).filter(c => SPECIES[c.sp]), pick = sanctOpen.sel = sanctOpen.sel || [];
  const card = c => `<button class="mbtn" data-sb="${c.id}" style="width:30%;min-width:92px;padding:4px 2px;line-height:1.15;flex-direction:column;align-items:center;${pick.includes(c.id) ? 'outline:3px solid #F2B22B;' : ''}${Z.rest[c.id] > S.day ? 'opacity:.5' : ''}">${sanctPic(c, 1)}<span style="display:block;font-size:13px">${c.name}</span><small style="display:block">Lv ${c.lv}${Z.pair.includes(c.id) ? ' · in the grove' : Z.rest[c.id] > S.day ? ` · resting ${Z.rest[c.id] - S.day}d` : ''}</small></button>`;
  const pair = Z.pair.map(herdRec).filter(Boolean), V = Z.visit && Z.visit.day === S.day && SPECIES[Z.visit.sp] ? Z.visit : null, foods = Object.keys(ITEMS).filter(id => ITEMS[id].mfood && invCount(id));
  modal(placeHead('The Wildwood Sanctuary', 'Quiet woods past the town, all ferns and old oaks. Your herd roams here when it isn\'t at the ranch, and they grow a little faster for it.')
    + (V ? `<div class="row shop"><span style="text-align:center">${sanctPic(V, 2)}</span><span><b>A wild ${SPECIES[V.sp].name} is visiting</b><br><small>${V.tried ? 'It\'s had its treat and wandered off for today.' : `Level ${V.lv}. Offer it some Bloombeast food: the better the food, the likelier it stays.`}</small></span>${V.tried ? '' : foods.map(id => `<button class="mbtn" data-food="${id}">${ITEMS[id].name}</button>`).join('') || '<small>No Bloombeast food</small>'}</div>` : '')
    + `<p><b>The nesting grove</b>: leave two of your herd here overnight and you may find an egg in the morning (likeliest from two of the same line, then the same element). Each star of the hatchling's potential comes from one parent or the other, now and then one more. ${SANCT_NESTS} nests; parents rest ${SANCT_REST} days after.</p>`
    + `<div class="row shop"><span><b>In the grove</b><br><small>${pair.length === 2 ? `${pair[0].name} and ${pair[1].name}` : 'Nobody yet: pick two below'}</small></span>${pair.length ? placeBtn('sClear', 'Bring them out') : ''}${pick.length === 2 ? placeBtn('sPair', 'Leave these two here', false, 1) : ''}</div>`
    + (herd.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center">${herd.map(card).join('')}</div>` : '<p class="dtip">Your herd is empty: Bloombeasts at the ranch (Party &amp; box) can come here.</p>')
    + Z.eggs.map((e, i) => { const left = sanctEggLeft(e); return `<div class="row shop"><img src="${ASSETS.i_egg_rootwood || ''}" style="width:28px;image-rendering:pixelated" alt=""><span><b>An egg in the grove</b><br><small>${left ? `Hatches in ${left} day${left === 1 ? '' : 's'}` : 'It\'s wobbling!'}</small></span>${left ? '' : placeBtn('sHatch' + i, 'Hatch', false, 1)}</div>`; }).join('')
    + `<div class="row" style="justify-content:flex-end">${placeBtn('sLeave', 'Head back to the valley')}</div><div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    document.querySelectorAll('#mbox [data-sb]').forEach(b => b.onclick = () => { const id = +b.dataset.sb; if (Z.rest[id] > S.day) return toast('That one is resting.'); const i = pick.indexOf(id); if (i >= 0) pick.splice(i, 1); else { pick.push(id); if (pick.length > 2) pick.shift(); } sfx('click'); openSanct(); });
    const p2 = $('sPair'); if (p2) p2.onclick = () => { Z.pair = pick.slice(); pick.length = 0; sfx('click'); save(); toast('They settle in among the ferns.'); openSanct(); };
    const cl = $('sClear'); if (cl) cl.onclick = () => { Z.pair = []; save(); openSanct(); };
    Z.eggs.forEach((e, i) => { const b = $('sHatch' + i); if (b) b.onclick = () => sanctHatch(i); });
    document.querySelectorAll('#mbox [data-food]').forEach(b => b.onclick = () => { const id = b.dataset.food, V = Z.visit; if (!V || V.tried || !invCount(id)) return; invRemove(id, 1); V.tried = 1;
      const chance = Math.min(.95, .3 + (ITEMS[id].mfood || 40) / 250); if (Math.random() < chance) { const m = monNew(V.sp, V.lv, false, 1); (S.seen = S.seen || {})[m.sp] = 1; (S.ranch = S.ranch || []).push(m); stat('befriend'); SND.jingle && SND.jingle('befriend'); save(); ui();
        modal(`<h2>${m.name} stays!</h2><div style="text-align:center">${monPic(m.sp, 64)}</div><p>It finished every crumb and curled up with the herd. It's at the ranch now.</p>${potHtml(m)}<div class="row">${placeBtn('sOk', 'Lovely', false, 1)}</div>`, () => { $('sOk').onclick = openSanct; }); }
      else { save(); ui(); toast(`The ${SPECIES[V.sp].name} sniffed it, ate it and slipped back into the trees.`, 3000); openSanct(); } });
    $('sLeave').onclick = placeLeave; $('mClose').onclick = placeLeave; denAnim(); }); }
function sanctHatch(i) { const Z = sanctS(), e = Z.eggs[i]; if (!e || sanctEggLeft(e)) return; Z.eggs.splice(i, 1);
  const m = monNew(e.sp, 1, false); m.pot = e.pot; (S.seen = S.seen || {})[m.sp] = 1; (S.ranch = S.ranch || []).push(m); stat('hatched'); SND.jingle && SND.jingle('befriend'); sfx('level_up'); save(); ui();
  modal(`<h2>${m.name} hatched!</h2><div style="text-align:center">${monPic(m.sp, 72)}</div><p>Bred in the Sanctuary's grove, level 1. It's with the herd at the ranch.</p>${potHtml(m)}<div class="row">${placeBtn('sOk', 'Lovely', false, 1)}</div>`, () => { $('sOk').onclick = openSanct; }); }

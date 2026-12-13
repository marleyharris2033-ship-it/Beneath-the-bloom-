// ---------- Night raids (11 Dec 2026, the game plan: "Night raids (settlement crystal, warning, waves, defenders, repairs, towers)";
// the developer: "a few days after the chapter ends Hollis walks you through the first night raid, a small tower defence with temporary
// towers, ending with a protective crystal seed he finds at the Rootgate"). Every number a starting value, the developer's to tune.
// - The first raid comes RAID_FIRST days after the Hollows chapter ends (S.sh.end): at 8 pm foes come up the valley road and out of the
//   woods for Hollis's camp; Hollis has put up three temporary watchtowers round his campfire. You and your Bloombeast fight; the towers
//   shoot. Afterwards Hollis finds a crystal seed at the Rootgate: the Settlement Crystal (`raid_crystal`), placed like any 2-tile piece.
// - Then a raid every RAID_EVERY days (warned in the quest box that morning), against the crystal. Defences you build (Recipes ›
//   Outdoors › Village): Watchtower (shoots the nearest foe), Ember Brazier (bursts over foes near it), Bramble Trap (slows and
//   scratches foes that cross it). Waves grow with each raid won. Win: gold, Bud Treats, a Runestone; S.raidsWon opens the Proving Grounds.
// - Miss one (asleep, away) and it is settled on its own: enough defences hold it for half the reward, too few and the crystal is hurt.
//   The crystal mends RAID_MEND of itself each morning; USE on it with a crystal mends half. A lost raid leaves it at a quarter.
// - S.raid (new field): { tut: 'done', next: day, chp: crystal health share 0-1, last: day of the last raid }.
const RAID_FIRST = 2, RAID_EVERY = [6, 8], RAID_AT = 20 * 60, RAID_TILL = 25 * 60, RAID_MEND = .2, RAID_CRYSTAL_HP = 1200;
// raids are fought at the Sunken Hollows' strength (11 Dec 2026, the developer: "Why are they at the level of the first region after the end of
// the second?" and "I want this raid to be quite hard"): the Hollows' deep foes at its last room's level (or yours, if higher), a level more
// for every two raids won; more waves, more foes, elites from the third wave. Starting values, the developer's to tune.
const RAID_LV_CAP = 34, RAID_HIT = .8;
const raidLv = tut => Math.min(RAID_LV_CAP, Math.max(RW_REG.hollows.lv[1] - (tut ? 2 : 0), S.hero.lv - (tut ? 2 : 0)) + (tut ? 0 : Math.floor((S.raidsWon || 0) / 2)));
// the crystal's level (S.raid.clv, new field): each level shelters one more Bloombeast defender and gives the crystal more health
const CRYSTAL_UP = { 2: { gold: 2000, crystal: 8, iron_bar: 10, mirewillow_log: 20 }, 3: { gold: 5000, crystal: 15, gold_bar: 8, bog_pearl: 5 }, 4: { gold: 10000, crystal: 25, gold_bar: 15, amber: 10 } };
const crystalLv = () => Math.min(4, (S.raid && S.raid.clv) || 1), crystalHp = () => Math.round(RAID_CRYSTAL_HP * (1 + .5 * (crystalLv() - 1)) * (1 + .1 * (S.raidsWon || 0)));
const TOWER = { tw_watch: { name: 'Watchtower', r: 88, cd: 1.1, dmg: 1, shot: 1, desc: 'A raid defence: shoots the nearest foe within five tiles during a night raid.' },
  tw_brazier: { name: 'Ember Brazier', r: 56, cd: 2.4, dmg: 1.6, burst: 34, desc: 'A raid defence: bursts fire over every foe near it during a night raid.' },
  tw_trap: { floor:true, name: 'Bramble Trap', r: 12, cd: .9, dmg: .4, slow: 1, desc: 'A raid defence: slows and scratches foes that cross it.' },
  tw_frost: { name:'Frost Spire', r:72, cd:3.5, status:'chilled', count:2, tint:0x80e5ff, power:1.3,
    desc:'Chills the two nearest raiders within 4½ tiles. Pair it with a Watchtower.' },
  tw_honey: { name:'Honeycomb Trap', floor:true, r:14, cd:3, status:'rooted', tint:0xffc141, power:.6,
    desc:'Sticky honey briefly roots passing raiders. They can still attack.' },
  tw_spore: { name:'Spore Trap', floor:true, r:14, cd:5, status:'withered', cloud:32, tint:0xc888ff, power:.8,
    desc:'A passing raider releases spores. Foes within two tiles deal 20% less damage for five seconds.' } };
for (const [id, T0] of Object.entries(TOWER)) { ITEMS[id] = { name: T0.name, icon: id, floorTrap: !!T0.floor, light: id === 'tw_brazier', place: 'obj', w: 1, stack: 20, sell: 30, desc: T0.desc }; OBJ_TEX[id] = id; }
ITEMS.raid_crystal = { name: 'Settlement Crystal', icon: 'raid_crystal', place: 'obj', w: 2, stack: 1, desc: 'Grown from the seed Hollis found at the Rootgate. Night raids come for it: build defences round it. USE on it to see how it is.' }; OBJ_TEX.raid_crystal = 'raid_crystal';
RECIPES.push({ out: 'tw_watch', n: 1, need: { wood: 40, stone: 10, copper_bar: 2 } }, { out: 'tw_brazier', n: 1, need: { stone: 25, coal: 4, iron_bar: 1 } }, { out: 'tw_trap', n: 2, need: { fiber: 15, wood: 5 } });
RECIPES.push(
  { out:'tw_frost', n:1, need:{ crystal:3, stone:30, iron_bar:3 } },
  { out:'tw_honey', n:2, need:{ honey:2, wood:8, fiber:5 } },
  { out:'tw_spore', n:2, need:{ wild_mushroom:3, fiber:8, bog_pearl:1 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Village') || CRAFT_TABS[0]; t[1].push(...Object.keys(TOWER)); }
const raidS = () => S.raid = S.raid || {};
const raidOpen = () => !!(S.sh && S.sh.end);
const raidCrystal = () => { const k = Object.keys(S.objs || {}).find(k => S.objs[k] && S.objs[k].t === 'raid_crystal'); return k ? k.split(',').map(Number) : null; };
function raidDue() { if (!raidOpen()) return false; const R = raidS(); if (R.last === S.day) return false;
  return R.tut !== 'done' ? S.day >= S.sh.end + RAID_FIRST : !!R.next && S.day >= R.next; }
function raidQuest() { const R0 = raidS();
  if (raidOpen() && !raidDue()) { if (R0.tut !== 'done') { const d = S.sh.end + RAID_FIRST - S.day; return `<b>Something Stirs</b><div>Hollis has a bad feeling about the nights</div><small>• Be at Hollis's camp at 8 pm in ${d} day${d === 1 ? '' : 's'}</small>`; }
    if (!raidCrystal() && invCount('raid_crystal')) return `<b>The Crystal Seed</b><div>Something to protect the valley</div><small>• Place the Settlement Crystal on the town ground</small><small>• Build defences round it (Recipes › Outdoors › Village)</small>`; return ''; }
  if (!raidDue()) return ''; const R = raidS(), tut = R.tut !== 'done', c = raidCrystal();
  return `<b>${tut ? 'The First Night Raid' : 'Night Raid Tonight'}</b><div>${tut ? 'Hollis has a bad feeling' : 'Something is coming for the crystal'}</div>`
    + (tut ? `<small>• Be at Hollis's camp by 8 pm</small><small>• Keep the foes off his campfire</small>` : `<small class="${c ? 'ok' : ''}">${c ? '✓' : '•'} ${c ? 'The crystal stands' : 'Place the Settlement Crystal'}</small><small>• Be near the crystal at 8 pm</small><small>• Build defences round it (Recipes › Outdoors › Village)</small>`); }
// where foes come from: passable tiles about `far` tiles out from the target, one in each direction that has room
function raidSpawns(sc, tx, ty, far) { const out = [];
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    for (let r = far; r > 5 && out.length < 5; r--) { const x = Math.round(tx + dx * r), y = Math.round(ty + dy * r); if (x > 4 && y > 4 && x < W - 5 && y < H - 5 && sc.passable(x, y)) { out.push([x, y]); break; } } }
  return out.length ? out : [[tx + 8, ty]]; }
function raidPool() { const P = RW_REG.hollows.pool, keys = [...new Set([...(P[4] || []), ...(P[5] || []), ...(P[6] || []), ...(P[7] || [])])].filter(k => EN[k] && !EN[k].root && ASSETS[k]);
  return keys.length ? keys : [...new Set([...(RW_POOL[5] || []), ...(RW_POOL[7] || [])])].filter(k => EN[k] && ASSETS[k]); }
const raidElite = () => EN[RW_REG.hollows.elite] && ASSETS[RW_REG.hollows.elite] ? RW_REG.hollows.elite : RW_REG.rootwood.elite;
function raidFoe(sc, k, tx, ty, lv, elite) { const E = EN[k], RL = WILD_ROLE[E.role] || WILD_ROLE.melee, x = tx * T + 8, y = ty * T + 12;
  const w = { sp: k, en: E, x, y, dir: 'down', t: 1, lv, cool: 0, act: null, aggro: false, ...foeStats(lv, RL, E), home: [x, y], zone: { x0: tx - 1, y0: ty - 1, x1: tx + 1, y1: ty + 1 }, raid: true };
  const D = DIFF[S.diff] && diffOpen(S.diff) ? DIFF[S.diff] : DIFF.normal; if (D.lv) { w.lv += D.lv; Object.assign(w, foeStats(w.lv, RL, E)); w.max = Math.round(w.max * D.hp); w.atk *= D.atk; }
  if (elite) { w.max = Math.round(w.max * 2.2); w.atk *= 1.3; w.elite = 1; }
  w.hp = w.max; w.spr = sc.add.sprite(x, y, k, 0).setOrigin(.5, RWM.base / RWM.cell); w.spr.sp = k; w.spr.en = true; w.spr.play(k + '_idle_down'); w.spr.setAlpha(0); sc.tweens.add({ targets: w.spr, alpha: 1, duration: 500 });
  if (elite) w.aura = sc.add.ellipse(x, y, 22, 7, 0xB07BE0, .35).setDepth(-2).setBlendMode(Phaser.BlendModes.ADD);
  sc.wilds.push(w); return w; }
// the way to the target: a map of steps to it over open ground (worked out once a raid), so foes walk round trees, fences and buildings
function raidFlow(sc, tx, ty, R = 34) { const D = new Map(), q = [];
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 3; x++) if (sc.passable(x, y)) { D.set(x + ',' + y, 0); q.push([x, y]); }
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i], d = D.get(x + ',' + y); if (d >= R * 2) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + b, k = nx + ',' + ny; if (D.has(k) || Math.abs(nx - tx) > R || Math.abs(ny - ty) > R || !sc.passable(nx, ny)) continue; D.set(k, d + 1); q.push([nx, ny]); } }
  return D; }
const flowStep = (G, w) => { if (!G.flow) return null; const x = Math.floor(w.x / T), y = Math.floor((w.y - 4) / T), here = G.flow.get(x + ',' + y); if (here == null) return null; if (here === 0) return [G.x, G.y + 6];
  let best = null, bd = here; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const d = G.flow.get((x + a) + ',' + (y + b)); if (d != null && d < bd) { bd = d; best = [(x + a) * T + 8, (y + b) * T + 12]; } } return best; };
// starting a raid on the farm
function raidStart(sc, P) { const R = raidS(), tut = !P && R.tut !== 'done'; let tx, ty;
  if (P) [tx, ty] = P;   /* the Proving Grounds' practice (src/places.js) */
  else if (tut) { [tx, ty] = [76, 97]; }   /* Hollis's campfire */
  else { const c = raidCrystal(); if (!c) { R.next = S.day + 1; save(); questUi(); toast('Something moved at the edge of the woods, then went away. Place the Settlement Crystal before the next raid.', 4200); return; } tx = c[0] + 1; ty = c[1]; }
  rwAnims(sc); if (!P) { R.last = S.day; save(); }
  const won = S.raidsWon || 0, waves = tut || P ? 3 : Math.min(7, 4 + Math.floor(won / 2)), lv = raidLv(tut || P);
  const max = tut || P ? 1e9 : crystalHp(), hp = tut || P ? max : Math.max(1, Math.round(max * (R.chp == null ? 1 : R.chp)));
  const G = sc.raid = { tut: tut || !!P, practice: !!P, wave: 0, waves, lv, q: [], qt: 0, pause: 2.5, tx, ty, x: tx * T + 8, y: ty * T + 8, hp, max, spawns: null, cd: {}, temp: [], pool: raidPool(), kills: 0 };
  G.flow = raidFlow(sc, tx, ty); { const far = [...G.flow.entries()].filter(([, d]) => d >= 16 && d <= 22).map(([k]) => k.split(',').map(Number));   /* foes come from open ground 16-22 steps away */
    G.spawns = far.length ? Array.from({ length: 6 }, (_, i) => far[Math.floor((i + Math.random()) * far.length / 6)]) : raidSpawns(sc, tx, ty, 17); }
  if (tut || P) for (const [dx, dy] of [[-3, -1], [3, -1], [0, 3]]) { const x = (tx + dx) * T + 8, y = (ty + dy + 1) * T; G.temp.push({ k: 'tw_watch', x, y: y - 8, spr: sc.add.image(x, y, 'tw_watch').setOrigin(.5, 1).setDepth(y - 2) }); }
  if (!tut && !P) raidDefenders(sc, G);
  raidUi(G); SND.jingle && SND.jingle('quest');
  if (P) toast('Raid practice: three waves. Keep them off the training post!', 2600);
  else if (tut && sc.guide) sc.guideTalk([["{worried}There. Hear that? Out past the road. Something's coming for the camp.", "{idea}I've put up three old watchtowers round the fire. They'll shoot anything that comes close.", "{think}You and your Bloombeast catch whatever gets past them. Keep them off the fire!"]], null);
  else toast('A night raid! Foes are coming for the crystal.', 3200); }
function raidUi(G) { let el = $('raidUI'); if (!G) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'raidUI'; document.body.appendChild(el); }
  const alive = window.scene ? scene.wilds.filter(w => w.raid && w.hp > 0).length + G.q.length : 0;
  el.innerHTML = `<b>${G.tut ? 'Defend the camp' : 'Night raid'}</b><span>Wave ${Math.max(1, G.wave)} of ${G.waves}${alive ? ` · ${alive} foe${alive === 1 ? '' : 's'}` : ''}</span>${G.tut ? '' : `<i><i style="width:${Math.round(100 * G.hp / G.max)}%"></i></i>`}`; }
// the first raid and placing the crystal are the end of chapter 2's story, so they sit in the main quest box
// the crystal seed is owed from the moment the first raid is won (11 Dec 2026, the developer: the win was saved before Hollis's talk handed
// the crystal over, so closing the game mid-talk, or a full inventory, could leave you without it and the chapter stuck). S.raid.seed (new
// field): 'owed' at the win, 'got' once it's yours. Anywhere counts: placed, carried or in a chest. Older saves with the first raid won and no
// crystal anywhere are owed it too. `crystalGive` hands it over when there's room; `placeTick` keeps trying on the farm.
const crystalHave = () => !!(raidCrystal() || invCount('raid_crystal') || (typeof matHave === 'function' && matHave('raid_crystal')));
const crystalOwed = () => { const R = raidS(); if (R.tut !== 'done' || R.seed === 'got') return false; if (crystalHave()) { R.seed = 'got'; return false; } return true; };
function crystalGive() { const R = raidS(); if (crystalHave()) { R.seed = 'got'; return true; } if (!invRoom('raid_crystal', 1)) return false;
  addItem('raid_crystal', 1); R.seed = 'got'; save(); ui(); return true; }
const raidMain = () => !raidOpen() ? '' : crystalOwed() ? `<b>The Crystal Seed</b><div>Hollis found it at the Rootgate</div><small>• Make room in your inventory for the Settlement Crystal</small>`
  : (raidS().tut !== 'done' || (!raidCrystal() && !!invCount('raid_crystal'))) ? raidQuest() : '';
// every frame on the farm
function raidTick(sc, dt) { if (sc.scene.key !== 'farm' || S.run) return; const G = sc.raid;
  if (!G) { if (raidDue() && S.time >= RAID_AT && S.time < RAID_TILL && !modalOpen() && !sc.sleeping && !document.body.classList.contains('talking') && !document.body.classList.contains('cine')) raidStart(sc); return; }
  if (G.done) return;
  if (sc.sleeping) return raidEnd(sc, 'ko');
  if (G.practice && S.hero.hp <= 1) return raidEnd(sc, 'lost');
  // waves
  if (!G.q.length && !sc.wilds.some(w => w.raid && w.hp > 0)) { if (G.wave >= G.waves) return raidEnd(sc, 'won');
    G.pause -= dt; if (G.pause <= 0) { G.wave++; G.pause = 4; const n = 3 + G.wave * 2 + Math.floor((S.raidsWon || 0) / 2);
      for (let i = 0; i < n + (G.tut ? 0 : 2 + (S.raidsWon || 0)); i++) G.q.push(G.pool[Math.floor(Math.random() * G.pool.length)] || 'en_wolf');
      if (G.wave === G.waves || (!G.tut && G.wave >= 3)) G.q.push('elite:' + raidElite()); if (!G.tut && G.wave === G.waves) G.q.push('elite:' + raidElite());
      toast(`Wave ${G.wave} of ${G.waves}!`, 1800); raidUi(G); } }
  if (G.q.length && (G.qt -= dt) <= 0) { G.qt = .7; let k = G.q.shift(), el = false; if (k.startsWith('elite:')) { k = k.slice(6); el = true; } if (!EN[k] || !sc.textures.exists(k)) k = 'en_wolf';
    const [sx, sy] = G.spawns[Math.floor(Math.random() * G.spawns.length)]; raidFoe(sc, k, sx, sy, G.lv + G.wave - 1, el); raidUi(G); }
  // defences: Hollis's temporary towers in the first raid, your own placed ones after
  const towers = G.temp.map(t => ({ k: t.k, x: t.x, y: t.y, key: 'tmp' + t.x + ',' + t.y }));
  if (!G.tut) for (const [k, o] of Object.entries(S.objs)) if (o && TOWER[o.t]) { const [x, y] = k.split(',').map(Number); towers.push({ k: o.t, x: x * T + 8, y: y * T + (TOWER[o.t].floor ? 8 : -4), key: k }); }
  const foes = sc.wilds.filter(w => w.raid && w.hp > 0), tDmg = 6 + G.lv * 1.8;
  for (const t of towers) { const D = TOWER[t.k]; if ((G.cd[t.key] = (G.cd[t.key] || 0) - dt) > 0) continue;
    const distance = w => Math.hypot(w.x - t.x, w.y - 8 - t.y);
    const near = foes.filter(w => w.hp > 0 && distance(w) < D.r); if (!near.length) continue; G.cd[t.key] = D.cd;
    if (D.status) {
      const targets = D.cloud ? foes.filter(w => w.hp > 0 && distance(w) <= D.cloud)
        : D.count ? near.sort((a,b) => distance(a)-distance(b)).slice(0,D.count) : near;
      for (const w of targets) sc.statusOn(w,D.status,0);
      if (!opts.reduceMotion) {
        const pulse = sc.add.ellipse(t.x,t.y,8,5,D.tint,.45).setDepth(t.y+2);
        sc.tweens.add({targets:pulse,scale:(D.cloud || 16)/4,alpha:0,duration:340,onComplete:()=>pulse.destroy()});
      }
    } else if (D.shot) { const w = near.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]; sc.shoot(t.x, t.y - 14, w.x - t.x, w.y - 10 - (t.y - 14), { spd: 220, col: 0xF4E8CC, r: 2, dmg: tDmg * D.dmg, from: 'tower', src: { x: t.x, y: t.y }, fx: 'pebble_hit' }); }
    else if (D.burst) { sc.fx(t.x, t.y - 6, 'fire_claw'); for (const w of near) if (Math.hypot(w.x - t.x, w.y - t.y) < D.burst) sc.hitWild(w, Math.round(tDmg * D.dmg), { x: t.x, y: t.y }, false, { el: 'Ember', st: .25 }); }
    else if (D.slow) for (const w of near) { sc.hitWild(w, Math.max(1, Math.round(tDmg * D.dmg)), { x: t.x, y: t.y }, false, { el: 'Leaf', kb: .01 }); w.slowT = 1.2; } }
  for (const w of foes) if (w.slowT > 0) w.slowT -= dt;
  defTick(sc, G, dt);
  if (G.hp <= 0) return raidEnd(sc, 'lost');
  if ((G.ui = (G.ui || 0) - dt) <= 0) { G.ui = .5; raidUi(G); } }
// a raid foe that isn't fighting you marches on the target and hits it (called from Farm.combat; true = handled here)
function raidMove(sc, w, dt, dp) { const G = sc.raid; if (!G || G.done) return false;
  const dm = sc.mon && !S.mon.down ? Math.hypot(w.x - sc.mon.x, w.y - sc.mon.y) : 1e9; if (w.aggro && dp > 120 && dm > 120) w.aggro = false;   /* hit by a tower or a defender: it doesn't chase you across the valley, it keeps on for the crystal */
  if (w.aggro || dp < 60 || dm < 46) { if (!w.aggro) { w.aggro = true; w.target = dm < dp ? 'mon' : 'hero'; } return false; }
  if (raidFoeDef(sc, G, w, dt)) return true;   /* a defender in its way: it fights that first */
  const dx = G.x - w.x, dy = G.y + 6 - w.y, d = Math.hypot(dx, dy) || 1, RL = WILD_ROLE[w.en.role] || WILD_ROLE.melee, spd = RL.spd * (w.en.spd || 1) * (w.slowT > 0 ? .45 : 1) * stMul(w, 'move');
  w.dir = sc.dirOf(dx, dy, w.dir);
  if (d > 20) { const st = flowStep(G, w), mx = st ? st[0] - w.x : dx, my = st ? st[1] - w.y : dy, md = Math.hypot(mx, my) || 1; w.dir = sc.dirOf(mx, my, w.dir); sc.moveBy(w, mx / md * spd * dt, my / md * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); if (w.aura) w.aura.setPosition(w.x, w.y); return true; }
  sc.idleMon(w, w.spr); w.rt = (w.rt || 0) - dt;
  if (w.rt <= 0) { w.rt = 1.4; w.spr.play(w.spr.sp + '_atk_' + w.dir, true); G.hp = Math.max(G.tut ? 1 : 0, G.hp - Math.round(wAtk(w) * RAID_HIT)); sc.fx(G.x, G.y - 8, w.en.fx || 'rock_smash');
    const t = $('raidUI'); if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } }
  return true; }
function raidReward(half) { const won = S.raidsWon || 0, g = Math.round((180 + 60 * won) * (half ? .5 : 1)), got = [`${g}g`]; S.gold += g;
  if (!half) { if (invRoom(treatId(1), 2)) { addItem(treatId(1), 2); got.push('2 Bud Treats'); } const els = Object.keys(RUNE_GEM), r = runeId(els[Math.floor(Math.random() * els.length)], won >= 3 ? 1 : 0); if (invRoom(r)) { addItem(r, 1); got.push(itemName(r)); } }
  return got.join(', '); }
function raidEnd(sc, how) { const G = sc.raid, R = raidS(); if (!G || G.done) return; G.done = true;
  for (const t of G.temp) t.spr.destroy(); for (const w of sc.wilds.filter(w => w.raid)) { w.hp = 0; if (w.aura) w.aura.destroy(); sc.tweens.add({ targets: w.spr, alpha: 0, duration: 600, onComplete: () => { w.spr.destroy(); const i = sc.wilds.indexOf(w); if (i >= 0) sc.wilds.splice(i, 1); } }); }
  const defXp = defEnd(sc, G, how === 'won'); raidUi(null); sc.raid = null; const tut = G.tut;
  if (G.practice) { if (how === 'won') { stat('pgraid'); S.gold += 50; toast('Practice done! +50g. The real thing comes at night.', 3000); } else if (how !== 'won') toast('Practice over.', 2000); save(); ui(); return; }
  if (how === 'won') { S.raidsWon = (S.raidsWon || 0) + 1; stat('raid'); R.chp = G.tut ? R.chp : G.hp / G.max; const got = raidReward(false); SND.jingle && SND.jingle('chief');
    if (tut) { R.tut = 'done'; R.seed = 'owed'; R.next = S.day + RAID_EVERY[0]; R.chp = 1; save(); questUi();
      if (sc.guide) sc.guideTalk([["{happy}That's the last of them. Well fought, you two.", "{think}They came up out of the roots, didn't they. Same as that night.", "{idea}Wait. There was something glowing at the foot of the Rootgate when we ran past. Here.", "{happy}A crystal seed. The tree must have dropped it. Plant it on the town ground and it'll grow into something that keeps the valley safe. Or at least gives them something to aim at that isn't us.", "{wink}They'll be back, mind, and stronger. Build some defences round it. Bram can help with the metal.", "{idea}And the crystal can shelter one of your Bloombeasts to stand guard. Grow it and it'll shelter more."]], () => { toast(crystalGive() ? `+${got}. The Settlement Crystal is in your inventory: place it on the town ground.` : `+${got}. Your inventory is full: make room and the Settlement Crystal will be yours.`, 4200); ui(); save(); });
      else toast(crystalGive() ? `Raid beaten! +${got}, and a Settlement Crystal.` : `Raid beaten! +${got}. Make room in your inventory for the Settlement Crystal.`, 3600); }
    else { R.next = S.day + RAID_EVERY[0] + Math.floor(Math.random() * (RAID_EVERY[1] - RAID_EVERY[0] + 1)); toast(`The raid is beaten! +${got}.${defXp}`, 3600); }
    ui(); save(); return; }
  if (how === 'lost') { R.chp = .25; R.next = S.day + RAID_EVERY[0]; save(); questUi(); toast('The crystal cracked and the raiders fled with the dawn. Mend it before the next raid (USE on it with a crystal).', 4600); return; }
  // knocked out: settled on its own, like a missed raid
  if (tut) { R.last = null; save(); return; }   /* the first raid waits for you */
  raidAuto(); }
// a raid you weren't there for (asleep, away, knocked out): enough defences hold it
function raidAuto() { const R = raidS(); if (!raidOpen() || R.tut !== 'done') return;
  let pow = defList().length * 1.5; for (const o of Object.values(S.objs || {})) if (o && TOWER[o.t]) pow += o.t === 'tw_brazier' ? 1.5 : o.t === 'tw_trap' ? .5 : (TOWER[o.t].power || 1);
  const need = 5 + (S.raidsWon || 0); R.last = S.day; R.next = S.day + RAID_EVERY[0] + 1;
  if (raidCrystal() && pow >= need) { S.raidsWon = (S.raidsWon || 0) + 1; const got = raidReward(true); R.chp = Math.max(.4, (R.chp == null ? 1 : R.chp) - .15); setTimeout(() => toast(`A raid came in the night and your defences held. +${got}.`, 4200), 2600); }
  else { R.chp = Math.max(.1, (R.chp == null ? 1 : R.chp) - .4); setTimeout(() => toast(`A raid came in the night. With ${pow ? 'too few defences' : 'no defences'} the crystal took a beating. Build more round it.`, 4400), 2600); }
  save(); }
// the morning: a missed raid is settled, the crystal mends a little
function raidMorning() { const R = raidS(); if (!raidOpen()) return;
  if (raidDue() && R.tut === 'done' && S.time >= RAID_AT) raidAuto();   /* the raid night passed without you */
  if (R.chp != null) R.chp = Math.min(1, R.chp + RAID_MEND); }
// ---- Bloombeast defenders (11 Dec 2026, the developer: "I want to be able to assign bloombeasts to fight, maybe 1 to begin with but then as we
// go through the game and upgrade our crystal we can use more"). S.raid.def (new field): the ids of the Bloombeasts sheltered at the crystal, one
// guard post a crystal level. Any of yours but the one beside you (it fights with you anyway). In a raid they stand round the crystal and go for
// foes that come near it; a foe that meets one fights it first; knocked out, it sits the rest of the raid out. Each earns XP (`DEF_XP` a wave)
// after a win, up to your own level. Starting values, the developer's to tune.
const DEF_XP = 120, DEF_GUARD = 110, DEF_HP = 1.5;   /* the crystal's shelter: defenders have half again their health in a raid */
const defList = () => { const R = raidS(), ids = (R.def || []).filter(id => id !== (S.mon && S.mon.id)); return ids.map(id => monAll().find(c => c && c.id === id)).filter(c => c && SPECIES[c.sp]).slice(0, crystalLv()); };
function raidDefenders(sc, G) { G.defs = []; const L = defList(); if (!L.length) return;
  L.forEach((c, i) => { const sp = wSp(c), a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / L.length, px = G.x + Math.cos(a) * 26, py = G.y + 10 + Math.sin(a) * 16, max = Math.round(monMaxOf(c) * DEF_HP);
    if (!sc.textures.exists(monTex(sp))) return;
    const spr = sc.add.sprite(px, py, monTex(sp), 1).setOrigin(.5, spOY(sp)); spr.sp = sp;
    G.defs.push({ c, sp, role: SPECIES[sp].role || 'melee', el: SPECIES[sp].type, x: px, y: py, post: [px, py], hp: max, max, cd: 0, spr, dir: 'down' }); });
  if (G.defs.length) toast(`${G.defs.map(d => d.c.name).join(' and ')} stand${G.defs.length === 1 ? 's' : ''} guard at the crystal.`, 2600); }
function defTick(sc, G, dt) { for (const D of G.defs || []) { if (D.down || !D.spr.active) continue; D.cd -= dt; D.spr.setDepth(D.y);
    const foes = sc.wilds.filter(w => w.raid && w.hp > 0 && (Math.hypot(w.x - G.x, w.y - G.y) < DEF_GUARD || Math.hypot(w.x - D.x, w.y - D.y) < 70));
    let f = null, fd = 1e9; for (const w of foes) { const d = Math.hypot(w.x - D.x, w.y - D.y); if (d < fd) { fd = d; f = w; } }
    const ranged = D.role === 'ranged' || D.role === 'magic', want = ranged ? 80 : 20, spd = 70 * dt;
    const go = (tx, ty) => { const dx = tx - D.x, dy = ty - D.y, d = Math.hypot(dx, dy) || 1; D.dir = sc.dirOf(dx, dy, D.dir); D.x += dx / d * Math.min(spd, d); D.y += dy / d * Math.min(spd, d); D.spr.setPosition(D.x, D.y); if (sc.anims.exists(D.sp + '_walk_' + D.dir)) D.spr.play(D.sp + '_walk_' + D.dir, true); };
    const idle = () => { const k = D.sp + (sc.anims.exists(D.sp + '_idle_' + D.dir) ? '_idle_' : '_walk_') + D.dir; if (!D.act && sc.anims.exists(k)) D.spr.play(k, true); };
    if (!f) { if (Math.hypot(D.post[0] - D.x, D.post[1] - D.y) > 3) go(D.post[0], D.post[1]); else idle(); continue; }
    if (fd > want) { go(f.x, f.y); continue; }
    D.dir = sc.dirOf(f.x - D.x, f.y - D.y, D.dir); if (D.cd > 0) { idle(); continue; }
    D.cd = monCd(D.role, monStatOf(D.c, 'spd')) / 1000; D.act = 1;
    if (sc.anims.exists(D.sp + '_atk_' + D.dir)) { D.spr.play(D.sp + '_atk_' + D.dir); D.spr.once('animationcomplete', () => { D.act = 0; }); } else D.act = 0;
    const pow = monStatOf(D.c, 'pow');
    if (!ranged) sc.time.delayedCall(170, () => { if (f.hp > 0 && !D.down) sc.hitWild(f, dmgCalc(pow * (D.role === 'tank' ? 1 : MON_ROLE_MUL.melee), wDef(f)), D, false, { el: D.el, st: ST_CHANCE }); });
    else sc.shoot(D.x, D.y - 12, f.x - D.x, f.y - 8 - (D.y - 12), { spd: D.role === 'magic' ? 130 : 190, col: EL.col[D.el] || 0xF4E8CC, r: D.role === 'magic' ? 3 : 2, dmg: pow * MON_ROLE_MUL[D.role], splash: D.role === 'magic' ? 22 : 0, from: 'tower', src: D, el: D.el, st: ST_CHANCE, fx: SPECIES[D.sp].fx }); } }
// a raid foe with a defender close by fights it instead of marching on (true = handled)
function raidFoeDef(sc, G, w, dt) { const D = (G.defs || []).filter(D => !D.down).sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0];
  if (!D) return false; const d = Math.hypot(D.x - w.x, D.y - w.y); if (d > 60) return false;
  const RL = WILD_ROLE[w.en.role] || WILD_ROLE.melee, reach = w.en.role === 'ranged' ? 60 : 20; w.dir = sc.dirOf(D.x - w.x, D.y - w.y, w.dir);
  if (d > reach) { const spd = RL.spd * (w.en.spd || 1) * (w.slowT > 0 ? .45 : 1) * stMul(w, 'move'); sc.moveBy(w, (D.x - w.x) / d * spd * dt, (D.y - w.y) / d * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); if (w.aura) w.aura.setPosition(w.x, w.y); return true; }
  sc.idleMon(w, w.spr); w.rt = (w.rt || 0) - dt;
  if (w.rt <= 0) { w.rt = 1.4; w.spr.play(w.spr.sp + '_atk_' + w.dir, true); const dmg = dmgCalc(wAtk(w) * elMult(wEl(w), D.el), monStatOf(D.c, 'def')); D.hp -= dmg; sc.floatNum(D.x, D.y - 26, dmg, '#ffb38a');
    D.spr.setTint(0xff9a9a); sc.time.delayedCall(150, () => D.spr.active && D.spr.clearTint());
    if (D.hp <= 0) { D.down = 1; D.hp = 0; if (sc.anims.exists(D.sp + '_faint')) D.spr.play(D.sp + '_faint'); sc.tweens.add({ targets: D.spr, alpha: .45, duration: 600 }); toast(`${D.c.name} is down!`, 1800); } }
  return true; }
function defEnd(sc, G, won) { let msg = ''; const L = G.defs || [];
  if (won && L.length) { const xp = DEF_XP * G.waves; for (const D of L) monXpGive(D.c, xp, RANCH_CAP()); msg = ` Your defenders earned ${xp} XP each.`; }
  for (const D of L) if (D.spr && D.spr.active) sc.tweens.add({ targets: D.spr, alpha: 0, duration: 600, onComplete: () => D.spr.destroy() });
  G.defs = []; return msg; }
// USE on the crystal: its health, the next raid, its defenders and growing it
function openCrystal(pick) { const R = raidS(), c = R.chp == null ? 1 : R.chp, next = R.next ? Math.max(0, R.next - S.day) : null, lv = crystalLv(), up = CRYSTAL_UP[lv + 1];
  R.def = (R.def || []).filter(id => id !== (S.mon && S.mon.id) && monAll().some(m => m && m.id === id));
  const card = m => `<span style="display:flex;justify-content:center;pointer-events:none">${denSpr(m, 1)}</span>`;
  if (pick != null) { const have = new Set(R.def), list = monAll().filter(m => m && m !== S.mon && SPECIES[m.sp] && !have.has(m.id)).sort((a, b) => b.lv - a.lv);
    return modal(`<h2>Choose a defender</h2><p>Who should stand guard at the crystal? Send your strongest: raid foes are about level ${raidLv(false)}.</p><div style="display:flex;flex-wrap:wrap;gap:4px;justify-content:center">${list.map(m => `<button class="mbtn" data-def="${m.id}" style="width:30%;min-width:92px;padding:4px 2px;line-height:1.15;flex-direction:column;align-items:center">${card(m)}<span style="display:block;font-size:13px">${m.name}</span><small style="display:block">Lv ${m.lv} · ${SPECIES[wSp(m)].type}</small></button>`).join('') || '<p class="dtip">No other Bloombeasts yet: the one beside you fights with you anyway.</p>'}</div><div class="row" style="justify-content:flex-end"><button class="mbtn" id="cBack">Back</button></div>`, () => {
      document.querySelectorAll('#mbox [data-def]').forEach(b => b.onclick = () => { R.def[pick] = +b.dataset.def; R.def = R.def.filter(x => x != null); sfx('click'); save(); openCrystal(); });
      $('cBack').onclick = () => openCrystal(); denAnim(); }); }
  const slot = i => { const id = R.def[i], m = id != null && monAll().find(q => q && q.id === id);
    return m ? `<div class="row shop">${card(m)}<span><b>${m.name}</b><br><small>Lv ${m.lv} · ${SPECIES[wSp(m)].type} · ${SPECIES[wSp(m)].role || 'melee'}</small></span><button class="mbtn" data-swap="${i}">Change</button><button class="mbtn" data-rm="${i}">Send home</button></div>`
      : `<div class="row shop"><span><b>Empty guard post</b><br><small>A Bloombeast here fights at the crystal in every raid</small></span><button class="mbtn go" data-swap="${i}">Choose</button></div>`; };
  const lack = up ? costLack(up) : [];
  modal(`<h2>Settlement Crystal</h2><p>It hums faintly. Raids come for it: build Watchtowers, Ember Braziers and Frost Spires nearby. Place Bramble, Honeycomb and Spore Traps on routes into town. Shelter Bloombeasts here to guard it.</p>
    <div class="row shop"><span><b>Level ${lv}</b><br><small>${crystalHp()} health · ${lv} guard post${lv === 1 ? '' : 's'}</small></span></div>
    <div class="row shop"><span><b>Health</b><br><small>${Math.round(c * 100)}%${c < 1 ? ' · mends a fifth each morning' : ''}</small></span>${c < 1 ? `<button class="mbtn go" id="cMend"${invCount('crystal') ? '' : ' disabled'}>Mend (1 crystal)</button>` : ''}</div>
    <div class="row shop"><span><b>Next raid</b><br><small>${next == null ? 'Not yet' : next === 0 ? 'Tonight at 8 pm!' : `In ${next} day${next === 1 ? '' : 's'}`} · ${S.raidsWon || 0} beaten · foes about level ${raidLv(false)}</small></span></div>
    <h3 style="margin:8px 0 2px">Defenders</h3>${Array.from({ length: lv }, (_, i) => slot(i)).join('')}
    ${up ? `<div class="row shop"><span><b>Grow it to level ${lv + 1}</b><br><small>One more guard post and half again its health. ${Object.entries(up).map(([k, n]) => k === 'gold' ? `${n}g` : `${n} ${itemName(k)}`).join(', ')}${lack.length ? `<br>Still needs ${lack.join(', ')}` : ''}</small></span><button class="mbtn go" id="cUp"${lack.length ? ' disabled' : ''}>Grow it</button></div>` : '<p class="dtip">The crystal is fully grown.</p>'}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    const b = $('cMend'); if (b) b.onclick = () => { if (!invCount('crystal')) return; invRemove('crystal', 1); R.chp = Math.min(1, c + .5); sfx('heal'); save(); openCrystal(); };
    const u = $('cUp'); if (u) u.onclick = () => { if (costLack(up).length) return; costPay(up); R.clv = lv + 1; sfx('level_up'); save(); ui(); toast(`The crystal grows: level ${lv + 1}.`, 2400); openCrystal(); };
    document.querySelectorAll('#mbox [data-swap]').forEach(b => b.onclick = () => openCrystal(+b.dataset.swap));
    document.querySelectorAll('#mbox [data-rm]').forEach(b => b.onclick = () => { R.def.splice(+b.dataset.rm, 1); save(); openCrystal(); });
    denAnim(); }); }

// Native transparent sprites shared by the village, placement preview and recipe cards.
ASSETS.tw_brazier = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAAbCAYAAAB1NA+iAAAFhklEQVQ4yyXS/2/cdR3A8ef78633tXfXu67fjrp16+bd1iFtGV23qnRfiAzISJjrJJo5FYwYDeISJZEMv5EY0EQjBjMGUeIkkAnoYCCTDd1WtuxL7dpune1G1660d+21ve9fPp+XP/D4Gx6qu95ERKhxaVhVGhOa4ulqhypDKJcUXi/yhZMhJfuTPPWWhaHbXMgrMiWHTFlQW6JVOAqUabB1VqMGqAg0Ris0LLdxBLl2RVOmJXj88GreZCDjsFw5zBUrqJ4Gk2jIQ7ygeLgzS3XA4caULm5T8eqbHtUZK6OsCpblkFmyidSYbIoKz46bnJgTtLDPhVeEDvFSLCsKBSGzpOMYom5vLdJc74hdNiVbKuFoNoWsw0PDXg7Pm+TR0NI2/K4xw6VpndjfivzzdA2q5FMfnQ8QDWtye49DfXWFxESYaJ1HLJ/O/toczzcVuCEutLK/msOTQfbeO8HUNkWdryCJYlFWB7ISa7NhV4R4l9AQsTHcmrI0cCvQAMvjxtDsAtGQzcUrPsYyLra2FSikSjQ2C/4+PyiNYknHJSWZndbYcekr6mu/v8pnnptg9OAE6kIQ3m9v5hF9gnNTbunZY6FyZbRWwXigB2byTD/xb8KbA9z8qMTAVYP6qpI6ZQR5L+MCOfYE8ksQgZMxt8hv/CIjt4kMbBSRgyKJ74qcWyWytFbkKY/8fVVAQJCdEUBQj/T18u5/itzdbQrDn/Bj/Qqrvwd0dcCaPtB9sHAGDv2Jjw/Ds85aFps9DA5VsacXpUZ+0cKDz9fJyG8TnE4to/8UxJvcWA0Z7OBKrOoIzuQgldEcg7MVVqwXtkUm2fTTKAM/u6AUdNPeXiUtZpId8Syx9jBZK4LKZMhVqlAVG69byFoa1sIswwMLfHAjzJQKce7sotLXf3aF/PkHJU5czJCeCeJPpLk+Mkf/h3lMn02lUuToX5KouSJqVhic9LOkHH69N8/lm54D+s47ggeKc1lGEzrxJpvt6ywKPg97HnPhLmdY5hfu31dHeiZPT4vB1bTDtfkyRsHG71IotM384ZspaQkX2fVCEz/sSrGxvsS1lM1CRaFrioBhc5vP5OysyTMnA7zyaIJUTvHoS81KdX3OS/+lDYAbOEp16PPcu2ZR7mnXqbj8OIU8ZjHDPwYMjo3VqJx5AmbvB8qIvIuRSLYBA8A8oFhKtfPXfg/u9ABbN0A6XeL0VY0jg23AAqD4lI81LdtQ9at2c0ddmpUr4rxz4px8u68HRzOIuMsYfh/FfAGtbJPMGmCXeOWtfh7/xn3q7eMfMDCeR3PmJ/j+vl080LuO2poAGAYWNr7alVgqgN8TJRxtxWUKjqYTCgbY9+RjvH78ZW5NJ1Gg43G1kStkAZ31rVFxeT18ecudJBZTOGiErCqO9g+RzWW5PDqlKk6FkN9PKj2K4Xa3k711COYzdNz3c9n74F1MziTYvX0LRwYPkS7O8NU7n2R6cZ6mSJijnkH58PwbSilFJNSJ6lr3EP2X+zG1ENs3r5WGWj+xFXHmqv/F3Mx1LNuNsczN8vJOzg79l2K+wnunhtVSTrFrawda/+XXgUl6u2Lyk+/sIFdysIw8O1bvxm+sxeuOcc/yhwl6NQp5m8e/vp3ejXGBIV57/wj6/m/9iJmEKV+8q5VPEoucH76JZirKaQfdieA3w2QXK1wcu8HYRAJdQbXfS3JOP5BcGHra+NUfn2Fw8262dMUYnUzSEW+k70sdFB0bbBvb1ig5Nt2dnRx0ShiG4u4Nqxi/PoNSCgNgeHya514+zvjH02zasI6xyTSJ5CIuj4myhWypQqo2QNmxePG1M0TrR7iVSAOuT1sFXY0sFG4B0FTbLeGgG5SB4KCJQjQNXVMkkvNMJv6nYA6AM8de4P+uc37L4ZGnSAAAAABJRU5ErkJggg==';
ASSETS.tw_frost = 'data:image/png;base64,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';
ASSETS.tw_honey = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAALCAYAAAB24g05AAACfUlEQVQozwXBbUzMcQDA8e/vrq5D19XVzi09XbuObhEVhpBZW3iheai0PL2whDEzIxsvmI3plVcY44XNMKswtmxmrOlBSGUoEqfrHtJd3XXn/7+7n89HwGpu3XBx4ryRoHMuUexcax6UfrfKjVaTcFjiZFpnZW2lSv2luNi4rUa+7ngumvbXMPP3H0JKANi9zyF1WWH8j+ysWOgmkqphZbYgJhJpe6USmx6l7MAlDu1xc/9BLnXHT4hd29IRjZfz+NiTTG5WSI75DBzRJ/MhAHsdI+TOeIgnwlBWGXeeBkhfXkFhbjGD3h6Gf7bS92StEFIuZXNRkrQ7omwt9GL1/SJaYMOW7YeUAGTY8XSFkMNj6JAcHZqDN6YjGLTS2X1ViCsnV8klBgVT0ixlmVGYk8TMj0E8OZWoH94Rz8rHGPrBguwpyCkAJYljTS4aDufQ5dKi8X1ViIUEnS++Qb4HbGHmVVURfv4Ca8oUZm8fyaUOXBEbwfB8Xj6cYFHBLF5fAhMDEUSxpVTW2/3o1lfzb+o79D6jfFUaa3ZEITUP0q30nG3HolExm2Ekxcif8ULGPYJTbSES+if6hLQ3yP7GErDUUl1hoMjZDuOS6xdGyLf/obJaC8lR0JfSc8+HYVpwuzeGJ/RJiA0by9GZPkubdQsRVyJ1y3oZ6I9jNSkkBFLxTQaxLFap2qnh4ukpzpyysr05RutbkwBIKC6ZYHTYLL44H0tnWwot62J0eow4Z8zoDQoaUwYv3yis1nczMLaYuzdH8QcyeNo4yK9gGgIkRTmbOLisg8vvKihJ+y3fuw1iMqJFVaKoihZzqsq5nX7Z0pEpfrr0IAHFjMY4zH8n5A81t0LmJQAAAABJRU5ErkJggg==';
ASSETS.tw_spore = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAALCAYAAAB24g05AAAChElEQVQozwXBWUjTcQDA8e9vbpnONt08KlP3N9c0rS0rjweNlDLpQGIYRBqFVGggBEX1UEYHoT0UaD10SNRDFyZldEhmlmBlZQxRw7Ry5pVL3Iabtn59PlhXJGJOyQQk9jw77RLKl7Si1do4tfOiPFNQL5NDdkgAjLDvSAzgZImSSpo5CqAasCMlmOMKKDqIVJFPXU6jlG0T8m3pT/nhXLfMN1VKgLyNNkACG1AUG+JCbRznqxdSWTYjh3xTDHcbOWF9Qoo5iEdXvpOYE4YvIAm4I2j4dgtPxnEM/5K4XpskDp1+iXpiPJgFhPB5wIkvZoR3LRa8xgD9/vnEW5cRtlgy1OTGYjMi/FE4HJGo/7rwqDuRqjlEbm42WYU9sqtrMfapm2hjp6hsPIohJpi1xmSUIB0fZ6d472omd34hDw5c5VJDGy/Ci1EH9ELtC/XI1x2h1CY4SE5VMSngWv5DitrjqTm8mW17ilmelYUI85Ckt3G35RWKLg11IJ3e6U4ZtMlmqgrRzPGu6w/t/e/xik+c6KhhzZpp0kwK3jEfiX27ubPrJi1vnLC6icvjx9D5R8lRJxG0JXJRlbJwlh/rGxgXQ9hLLThGnrK/TIVztpWK6mdEqmP51e9HE63jmeseOdv7sXii+fdLILausDI6I+SNkyaef3HS3DeMkq5nnlDh6NVhWuRDn9yFuy+THscA68wRlGQlUHLWhfSohBiqMJBQl8b98gn5+auW7GgNk6q/jI2oyM4PJTJcUnd7BovpD9YQA08H58hInaaiPkrsX+1GPC5JYGIslr3NfrR6wVKDJDNGysFJwUrFS6hG0t4bgTl8lo7fgsFpjXC7vEjpoHLdKv4DvbX/JA75y3YAAAAASUVORK5CYII=';
ASSETS.tw_trap = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABAAAAALCAYAAAB24g05AAACiElEQVQozwXBaUiTYQDA8f+zvZu6uebUTZ3zyDzSZCFUBFYfrEgoKdFUTArKiIKIUKygsAwiiCALIvJTp0IhdNIHTUrtAjuMsMwOtaYzm/luXu+cT7+fvmw9TIa5qSq3E0jSuOyu586ndgBK8gvpG94EXGDjKr2Mj046NTyWw56qTCyGNPThfoRJ2UBU0gzuTI3nf36yXK5jf0q81KYEDW+/iLpa5JTyi/zUIgq2vxAasVRXBvk0EKK0OBMBW8h2f5MHD6k86tWxv6OazbkRTP7VOJpzHV9QxTyeihLlwZwwTnZoF/sa+kVC8jTz6jRCyu1k29IxZHVIk02lzOLCGFDoV8206N7jGDFhci4gfFaS05ws2/CEXF0lfT1WPnrnhSLEHbJSi2k8nEvXSCvPBkO8eh1JRpyk40ARd3tvoPrDKVnv4uUDHcdPmrl0vovHvTa0QBTCkbiXphPIp96HdN9ORDdr5sGt1VzpvsZ4fwwPu00YIgJYEgO4XPMM9SRQuk3h91cnvlE7+ooligxb7EFljsFuOzWn/nHucRedT5zMLszRWLeG4QE4M13IzkAB/1KHGbJ/x9M/gdb3R+iykjVGnmuowTBiCj20fgywNb2GnJVB4hOg8ek9YowhViyKJVbOoevJpqUpijxjNI54gxRmfR715Sa5o8jI6WY/fROSqgoLA399tLUZiDRInPleBjvTSHFI1KXfOJIezWinibKr4ULsXpFBuNUol8VpTI5Z2eSWTPgXePNDUlxuI0zRaLkZJNrl55VtmpnXdvwRGhEejdq1n4XiWKRwtj1NoPeCTk/r91mZYlvAO2lktGUMpOTDr0iSfBZeDDiwBkPi3WwG8mIzx+7Df4xqBpiGOpwyAAAAAElFTkSuQmCC';
ASSETS.tw_watch = 'data:image/png;base64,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';

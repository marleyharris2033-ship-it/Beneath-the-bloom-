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
const RAID_FIRST = 2, RAID_EVERY = [6, 8], RAID_AT = 20 * 60, RAID_TILL = 25 * 60, RAID_MEND = .2, RAID_CRYSTAL_HP = 400;
const TOWER = { tw_watch: { name: 'Watchtower', r: 88, cd: 1.1, dmg: 1, shot: 1, desc: 'A raid defence: shoots the nearest foe within five tiles during a night raid.' },
  tw_brazier: { name: 'Ember Brazier', r: 56, cd: 2.4, dmg: 1.6, burst: 34, desc: 'A raid defence: bursts fire over every foe near it during a night raid.' },
  tw_trap: { name: 'Bramble Trap', r: 12, cd: .9, dmg: .4, slow: 1, desc: 'A raid defence: slows and scratches foes that cross it.' } };
for (const [id, T0] of Object.entries(TOWER)) { ITEMS[id] = { name: T0.name, icon: id, place: 'obj', w: 1, stack: 20, sell: 30, desc: T0.desc }; OBJ_TEX[id] = id; }
ITEMS.raid_crystal = { name: 'Settlement Crystal', icon: 'raid_crystal', place: 'obj', w: 2, stack: 1, desc: 'Grown from the seed Hollis found at the Rootgate. Night raids come for it: build defences round it. USE on it to see how it is.' }; OBJ_TEX.raid_crystal = 'raid_crystal';
RECIPES.push({ out: 'tw_watch', n: 1, need: { wood: 40, stone: 10, copper_bar: 2 } }, { out: 'tw_brazier', n: 1, need: { stone: 25, coal: 4, iron_bar: 1 } }, { out: 'tw_trap', n: 2, need: { fiber: 15, wood: 5 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Village') || CRAFT_TABS[0]; t[1].push('tw_watch', 'tw_brazier', 'tw_trap'); }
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
function raidPool() { const won = S.sh && S.sh.won, keys = [...new Set([...(RW_POOL[5] || []), ...(RW_POOL[7] || []), ...(won ? (RW_REG.hollows.pool[5] || []).concat(RW_REG.hollows.pool[7] || []) : [])])];
  return keys.filter(k => EN[k] && !EN[k].root && ASSETS[k]); }
function raidFoe(sc, k, tx, ty, lv, elite) { const E = EN[k], RL = WILD_ROLE[E.role] || WILD_ROLE.melee, x = tx * T + 8, y = ty * T + 12;
  const w = { sp: k, en: E, x, y, dir: 'down', t: 1, lv, cool: 0, act: null, aggro: false, ...foeStats(lv, RL, E), home: [x, y], zone: { x0: tx - 1, y0: ty - 1, x1: tx + 1, y1: ty + 1 }, raid: true };
  const D = DIFF[S.diff] && diffOpen(S.diff) ? DIFF[S.diff] : DIFF.normal; if (D.lv) { w.lv += D.lv; Object.assign(w, foeStats(w.lv, RL, E)); w.max = Math.round(w.max * D.hp); w.atk *= D.atk; }
  if (elite) { w.max = Math.round(w.max * 2.2); w.atk *= 1.3; w.elite = 1; }
  w.hp = w.max; w.spr = sc.add.sprite(x, y, k, 0).setOrigin(.5, RWM.base / RWM.cell); w.spr.sp = k; w.spr.en = true; w.spr.play(k + '_idle_down'); w.spr.setAlpha(0); sc.tweens.add({ targets: w.spr, alpha: 1, duration: 500 });
  if (elite) w.aura = sc.add.ellipse(x, y, 22, 7, 0xB07BE0, .35).setDepth(-2).setBlendMode(Phaser.BlendModes.ADD);
  sc.wilds.push(w); return w; }
// starting a raid on the farm
function raidStart(sc, P) { const R = raidS(), tut = !P && R.tut !== 'done'; let tx, ty;
  if (P) [tx, ty] = P;   /* the Proving Grounds' practice (src/places.js) */
  else if (tut) { [tx, ty] = [76, 97]; }   /* Hollis's campfire */
  else { const c = raidCrystal(); if (!c) { R.next = S.day + 1; save(); questUi(); toast('Something moved at the edge of the woods, then went away. Place the Settlement Crystal before the next raid.', 4200); return; } tx = c[0] + 1; ty = c[1]; }
  rwAnims(sc); if (!P) { R.last = S.day; save(); }
  const won = S.raidsWon || 0, waves = tut ? 3 : Math.min(6, 3 + Math.floor(won / 2)), lv = Math.max(3, S.hero.lv - 1);
  const max = tut || P ? 1e9 : Math.round(RAID_CRYSTAL_HP * (1 + won * .15)), hp = tut ? max : Math.max(1, Math.round(max * (R.chp == null ? 1 : R.chp)));
  const G = sc.raid = { tut: tut || !!P, practice: !!P, wave: 0, waves, lv, q: [], qt: 0, pause: 2.5, tx, ty, x: tx * T + 8, y: ty * T + 8, hp, max, spawns: raidSpawns(sc, tx, ty, 17), cd: {}, temp: [], pool: raidPool(), kills: 0 };
  if (tut || P) for (const [dx, dy] of [[-3, -1], [3, -1], [0, 3]]) { const x = (tx + dx) * T + 8, y = (ty + dy + 1) * T; G.temp.push({ k: 'tw_watch', x, y: y - 8, spr: sc.add.image(x, y, 'tw_watch').setOrigin(.5, 1).setDepth(y - 2) }); }
  raidUi(G); SND.jingle && SND.jingle('quest');
  if (P) toast('Raid practice: three waves. Keep them off the training post!', 2600);
  else if (tut && sc.guide) sc.guideTalk([["{worried}There. Hear that? Out past the road. Something's coming for the camp.", "{idea}I've put up three old watchtowers round the fire. They'll shoot anything that comes close.", "{think}You and your Bloombeast catch whatever gets past them. Keep them off the fire!"]], null);
  else toast('A night raid! Foes are coming for the crystal.', 3200); }
function raidUi(G) { let el = $('raidUI'); if (!G) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'raidUI'; document.body.appendChild(el); }
  const alive = window.scene ? scene.wilds.filter(w => w.raid && w.hp > 0).length + G.q.length : 0;
  el.innerHTML = `<b>${G.tut ? 'Defend the camp' : 'Night raid'}</b><span>Wave ${Math.max(1, G.wave)} of ${G.waves}${alive ? ` · ${alive} foe${alive === 1 ? '' : 's'}` : ''}</span>${G.tut ? '' : `<i><i style="width:${Math.round(100 * G.hp / G.max)}%"></i></i>`}`; }
// the first raid and placing the crystal are the end of chapter 2's story, so they sit in the main quest box
const raidMain = () => raidOpen() && (raidS().tut !== 'done' || (!raidCrystal() && !!invCount('raid_crystal'))) ? raidQuest() : '';
// every frame on the farm
function raidTick(sc, dt) { if (sc.scene.key !== 'farm' || S.run) return; const G = sc.raid;
  if (!G) { if (raidDue() && S.time >= RAID_AT && S.time < RAID_TILL && !modalOpen() && !sc.sleeping && !document.body.classList.contains('talking') && !document.body.classList.contains('cine')) raidStart(sc); return; }
  if (G.done) return;
  if (sc.sleeping) return raidEnd(sc, 'ko');
  if (G.practice && S.hero.hp <= 1) return raidEnd(sc, 'lost');
  // waves
  if (!G.q.length && !sc.wilds.some(w => w.raid && w.hp > 0)) { if (G.wave >= G.waves) return raidEnd(sc, 'won');
    G.pause -= dt; if (G.pause <= 0) { G.wave++; G.pause = 4; const n = 3 + G.wave * 2 + Math.floor((S.raidsWon || 0) / 2);
      for (let i = 0; i < n; i++) G.q.push(G.pool[Math.floor(Math.random() * G.pool.length)] || 'en_wolf');
      if (G.wave === G.waves) G.q.push('elite:' + (RW_REG[S.sh && S.sh.won ? 'hollows' : 'rootwood'].elite));
      toast(`Wave ${G.wave} of ${G.waves}!`, 1800); raidUi(G); } }
  if (G.q.length && (G.qt -= dt) <= 0) { G.qt = .7; let k = G.q.shift(), el = false; if (k.startsWith('elite:')) { k = k.slice(6); el = true; } if (!EN[k] || !sc.textures.exists(k)) k = 'en_wolf';
    const [sx, sy] = G.spawns[Math.floor(Math.random() * G.spawns.length)]; raidFoe(sc, k, sx, sy, G.lv + G.wave - 1, el); raidUi(G); }
  // defences: Hollis's temporary towers in the first raid, your own placed ones after
  const towers = G.temp.map(t => ({ k: t.k, x: t.x, y: t.y, key: 'tmp' + t.x + ',' + t.y }));
  if (!G.tut) for (const [k, o] of Object.entries(S.objs)) if (o && TOWER[o.t]) { const [x, y] = k.split(',').map(Number); towers.push({ k: o.t, x: x * T + 8, y: y * T + (o.t === 'tw_trap' ? 8 : -4), key: k }); }
  const foes = sc.wilds.filter(w => w.raid && w.hp > 0), tDmg = 6 + G.lv * 1.8;
  for (const t of towers) { const D = TOWER[t.k]; if ((G.cd[t.key] = (G.cd[t.key] || 0) - dt) > 0) continue;
    const near = foes.filter(w => Math.hypot(w.x - t.x, w.y - 8 - t.y) < D.r); if (!near.length) continue; G.cd[t.key] = D.cd;
    if (D.shot) { const w = near.sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))[0]; sc.shoot(t.x, t.y - 14, w.x - t.x, w.y - 10 - (t.y - 14), { spd: 220, col: 0xF4E8CC, r: 2, dmg: tDmg * D.dmg, from: 'tower', src: { x: t.x, y: t.y }, fx: 'pebble_hit' }); }
    else if (D.burst) { sc.fx(t.x, t.y - 6, 'fire_claw'); for (const w of near) if (Math.hypot(w.x - t.x, w.y - t.y) < D.burst) sc.hitWild(w, Math.round(tDmg * D.dmg), { x: t.x, y: t.y }, false, { el: 'Ember', st: .25 }); }
    else if (D.slow) for (const w of near) { sc.hitWild(w, Math.max(1, Math.round(tDmg * D.dmg)), { x: t.x, y: t.y }, false, { el: 'Leaf', kb: .01 }); w.slowT = 1.2; } }
  for (const w of foes) if (w.slowT > 0) w.slowT -= dt;
  if (G.hp <= 0) return raidEnd(sc, 'lost');
  if ((G.ui = (G.ui || 0) - dt) <= 0) { G.ui = .5; raidUi(G); } }
// a raid foe that isn't fighting you marches on the target and hits it (called from Farm.combat; true = handled here)
function raidMove(sc, w, dt, dp) { const G = sc.raid; if (!G || G.done) return false;
  const dm = sc.mon && !S.mon.down ? Math.hypot(w.x - sc.mon.x, w.y - sc.mon.y) : 1e9; if (w.aggro || dp < 60 || dm < 46) { if (!w.aggro) { w.aggro = true; w.target = dm < dp ? 'mon' : 'hero'; } return false; }
  const dx = G.x - w.x, dy = G.y + 6 - w.y, d = Math.hypot(dx, dy) || 1, RL = WILD_ROLE[w.en.role] || WILD_ROLE.melee, spd = RL.spd * (w.en.spd || 1) * (w.slowT > 0 ? .45 : 1) * stMul(w, 'move');
  w.dir = sc.dirOf(dx, dy, w.dir);
  if (d > 20) { sc.moveBy(w, dx / d * spd * dt, dy / d * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); if (w.aura) w.aura.setPosition(w.x, w.y); return true; }
  sc.idleMon(w, w.spr); w.rt = (w.rt || 0) - dt;
  if (w.rt <= 0) { w.rt = 1.4; w.spr.play(w.spr.sp + '_atk_' + w.dir, true); G.hp = Math.max(G.tut ? 1 : 0, G.hp - Math.round(wAtk(w) * .6)); sc.fx(G.x, G.y - 8, w.en.fx || 'rock_smash');
    const t = $('raidUI'); if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } }
  return true; }
function raidReward(half) { const won = S.raidsWon || 0, g = Math.round((180 + 60 * won) * (half ? .5 : 1)), got = [`${g}g`]; S.gold += g;
  if (!half) { if (invRoom(treatId(1), 2)) { addItem(treatId(1), 2); got.push('2 Bud Treats'); } const els = Object.keys(RUNE_GEM), r = runeId(els[Math.floor(Math.random() * els.length)], won >= 3 ? 1 : 0); if (invRoom(r)) { addItem(r, 1); got.push(itemName(r)); } }
  return got.join(', '); }
function raidEnd(sc, how) { const G = sc.raid, R = raidS(); if (!G || G.done) return; G.done = true;
  for (const t of G.temp) t.spr.destroy(); for (const w of sc.wilds.filter(w => w.raid)) { w.hp = 0; if (w.aura) w.aura.destroy(); sc.tweens.add({ targets: w.spr, alpha: 0, duration: 600, onComplete: () => { w.spr.destroy(); const i = sc.wilds.indexOf(w); if (i >= 0) sc.wilds.splice(i, 1); } }); }
  raidUi(null); sc.raid = null; const tut = G.tut;
  if (G.practice) { if (how === 'won') { stat('pgraid'); S.gold += 50; toast('Practice done! +50g. The real thing comes at night.', 3000); } else if (how !== 'won') toast('Practice over.', 2000); save(); ui(); return; }
  if (how === 'won') { S.raidsWon = (S.raidsWon || 0) + 1; stat('raid'); R.chp = G.tut ? R.chp : G.hp / G.max; const got = raidReward(false); SND.jingle && SND.jingle('chief');
    if (tut) { R.tut = 'done'; R.next = S.day + RAID_EVERY[0]; R.chp = 1; save(); questUi();
      if (sc.guide) sc.guideTalk([["{happy}That's the last of them. Well fought, you two.", "{think}They came up out of the roots, didn't they. Same as that night.", "{idea}Wait. There was something glowing at the foot of the Rootgate when we ran past. Here.", "{happy}A crystal seed. The tree must have dropped it. Plant it on the town ground and it'll grow into something that keeps the valley safe. Or at least gives them something to aim at that isn't us.", "{wink}They'll be back, mind. Build some defences round it. Bram can help with the metal."]], () => { addItem('raid_crystal', 1); toast(`+${got}. The Settlement Crystal is in your inventory: place it on the town ground.`, 4200); ui(); save(); });
      else { addItem('raid_crystal', 1); toast(`Raid beaten! +${got}, and a Settlement Crystal.`, 3600); } }
    else { R.next = S.day + RAID_EVERY[0] + Math.floor(Math.random() * (RAID_EVERY[1] - RAID_EVERY[0] + 1)); toast(`The raid is beaten! +${got}.`, 3600); }
    ui(); save(); return; }
  if (how === 'lost') { R.chp = .25; R.next = S.day + RAID_EVERY[0]; save(); questUi(); toast('The crystal cracked and the raiders fled with the dawn. Mend it before the next raid (USE on it with a crystal).', 4600); return; }
  // knocked out: settled on its own, like a missed raid
  if (tut) { R.last = null; save(); return; }   /* the first raid waits for you */
  raidAuto(); }
// a raid you weren't there for (asleep, away, knocked out): enough defences hold it
function raidAuto() { const R = raidS(); if (!raidOpen() || R.tut !== 'done') return;
  let pow = 0; for (const o of Object.values(S.objs || {})) if (o && TOWER[o.t]) pow += o.t === 'tw_brazier' ? 1.5 : o.t === 'tw_trap' ? .5 : 1;
  const need = 3 + (S.raidsWon || 0) * .5; R.last = S.day; R.next = S.day + RAID_EVERY[0] + 1;
  if (raidCrystal() && pow >= need) { S.raidsWon = (S.raidsWon || 0) + 1; const got = raidReward(true); R.chp = Math.max(.4, (R.chp == null ? 1 : R.chp) - .15); setTimeout(() => toast(`A raid came in the night and your defences held. +${got}.`, 4200), 2600); }
  else { R.chp = Math.max(.1, (R.chp == null ? 1 : R.chp) - .4); setTimeout(() => toast(`A raid came in the night. With ${pow ? 'too few defences' : 'no defences'} the crystal took a beating. Build more round it.`, 4400), 2600); }
  save(); }
// the morning: a missed raid is settled, the crystal mends a little
function raidMorning() { const R = raidS(); if (!raidOpen()) return;
  if (raidDue() && R.tut === 'done' && S.time >= RAID_AT) raidAuto();   /* the raid night passed without you */
  if (R.chp != null) R.chp = Math.min(1, R.chp + RAID_MEND); }
// USE on the crystal
function openCrystal() { const R = raidS(), c = R.chp == null ? 1 : R.chp, next = R.next ? Math.max(0, R.next - S.day) : null;
  modal(`<h2>Settlement Crystal</h2><p>It hums faintly. Raids come for it, so build Watchtowers, Ember Braziers and Bramble Traps round it.</p>
    <div class="row shop"><span><b>Health</b><br><small>${Math.round(c * 100)}%${c < 1 ? ' · mends a fifth each morning' : ''}</small></span>${c < 1 ? `<button class="mbtn go" id="cMend"${invCount('crystal') ? '' : ' disabled'}>Mend (1 crystal)</button>` : ''}</div>
    <div class="row shop"><span><b>Next raid</b><br><small>${next == null ? 'Not yet' : next === 0 ? 'Tonight at 8 pm!' : `In ${next} day${next === 1 ? '' : 's'}`}</small></span></div>
    <div class="row shop"><span><b>Raids beaten</b><br><small>${S.raidsWon || 0}</small></span></div>`, () => {
    const b = $('cMend'); if (b) b.onclick = () => { if (!invCount('crystal')) return; invRemove('crystal', 1); R.chp = Math.min(1, c + .5); sfx('heal'); save(); openCrystal(); }; }); }

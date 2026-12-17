// ---------- Night raids (11 Dec 2026, the game plan: "Night raids (settlement crystal, warning, waves, defenders, repairs, towers)";
// the developer: "a few days after the chapter ends Hollis walks you through the first night raid, a small tower defence with temporary
// towers, ending with a protective crystal seed he finds at the Rootgate"). Every number a starting value, the developer's to tune.
// - The first raid comes RAID_FIRST days after the Hollows chapter ends (S.sh.end): at 8 pm foes come up the valley road and out of the
//   woods for Hollis's camp; Hollis has put up three temporary watchtowers round his campfire. You and your Bloombeast fight; the towers
//   shoot. Afterwards the tree drops a crystal seed at the Rootgate: the Settlement Crystal (`raid_crystal`), placed like any 2-tile piece.
// - Then a raid every RAID_EVERY days (warned in the quest box that morning), against the crystal. Defences you build (Recipes ›
//   Outdoors › Village): Watchtower (shoots the nearest foe), Ember Brazier (bursts over foes near it), Bramble Trap (slows and
//   scratches foes that cross it). Waves grow with each raid won. Win: gold, Bud Treats, a Runestone; S.raidsWon opens the Proving Grounds.
// - Miss one (asleep, away) and it is settled on its own: enough defences hold it for half the reward, too few and the crystal is hurt.
//   The crystal mends RAID_MEND of itself each morning; USE on it with a crystal mends half. A lost raid leaves it at a quarter.
// - S.raid (new field): { tut: 'done', next: day, chp: crystal health share 0-1, last: day of the last raid }.
const RAID_FIRST = 2, RAID_EVERY = [6, 8], RAID_AT = 20 * 60, RAID_TILL = 25 * 60, RAID_MEND = .2, RAID_CRYSTAL_HP = 3000;   /* 3000 (was 1200) and RAID_HIT .5 (was .8), 17 Dec 2026: the playtest bot's crystal fell in seconds once a few raiders reached it, so defences hardly mattered */
// raids are fought at the Sunken Hollows' strength (11 Dec 2026, the developer: "Why are they at the level of the first region after the end of
// the second?" and "I want this raid to be quite hard"): the Hollows' deep foes at its last room's level (or yours, if higher), a level more
// for every two raids won; more waves, more foes, elites from the third wave. Starting values, the developer's to tune.
const RAID_LV_CAP = 34, RAID_HIT = .5;
// 16 Dec 2026, the developer: "there was no phase for me to put any defence down", "the raid just started instantly when Hollis was giving me
// the description", "the raids need to be quite hard, send me enemies and more rounds, and more elites". Every number a starting value.
// A raid now opens with a preparation phase: RAID_PREP seconds (they only count down while no window or talk is open; Begin starts it early)
// to place, repair and upgrade defences and choose guards; the clock stands still while a raid is on, and nothing moves while someone talks.
const RAID_PREP = 90, RAID_TUT_TRAPS = 4, RAID_SPAWN_GAP = .5;
const RAID_WAVES = won => Math.min(10, 6 + Math.floor(won / 2));   /* was 4 + won/2, at most 7 */
const RAID_FOES = (wave, won, tut) => tut ? 4 + 2 * wave : 5 + 2 * wave + Math.min(8, won);   /* was 3 + 2 a wave (+2 + won x1.5 after the first) */
const RAID_ELITES = (wave, waves, won, tut) => tut ? (wave === waves ? 2 : wave >= 3 ? 1 : 0)
  : wave === waves ? Math.min(5, 3 + Math.floor(won / 3)) : wave >= 2 ? 1 + Math.floor((wave - 2) / 3) : 0;   /* was 1 from wave 3 and 2 on the last */
const raidDefItem = it => !!it && [...Object.keys(TOWER), ...Object.keys(DEFENCE)].some(k => ITEMS[k] === it);
const raidLv = tut => Math.min(RAID_LV_CAP, Math.max(RW_REG.hollows.lv[1] - (tut ? 2 : 0), S.hero.lv - (tut ? 2 : 0)) + (tut ? 0 : Math.floor((S.raidsWon || 0) / 2)));
// the crystal's level (S.raid.clv, new field): each level shelters one more Bloombeast defender and gives the crystal more health
const CRYSTAL_UP = { 2: { gold: 2000, crystal: 8, iron_bar: 10, mirewillow_log: 20 }, 3: { gold: 5000, crystal: 15, gold_bar: 8, bog_pearl: 5 }, 4: { gold: 10000, crystal: 25, gold_bar: 15, amber: 10 } };
const crystalLv = () => Math.min(4, (S.raid && S.raid.clv) || 1), crystalHp = () => Math.round(RAID_CRYSTAL_HP * ((S.raid?.fought||0)>=1?1.1:1) * (1+fortStats().wall/100) * (1 + .5 * (crystalLv() - 1)) * (1 + .1 * (S.raidsWon || 0)));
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
ITEMS.raid_crystal = { name: 'Settlement Crystal', icon: 'raid_crystal', place: 'obj', w: 2, stack: 1, desc: 'Grown from the Rootgate’s Crystal Seed. Night raids come for it: build defences round it. USE on it to see how it is.' }; OBJ_TEX.raid_crystal = 'raid_crystal';
RECIPES.push({ out: 'tw_watch', n: 1, need: { wood: 40, stone: 10, copper_bar: 2 } }, { out: 'tw_brazier', n: 1, need: { stone: 25, coal: 4, iron_bar: 1 } }, { out: 'tw_trap', n: 2, need: { fiber: 15, wood: 5 } });
RECIPES.push(
  { out:'tw_frost', n:1, need:{ crystal:3, stone:30, iron_bar:3 } },
  { out:'tw_honey', n:2, need:{ honey:2, wood:8, fiber:5 } },
  { out:'tw_spore', n:2, need:{ wild_mushroom:3, fiber:8, bog_pearl:1 } });
{ const t = CRAFT_TABS.find(t => t[0] === 'Village') || CRAFT_TABS[0]; t[1].push(...Object.keys(TOWER)); }
// The type travels with the item when a defence is moved. Upgrades never change its footprint.
const FORT = {
  wood:['Wooden Palisade',{wood:12,fiber:3},'Blocks a tile and adds 2% crystal health per tier within six tiles.'],
  stone:['Reinforced Stone Wall',{stone:18,iron_bar:1},'Blocks a tile and adds 4% crystal health per tier within six tiles.'],
  gate:['Village Gate',{wood:22,copper_bar:2},'Walk through freely. Slows raiders under the arch. Higher tiers slow them for longer.'],
  post:['Bloombeast Guard Post',{wood:35,iron_bar:2},'Within six tiles of the crystal, the best post adds one defender per tier. Assign them at the crystal.'],
  shrine:['Healing Shrine',{stone:25,herb:5,crystal:2},'Heals nearby guards and the farmer by 4% per tier every six seconds in raids.'],
  decoy:['Decoy Totem',{wood:12,fiber:15},'Distracts each nearby marching raider once per raid for two seconds per tier.'],
  bell:['Alarm Bell',{wood:25,copper_bar:4},'The strongest bell within six tiles of the crystal adds two seconds per tier between waves.']
};
const DEFENCE = {};
for (const kind of [...Object.keys(FORT),'watch','brazier','frost']) {
  const base='tw_'+kind, original=TOWER[base];
  if (!original) {
    RECIPES.push({out:base,n:1,need:FORT[kind][1]});
    (CRAFT_TABS.find(t=>t[0]==='Village')||CRAFT_TABS[0])[1].push(base);
  }
  for (let tier=1;tier<=3;tier++) {
    const id=base+(tier===1?'':tier), name=(original?.name||FORT[kind][0])+['','',' II',' III'][tier];
    DEFENCE[id]={kind,tier,base};
    if (original && tier>1) {
      const D=TOWER[id]={...original,name,cd:original.cd*(1-.1*(tier-1)),power:(original.power||1)*(1+.45*(tier-1))};
      if (D.count) D.count+=tier-1;
      if (D.dmg) D.dmg*=1+.25*(tier-1);
    }
    const desc=original ? (tier===1 ? original.desc : kind==='frost' ? 'Chills up to '+TOWER[id].count+' nearby foes.' : 'Fires faster with '+25*(tier-1)+'% more damage.') : FORT[kind][2];
    ITEMS[id]={name,icon:id,place:'obj',w:['gate','post','shrine'].includes(kind)?2:1,
      stack:20,light:kind==='brazier',passGate:kind==='gate',sell:original?30:0,desc:desc+' Use when placed to inspect.'};
    OBJ_TEX[id]=id;
  }
}
function inspectDefence(sc,k,o) {
  const id=o.t, {tier,base}=DEFENCE[id], next=base+(tier+1);
  const cost=tier===1?{iron_bar:2,wood:12,gold:180}:{gold_bar:2,crystal:3,gold:650};
  const detail=Object.entries(cost).map(([m,n])=>m==='gold'?n+'g':n+' '+itemName(m)).join(' · ');
  modal(`<h2>${itemName(id)}</h2><p>Tier ${tier} of 3 · ${ITEMS[id].desc}</p>
    ${tier===3?'<p>Fully upgraded</p>':`<div class="row shop"><img src="${ASSETS[next]}"><span>${detail}</span><button id="fortUp" class="mbtn go" ${sc.raid||costLack(cost).length?'disabled':''}>Upgrade</button></div>`}${closeBtn}`,()=>{
    $('mClose').onclick=closeModal;
    if (tier<3) $('fortUp').onclick=()=>{
      if (sc.raid || S.objs[k]!==o || o.t!==id || costLack(cost).length) return;
      costPay(cost); o.t=next; sc.drawObj(k); save(); closeModal(); ui(); sfx('level_up');
    };
  });
}
function villageForts() {
  const list=[];
  for (const [key,o] of Object.entries(S.objs||{})) {
    const d=DEFENCE[o?.t]; if (!d || !FORT[d.kind] || brokenFort(o)) continue;
    const [x,y]=key.split(',').map(Number);
    list.push({...d,key,x:x*T+ITEMS[o.t].w*8,y:y*T+8});
  }
  return list;
}
function fortStats() {
  const c=raidCrystal(), out={post:0,bell:0,wall:0};
  if (c) for (const f of villageForts()) {
    if (Math.hypot(f.x-(c[0]+1)*T,f.y-c[1]*T-8)>96) continue;
    if (f.kind==='post'||f.kind==='bell') out[f.kind]=Math.max(out[f.kind],f.tier);
    if (f.kind==='wood'||f.kind==='stone') out.wall+=f.tier*(f.kind==='wood'?2:4);
  }
  out.wall=Math.min(60,out.wall);
  return out;
}
function fortTick(sc,G,foes,dt) {
  for (const f of G.forts||[]) {
    const near=(w,r)=>Math.hypot(w.x-f.x,w.y-6-f.y)<=r;
    if (f.kind==='gate') {
      for (const w of foes) if (near(w,18)) w.slowT=Math.max(w.slowT||0,.6*f.tier);
    } else if (f.kind==='decoy') {
      for (const w of foes) if (!w.lured && !w.aggro && near(w,48)) {
        w.lured=true; w.distracted=f.tier*2; popNum(sc,w.x,w.y-35,'?', '#ffdb74',10,750);
      }
    } else if (f.kind==='shrine' && (f.wait=(f.wait||0)-dt)<=0) {
      f.wait=6;
      const heal=(u,max,pos)=>{
        if (!near(pos,64)||u.hp<=0||u.hp>=max) return;
        const n=Math.min(max-u.hp,Math.ceil(max*.04*f.tier)); u.hp+=n; bloomBurst(sc,pos.x,pos.y-9,0x8be785,'heal');
        popNum(sc,pos.x,pos.y-34,'+'+n,'#8be785',9,700);
      };
      heal(S.hero,heroMax(),sc.p);
      for (const d of G.defs||[]) if (!d.down) heal(d,d.max,d);
      ui();
    }
  }
}
const raidS = () => S.raid = S.raid || {};
const raidOpen = () => !!(S.sh && S.sh.end);
const raidCrystal = () => { const k = Object.keys(S.objs || {}).find(k => S.objs[k] && S.objs[k].t === 'raid_crystal'); return k ? k.split(',').map(Number) : null; };
function raidDue() { if (!raidOpen()) return false; const R = raidS(); if (R.last === S.day) return false;
  if (R.tut==='done' && (!R.ch2 && (!raidCrystal() || R.growing))) return false;
  return R.tut !== 'done' ? S.day >= S.sh.end + RAID_FIRST : !!R.next && S.day >= R.next; }
function raidQuest() { const R0 = raidS(), notice=raidNotice(R0);
  if (notice) return `<b>Night watch</b><div>${notice}</div>`;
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
// Only the two released regions participate. Leave the Proving Grounds ladder pool alone.
const NIGHT_PACKS = [
  ['Running pack',['en_wolf','en_sh_hound','en_gob_thief','en_sh_gob']],
  ['Hunters',['en_gob_archer','en_sh_hunter','en_gob_spear','en_sh_spear','en_sh_fly']],
  ['Wall breakers',['en_boar','en_sh_turtle','en_bear','en_gob_mace']],
  ['Marsh lights',['en_slime_b','en_sh_eye','en_sh_slime','en_stag']],
  ['Last stand',['en_bear','en_sh_turtle','en_orc_archer','en_sh_eye','en_wolf','en_sh_hound']]
];
function nightPlan(sc) {
  const loaded=k=>EN[k] && !EN[k].boss && !EN[k].root && ASSETS[k] && sc.textures.exists(k);
  const packs=NIGHT_PACKS.map(([name,ids])=>({name,ids:ids.filter(loaded)}));
  const available=packs.filter(p=>p.ids.length);
  if (!available.length) return null;
  return {packs:packs.map(p=>p.ids.length?p:available[0]), elites:['en_orc_grunt','en_sh_brute'].filter(loaded)};
}
function wavePack(G,n) {
  return G.plan.packs[n===G.waves?4:(n-1)%4];
}
function queueNightWave(G) {
  const {ids}=wavePack(G,G.wave), won=S.raidsWon||0;
  const count=RAID_FOES(G.wave,won,G.tut);
  const offset=Math.floor(Math.random()*ids.length);
  for (let i=0;i<count;i++) G.q.push(ids[(offset+i)%ids.length]);
  const extra=RAID_ELITES(G.wave,G.waves,won,G.tut);
  const leaders=G.plan.elites.length?G.plan.elites:ids;
  for (let i=0;i<extra;i++) G.q.push('elite:'+leaders[(G.wave+i)%leaders.length]);   /* the elites lead the wave's tail */
}
// Damage stays on the placed object. No crops, homes, traps or inventory items qualify.
function defenceLimit(o) {
  const d=DEFENCE[o.t];
  return 2+d.tier+(d.kind==='stone'?2:0);
}
function brokenFort(o) { return !!(o?.wear && DEFENCE[o.t] && o.wear>=defenceLimit(o)); }
function repairFort(sc,k,o) {
  const cost={wood:o.wear*2,stone:o.wear}, wear=o.wear;
  modal(`<h2>${itemName(o.t)}</h2><p>${brokenFort(o)?'Out of service':'Damaged'} · ${defenceLimit(o)-wear}/${defenceLimit(o)} integrity</p>
    <p>Recovers one point each morning. Full repair costs ${cost.wood} wood and ${cost.stone} stone.</p>
    <button id="fixFort" class="mbtn go" ${sc.raid||costLack(cost).length?'disabled':''}>Repair</button>${closeBtn}`,()=>{
    $('mClose').onclick=closeModal;
    $('fixFort').onclick=()=>{
      if (sc.raid || S.objs[k]!==o || o.wear!==wear || costLack(cost).length) return;
      costPay(cost); delete o.wear; sc.drawObj(k); save(); ui(); closeModal(); sfx('heal');
    };
  });
}
function raidBuildings() {
  const targets=[];
  for (const [key,o] of Object.entries(S.objs||{})) {
    if (!DEFENCE[o?.t] || brokenFort(o)) continue;
    const [x,y]=key.split(',').map(Number);
    targets.push({key,o,x:x*T+ITEMS[o.t].w*8,y:y*T+8});
  }
  return targets;
}
function strikeFort(sc,G,w,dt) {
  if (G.tut || G.practice || !(w.elite || w.en.role==='tank')) return false;
  const target=G.targets?.find(b=>S.objs[b.key]===b.o && !brokenFort(b.o) &&
    Math.hypot(w.x-b.x,w.y-5-b.y)<=24);
  if (!target) { w.siege=null; return false; }
  const {key,o,x,y}=target;
  if (w.siege!==key) {
    w.siege=key; w.windFort=.95;
    popNum(sc,x,y-20,'!', '#ffad5a',12,900);
  }
  w.dir=sc.dirOf(x-w.x,y-w.y,w.dir);
  if ((w.windFort-=dt)>0) { sc.idleMon(w,w.spr); return true; }
  w.windFort=1.6;
  w.spr.play(w.sp+'_atk_'+w.dir,true);
  o.wear=Math.min(defenceLimit(o),(o.wear||0)+1);
  bloomBurst(sc,x,y-6,0xc39164,'chip'); sc.fx(x,y,'rock_smash');
  sc.drawObj(key);
  if (brokenFort(o)) {
    G.forts=G.forts.filter(f=>f.key!==key);
    G.extraPause=fortStats().bell*2;
    toast(itemName(o.t)+' needs repairs!',1800);
  }
  return true;
}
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
  const plan=nightPlan(sc);
  if (!plan) { toast('Raid sprites unavailable. Reopen the game.'); return; }
  rwAnims(sc);
  const won = S.raidsWon || 0, waves = P ? 3 : tut ? 4 : RAID_WAVES(won), lv = raidLv(tut || P);
  const max = tut || P ? 1e9 : crystalHp(), hp = tut || P ? max : Math.max(1, Math.round(max * (R.chp == null ? 1 : R.chp)));
  const G = sc.raid = { tut: tut || !!P, practice: !!P, wave: 0, waves, lv, q: [], qt: 0, pause: 2.5, tx, ty, x: tx * T + 8, y: ty * T + 8, hp, max, spawns: null, cd: {}, temp: [], plan, kills: 0, prep: !P, prepT: RAID_PREP };
  sc.events.once('shutdown', () => raidUi(null));   /* leaving the farm mid-preparation: the raid sets itself up again when you're back */
  if (tut || P) for (const [dx, dy] of [[-3, -1], [3, -1], [0, 3]]) { const x = (tx + dx) * T + 8, y = (ty + dy + 1) * T; G.temp.push({ k: 'tw_watch', x, y: y - 8, spr: sc.add.image(x, y, 'tw_watch').setOrigin(.5, 1).setDepth(y - 2) }); }
  raidUi(G); SND.jingle && SND.jingle('quest');
  if (P) { toast('Raid practice: three waves. Keep them off the training post!', 2600); raidBegin(sc); }
  else if (tut && sc.guide) sc.guideTalk([["{worried}There. Hear that? Out past the road. Something's coming for the camp.", "{idea}I've put up three old watchtowers round the fire. And here, take these bramble traps."],
    ["{think}Lay them on the ways into camp. Anything that crosses one gets slowed and scratched.", "{happy}Tell me when you're ready. Don't take too long, mind. They won't wait forever."]], () => raidTutTraps(sc));
  else if (tut) raidTutTraps(sc);
  else toast('Raiders are gathering at the edge of the woods! Place and mend your defences and set your guards at the crystal, then press Begin.', 4600); }
function raidTutTraps(sc) { const R = raidS(); if (R.tutTraps) return; R.tutTraps = 1;   /* S.raid.tutTraps (new field): Hollis's traps are given once */
  const rest = invAdd('tw_trap', RAID_TUT_TRAPS); if (typeof toHotbar === 'function') toHotbar('tw_trap'); save(); ui();
  toast(rest < RAID_TUT_TRAPS ? `+${RAID_TUT_TRAPS - rest} Bramble Trap. Place them round the camp, then press Begin.` : 'Make room in your inventory for the traps.', 3600); }
// the end of the preparation: the night's first wave
function raidBegin(sc) { const G = sc.raid, R = raidS(); if (!G || G.done || G.began) return; G.prep = false; G.began = true; G.pause = 2;
  if (!G.practice) { R.last = S.day; save(); }
  if (!G.tut) { G.max = crystalHp(); G.hp = Math.max(1, Math.round(G.max * (R.chp == null ? 1 : R.chp)));   /* walls built while preparing count */
    G.crew=raidCrew(); G.help={}; G.honours=R.fought||0; G.targets=raidBuildings(); G.forts=villageForts(); G.extraPause=fortStats().bell*2; raidDefenders(sc, G); }
  G.flow = raidFlow(sc, G.tx, G.ty); { const far = [...G.flow.entries()].filter(([, d]) => d >= 16 && d <= 22).map(([k]) => k.split(',').map(Number));   /* foes come from open ground 16-22 steps away */
    G.spawns = far.length ? Array.from({ length: 6 }, (_, i) => far[Math.floor((i + Math.random()) * far.length / 6)]) : raidSpawns(sc, G.tx, G.ty, 17); }
  if (!G.practice) toast(G.tut ? 'Here they come! Keep them off the fire!' : `Here they come! ${G.waves} waves tonight.`, 2600);
  raidUi(G); }
function raidUi(G) { let el = $('raidUI'); document.body.classList.toggle('raiding', !!G); if (!G) { if (el) el.remove(); return; }   /* raiding: the quest box steps aside for the raid's banner (17 Dec 2026) */
  if (!el) { el = document.createElement('div'); el.id = 'raidUI'; el.innerHTML = '<b></b><span></span><i><i></i></i><button class="rgo" type="button">Begin</button>'; document.body.appendChild(el);
    el.querySelector('.rgo').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (window.scene && scene.raid && scene.raid.prep) raidBegin(scene); }); }
  const alive = window.scene ? scene.wilds.filter(w => w.raid && w.hp > 0).length + G.q.length : 0, [b, sp, bar, go] = el.children;
  el.classList.toggle('prep', !!G.prep);
  if (G.prep) { b.textContent = G.tut ? 'Get ready' : 'Prepare your defences'; sp.textContent = `${G.waves} waves tonight · they come in ${Math.max(0, Math.ceil(G.prepT))}s`; }
  else { b.textContent = G.tut ? 'Defend the camp' : wavePack(G,G.wave||1).name; sp.textContent = `Wave ${Math.max(1, G.wave)} of ${G.waves}${alive ? ` · ${alive} foe${alive === 1 ? '' : 's'}` : ''}`; }
  bar.style.display = G.tut ? 'none' : ''; bar.firstChild.style.width = Math.round(100 * G.hp / G.max) + '%'; go.style.display = G.prep && !document.body.classList.contains('talking') ? 'block' : 'none'; }   /* Begin waits until Hollis has finished */
// the first raid and placing the crystal are the end of chapter 2's story, so they sit in the main quest box
// A seed stays on the tree until collected. Existing crystals keep their original ID.
ITEMS.tree_seed={name:'Crystal Seed',icon:'tree_seed',place:'obj',w:2,stack:1,desc:'A gift from the Rootgate. Plant on two clear tiles to grow a Settlement Crystal.'};
OBJ_TEX.tree_seed='tree_seed';
const seedStored=id=>[...Object.values(S.objs||{}),...(S.furn||[])].some(o=>o?.items?.[id]);
const seedOwned=()=>invCount('tree_seed') || seedStored('tree_seed');
const crystalHave=()=>!!(raidCrystal()||invCount('raid_crystal')||seedOwned()||seedStored('raid_crystal'));
function crystalOwed() {
  const R=raidS();
  return R.tut==='done' && R.seed!=='got' && !crystalHave();
}
function seedTick(sc,dt) {
  if (sc.raid || sc.arena || modalOpen() || document.body.classList.contains('talking')) return;
  const R=raidS();
  if (R.growing) {
    const k=R.growing, o=S.objs[k];
    if (o?.t!=='raid_crystal') { delete R.growing; return; }
    sc.bloomTime=(sc.bloomTime||0)+dt;
    if (sc.bloomTime>=3) {
      delete R.growing; R.next=Math.max(R.next||0,S.day+RAID_EVERY[0]); sc.bloomTime=0; sc.drawObj(k); save(); sfx('level_up');
      toast('The Settlement Crystal has taken root!',2600);
    }
  }
  if (R.tut!=='done' || R.seed==='got') return;
  if (!crystalOwed()) { R.seed='got'; return; }
  const [x,y]=ROOTGATE.door;
  if (Math.hypot(sc.p.tx-x,sc.p.ty-y)>5) return;
  if (!sc.seedDrop?.active) {
    const drop=sc.seedDrop=sc.add.image(x*T+8,y*T-42,'tree_seed').setDepth(9001);
    if (!opts.reduceMotion) sc.tweens.add({targets:drop,y:y*T-5,duration:950,ease:'Bounce.easeOut'});
    else drop.y=y*T-5;
    sc.seedDelay=opts.reduceMotion?0:1;
  }
  if ((sc.seedDelay-=dt)>0 || !gateNear()) return;
  if (!invRoom('tree_seed',1)) {
    if (!sc.seedFull) toast('Free one slot. The Crystal Seed will wait here.');
    sc.seedFull=true; return;
  }
  if (invAdd('tree_seed',1)) return;
  R.seed='got'; bloomBurst(sc,sc.seedDrop.x,sc.seedDrop.y,0xaeffeb,'crown',18); sc.seedDrop.destroy(); save(); ui(); questUi(); sfx('sparkle');
  toast('The Rootgate gave you a Crystal Seed. Plant it on two clear tiles.',4200);
}
const raidMain=()=>!raidOpen()?'':crystalOwed()?'<b>The Crystal Seed</b><div>Walk to the glowing hollow of the Rootgate to collect its seed.</div>'
  :seedOwned()?'<b>The Crystal Seed</b><div>Plant the Crystal Seed on two clear tiles in the village.</div>'
  :raidS().tut!=='done'||(!raidCrystal()&&invCount('raid_crystal'))?raidQuest():'';
function raidTick(sc, dt) { if (sc.scene.key !== 'farm' || S.run) return; const G = sc.raid;
  if (!G) { if (raidDue() && S.time >= RAID_AT && S.time < RAID_TILL && !modalOpen() && !sc.sleeping && !document.body.classList.contains('talking') && !document.body.classList.contains('cine')) {
      if (raidS().tut !== 'done' && Math.hypot(sc.p.x / T - 80, sc.p.y / T - 96) > 16) { if ((sc.raidNag = (sc.raidNag || 0) - dt) <= 0) { sc.raidNag = 40; toast("It's past 8 pm. Hollis is waiting for you at his camp.", 3200); } return; }   /* the first raid waits until you're at the camp */
      raidStart(sc); } return; }
  if (G.done) return;
  if (sc.sleeping) return raidEnd(sc, 'ko');
  const talk = document.body.classList.contains('talking') || document.body.classList.contains('cine');
  if (G.prep) { if (!talk && !modalOpen() && (G.prepT -= dt) <= 0) raidBegin(sc); if ((G.ui = (G.ui || 0) - dt) <= 0) { G.ui = .25; raidUi(G); } return; }
  if (talk) return;   /* the waves wait while someone talks */
  if (G.practice && S.hero.hp <= 1) return raidEnd(sc, 'lost');
  // waves
  if (!G.q.length && !sc.wilds.some(w => w.raid && w.hp > 0)) { if (G.wave >= G.waves) return raidEnd(sc, 'won');
    if (G.warned!==G.wave+1) {
      G.warned=G.wave+1;
      toast(`Next wave · ${wavePack(G,G.warned).name}${!G.tut && G.warned>=3?' · Heavy foes damage defences':''}`,2200);
    }
    G.pause-=dt;
    if (G.pause<=0) {
      G.wave++; G.pause=4+(G.extraPause||0)+(G.honours>=3?2:0);
      if (G.crew) raidAid(sc,G);
      if (G.extraPause) sfx('sparkle');
      queueNightWave(G); raidUi(G);
    }
  }
  if (G.q.length && (G.qt-=dt)<=0) {
    G.qt=RAID_SPAWN_GAP;
    const entry=G.q.shift(), el=entry.startsWith('elite:'), k=el?entry.slice(6):entry;
    const [sx, sy] = G.spawns[Math.floor(Math.random() * G.spawns.length)]; raidFoe(sc, k, sx, sy, G.lv + Math.floor((G.wave - 1) / 2), el);   /* a level every two waves (was every wave, 17 Dec 2026: a ten-wave night ended nine levels up) */ raidUi(G); }
  // defences: Hollis's temporary towers in the first raid, your own placed ones after
  const towers = G.temp.map(t => ({ k: t.k, x: t.x, y: t.y, key: 'tmp' + t.x + ',' + t.y }));
  for (const [k, o] of Object.entries(S.objs)) if (o && TOWER[o.t] && !brokenFort(o)) {   /* the first raid counts them too (17 Dec 2026: Hollis's traps round his fire) */ const [x, y] = k.split(',').map(Number); towers.push({ k: o.t, x: x * T + 8, y: y * T + (TOWER[o.t].floor ? 8 : -4), key: k }); }
  const foes = sc.wilds.filter(w => w.raid && w.hp > 0), tDmg = 8 + G.lv * 2.6;   /* was 6 + 1.8 a level (17 Dec 2026): towers hardly dented a night's raiders */
  if (G.forts) fortTick(sc,G,foes,dt);
  for (const t of towers) { const D = TOWER[t.k]; if ((G.cd[t.key] = (G.cd[t.key] || 0) - dt) > 0) continue;
    const distance = w => Math.hypot(w.x - t.x, w.y - 8 - t.y);
    const near = foes.filter(w => w.hp > 0 && distance(w) < D.r); if (!near.length) continue; G.cd[t.key] = D.cd;
    bloomBurst(sc,t.x,t.y-(D.floor?0:14),D.tint||(D.burst?0xff874c:0xffdc93),D.floor?'ring':'spark',5);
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
  if (w.distracted>0 && !w.aggro) { w.distracted-=dt; sc.idleMon(w,w.spr); return true; }
  const dm = sc.mon && !S.mon.down ? Math.hypot(w.x - sc.mon.x, w.y - sc.mon.y) : 1e9; if (w.aggro && dp > 120 && dm > 120) w.aggro = false;   /* hit by a tower or a defender: it doesn't chase you across the valley, it keeps on for the crystal */
  if (w.aggro || dp < 60 || dm < 46) { if (!w.aggro) { w.aggro = true; w.target = dm < dp ? 'mon' : 'hero'; } return false; }
  if (raidFoeDef(sc, G, w, dt)) return true;   /* a defender in its way: it fights that first */
  if (strikeFort(sc,G,w,dt)) return true;
  const dx = G.x - w.x, dy = G.y + 6 - w.y, d = Math.hypot(dx, dy) || 1, RL = WILD_ROLE[w.en.role] || WILD_ROLE.melee, spd = RL.spd * (w.en.spd || 1) * (w.slowT > 0 ? .45 : 1) * stMul(w, 'move');
  w.dir = sc.dirOf(dx, dy, w.dir);
  if (d > 20) { const st = flowStep(G, w), mx = st ? st[0] - w.x : dx, my = st ? st[1] - w.y : dy, md = Math.hypot(mx, my) || 1; w.dir = sc.dirOf(mx, my, w.dir); sc.moveBy(w, mx / md * spd * dt, my / md * spd * dt); w.spr.play(w.spr.sp + '_walk_' + w.dir, true); if (w.aura) w.aura.setPosition(w.x, w.y); return true; }
  sc.idleMon(w, w.spr); w.rt = (w.rt || 0) - dt;
  if (w.rt <= 0) { w.rt = 1.4; w.spr.play(w.spr.sp + '_atk_' + w.dir, true); G.hp = Math.max(G.tut ? 1 : 0, G.hp - Math.round(wAtk(w) * RAID_HIT)); sc.fx(G.x, G.y - 8, w.en.fx || 'rock_smash');
    const t = $('raidUI'); if (t) { t.classList.remove('hit'); void t.offsetWidth; t.classList.add('hit'); } }
  return true; }
// Only victories fought at the Settlement Crystal advance these permanent rewards.
const RAID_HONOURS=[
  [1,'Copper Canopy','The crystal gains 10% maximum health.'],
  [3,'Lantern Watch','Two extra seconds between waves.'],
  [6,'Evergreen Heart','Restore 3% crystal health between waves.']
];
function raidCrew() {
  return ['bram','iris','rowan'].filter(id=>S.res?.[id]?.state==='resident');
}
function raidAid(sc,G) {
  if (G.tut || G.wave<2 || !G.crew) return;
  const actions=[], note=msg=>{actions.push(msg); G.help[msg]=(G.help[msg]||0)+1;};
  function mend(unit,max,portion) {
    if (!unit || unit.hp<=0 || unit.hp>=max) return false;
    unit.hp=Math.min(max,unit.hp+Math.ceil(max*portion));
    const pos=unit===S.hero?sc.p:unit; if(pos) bloomBurst(sc,pos.x,pos.y-10,0x8be785,'heal'); return true;
  }
  if (G.crew.includes('bram')) {
    const b=G.targets.filter(b=>b.o.wear && !brokenFort(b.o) && S.objs[b.key]===b.o)
      .sort((a,b)=>b.o.wear-a.o.wear)[0];
    if (b) {
      if (!--b.o.wear) delete b.o.wear;
      sc.drawObj(b.key); note('Bram patched a defence');
    }
  }
  if (G.crew.includes('iris') && mend(S.hero,heroMax(),.1)) note('Iris healed you');
  if (G.crew.includes('rowan')) {
    let helped=false;
    for (const d of G.defs||[]) if (!d.down && mend(d,d.max,.15)) helped=true;
    if (helped) note('Rowan tended the guards');
  }
  if (G.honours>=6 && mend(G,G.max,.03)) note('Evergreen Heart restored the crystal');
  if (actions.length) { ui(); toast(actions.join(' · '),2300); }
}
function raidNotice(R) {
  if (!raidOpen()) return '';
  const first=R.tut!=='done', date=first?S.sh.end+RAID_FIRST:R.next;
  if (date!==S.day+1 || (!first && !R.ch2 && (!raidCrystal()||R.growing))) return '';
  return first ? 'First raid tomorrow at 8 pm. Meet Hollis at camp.' :
    'Raid tomorrow at 8 pm. Check your defences and assign guards at the crystal.';
}
function raidReport(G,title,loot='',xp='',automatic=false) {
  const R=raidS(), crystal=G?.tut?null:Math.round((R.chp??1)*100);
  R.report={title,day:S.day,loot,xp,crystal,automatic,
    wave:G?.wave||0,total:G?.waves||0,kills:G?.kills||0,
    damaged:Object.values(S.objs||{}).filter(o=>o?.wear && DEFENCE[o.t]).length,
    help:G?.help||{},award:G?.award||'',first:!!G?.tut};
  R.unread=true;
}
function raidParcel() {
  const R=raidS(), pending={};
  for (const [id,n] of Object.entries(R.parcel||{})) {
    const rest=invAdd(id,n); if (rest) pending[id]=rest;
  }
  R.parcel=pending; save(); ui();
  toast(Object.keys(pending).length?'Make room for the remaining rewards.':'Raid rewards collected.');
}
function reportPanel() {
  const R=raidS(), a=R.report, wins=R.fought||0;
  const pending=Object.entries(R.parcel||{}).map(([id,n])=>n+' × '+itemName(id));
  const help=Object.entries(a?.help||{}).map(([msg,n])=>msg+' × '+n).join('<br>');
  const rows=RAID_HONOURS.map(([need,name,desc])=>`<p><b>${wins>=need?'✓':wins+'/'+need} ${name}</b><br>${desc}</p>`).join('');
  modal(`<div style="max-height:68vh;overflow-y:auto;font-size:14px">
    <h2>${a?.title||'Night watch'}</h2>
    ${a?`<p>Day ${a.day} · ${a.automatic?'Village defence':'Personal defence'}</p>
      ${a.total?`<p>Wave ${a.wave}/${a.total} · ${a.kills} foes beaten</p>`:''}
      <p>${a.crystal==null?'Hollis’s camp':'Crystal '+a.crystal+'%'} · ${a.damaged} defences needing repair</p>
      ${help?'<p>'+help+'</p>':''}
      ${a.loot?'<p><b>Rewards</b><br>'+a.loot+a.xp+'</p>':''}
      ${a.award?'<p><b>✦ Unlocked · '+a.award+'</b></p>':''}
      ${a.first&&R.tut==='done'&&!R.ch2?'<p>Visit the Rootgate and plant its Crystal Seed.</p>':''}`:''}
    ${pending.length?`<p>Held for you · ${pending.join(', ')}</p><button class="mbtn go" id="raidCollect">Collect</button>`:''}
    <h3>Crystal honours</h3><p>Win in person at the Settlement Crystal to earn these permanent rewards.</p>${rows}</div>${closeBtn}`,()=>{
    $('mClose').onclick=closeModal;
    if (pending.length) $('raidCollect').onclick=()=>{raidParcel(); reportPanel();};
  });
}
function raidFollowup(sc) {
  if (!S.raid || sc.raid || sc.arena || sc.sleeping || modalOpen() || document.body.classList.contains('talking') || document.body.classList.contains('cine')) return;
  const R=raidS();
  if (R.unread && R.report) { R.unread=false; reportPanel(); save(); return; }
  if (R.warnDay===S.day) return;
  const notice=raidNotice(R);
  if (notice) { R.warnDay=S.day; toast(notice,4800); questUi(); save(); }
}
function raidReward(half) {
  const R=raidS(), won=S.raidsWon||0, gold=Math.round((180+60*won)*(half ? .5 : 1));
  const got=[gold+'g']; S.gold+=gold;
  if (!half) {
    const els=Object.keys(RUNE_GEM), rune=runeId(els[Math.floor(Math.random()*els.length)],won>=3?1:0);
    for (const [id,n] of [[treatId(1),2],[rune,1]]) {
      const rest=invAdd(id,n);
      if (rest) { R.parcel ||= {}; R.parcel[id]=(R.parcel[id]||0)+rest; }
      got.push(n+' × '+itemName(id));
    }
  }
  return got.join(', ');
}
function raidEnd(sc, how) { const G = sc.raid, R = raidS(); if (!G || G.done) return; G.done = true;
  for (const t of G.temp) t.spr.destroy(); for (const w of sc.wilds.filter(w => w.raid)) { w.hp = 0; if (w.aura) w.aura.destroy(); sc.tweens.add({ targets: w.spr, alpha: 0, duration: 600, onComplete: () => { w.spr.destroy(); const i = sc.wilds.indexOf(w); if (i >= 0) sc.wilds.splice(i, 1); } }); }
  const damage=(G.targets||[]).filter(b=>b.o.wear).length;
  if (damage) setTimeout(()=>toast(`${damage} damaged. Use a marked defence to repair it.`,3000),4000);
  if(how==='won') bloomBurst(sc,G.x,G.y-12,0x9bffe7,'crown',24);
  const defXp = defEnd(sc, G, how === 'won'); raidUi(null); sc.raid = null; const tut = G.tut;
  if (G.practice) { if (how === 'won') { stat('pgraid'); S.gold += 50; toast('Practice done! +50g. The real thing comes at night.', 3000); } else if (how !== 'won') toast('Practice over.', 2000); save(); ui(); return; }
  if (how === 'won') { S.raidsWon = (S.raidsWon || 0) + 1; stat('raid'); R.chp = G.tut ? R.chp : G.hp / G.max; const got = raidReward(false); SND.jingle && SND.jingle('chief');
    if (!tut) {
      R.fought=(R.fought||0)+1;
      G.award=RAID_HONOURS.find(([n])=>n===R.fought)?.[1];
    }
    raidReport(G,tut?'Camp saved':'Village defended',got,defXp);
    if (tut) { raidTrapsBack(); R.tut = 'done'; R.seed = 'owed'; R.next = S.day + RAID_EVERY[0]; R.chp = 1; save(); questUi();
      const tell=()=>toast(`Raid beaten! +${got}. Visit the Rootgate for its Crystal Seed.`,4200);
      if (sc.guide) sc.guideTalk([["{happy}That's the last of them. Look up at the Rootgate!", "{idea}See that blue light in the branches? The old tree has grown a seed for us.", "Go to the hollow and catch it. Plant it in the village, where we can stand guard around it."]],tell);
      else tell(); }
    else { R.next = S.day + RAID_EVERY[0] + Math.floor(Math.random() * (RAID_EVERY[1] - RAID_EVERY[0] + 1)); toast(`The raid is beaten! +${got}.${defXp}`, 3600); }
    ui(); save(); return; }
  if (how === 'lost') { R.chp = .25; raidReport(G,'Crystal cracked'); R.next = S.day + RAID_EVERY[0]; save(); questUi(); toast('The crystal cracked and the raiders fled with the dawn. Mend it before the next raid (USE on it with a crystal).', 4600); return; }
  // knocked out: the raiders reach the crystal while you're down, a lost night (17 Dec 2026, the developer's yes: being knocked out used to be settled
  // like a missed raid, so strong enough defences won it for you)
  if (tut) { raidTrapsBack(); raidReport(G,'Camp defence interrupted'); R.last = null; save(); return; }   /* the first raid waits for you */
  R.chp = .25; raidReport(G,'Crystal cracked'); R.next = S.day + RAID_EVERY[0]; save(); questUi();
  toast('You were knocked out and the raiders reached the crystal. Mend it before the next raid (USE on it with a crystal).', 4600); }
// traps laid in Hollis's camp for the first raid come back to your inventory afterwards (the camp is his)
function raidTrapsBack() { let n = 0; for (const k of Object.keys(S.objs || {})) { const o = S.objs[k], [x, y] = k.split(',').map(Number);
    if (o && (TOWER[o.t] || DEFENCE[o.t]) && inCamp(x, y)) { if (invAdd(o.t, 1)) continue; delete S.objs[k]; n++; if (window.scene && scene.drawObj && scene.objSpr) scene.drawObj(k); } }
  if (n) { save(); ui(); setTimeout(() => toast(`Picked up ${n} trap${n > 1 ? 's' : ''} from Hollis's camp.`, 2600), 4800); } }
// a raid you weren't there for (asleep or away): enough defences hold it
function raidAuto(G) { const R = raidS(); if (!raidOpen() || R.tut !== 'done') return;
  let pow = defList().length * 1.5 + fortStats().wall/20 + fortStats().bell*.4 + villageForts().filter(f=>['shrine','decoy','gate'].includes(f.kind)).reduce((a,f)=>a+f.tier*.4,0); for (const o of Object.values(S.objs || {})) if (o && TOWER[o.t] && !brokenFort(o)) pow += o.t === 'tw_brazier' ? 1.5 : o.t === 'tw_trap' ? .5 : (TOWER[o.t].power || 1);
  const need = 8 + 2 * (S.raidsWon || 0); R.last = S.day;   /* was 5 + raids won (17 Dec 2026): sleeping through a raid shouldn't be the easy way */ R.next = S.day + RAID_EVERY[0] + 1;
  if (raidCrystal() && pow >= need) { S.raidsWon = (S.raidsWon || 0) + 1; const got = raidReward(true); R.chp = Math.max(.4, (R.chp == null ? 1 : R.chp) - .15); raidReport(G,'The village held',got,'',true); setTimeout(() => toast(`A raid came in the night and your defences held. +${got}.`, 4200), 2600); }
  else { R.chp = Math.max(.1, (R.chp == null ? 1 : R.chp) - .4); raidReport(G,'The crystal was damaged','','',true); setTimeout(() => toast(`A raid came in the night. With ${pow ? 'too few defences' : 'no defences'} the crystal took a beating. Build more round it.`, 4400), 2600); }
  save(); }
// the morning: a missed raid is settled, the crystal mends a little
function raidMorning() { const R = raidS(); if (!raidOpen()) return;
  if (raidDue() && R.tut === 'done') raidAuto();   /* the raid night passed without you */
  for (const [key,o] of Object.entries(S.objs||{})) {
    if (!o?.wear || !DEFENCE[o.t]) continue;
    if (--o.wear<=0) delete o.wear;
    if (scene?.scene?.key==='farm' && scene.objSpr?.[key]) scene.drawObj(key);
  }
  if (R.chp != null) R.chp = Math.min(1, R.chp + RAID_MEND); }
// ---- Bloombeast defenders (11 Dec 2026, the developer: "I want to be able to assign bloombeasts to fight, maybe 1 to begin with but then as we
// go through the game and upgrade our crystal we can use more"). S.raid.def (new field): the ids of the Bloombeasts sheltered at the crystal, one
// guard post a crystal level. Any of yours but the one beside you (it fights with you anyway). In a raid they stand round the crystal and go for
// foes that come near it; a foe that meets one fights it first; knocked out, it sits the rest of the raid out. Each earns XP (`DEF_XP` a wave)
// after a win, up to your own level. Starting values, the developer's to tune.
const DEF_XP = 120, DEF_GUARD = 110, DEF_HP = 1.5;   /* the crystal's shelter: defenders have half again their health in a raid */
const defList = () => { const R = raidS(), ids = (R.def || []).filter(id => id !== (S.mon && S.mon.id)); return ids.map(id => monAll().find(c => c && c.id === id)).filter(c => c && SPECIES[c.sp]).slice(0, crystalLv()+fortStats().post); };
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
function openCrystal(pick) { const R = raidS(), c = R.chp == null ? 1 : R.chp, next = R.next ? Math.max(0, R.next - S.day) : null, lv = crystalLv(), capacity=lv+fortStats().post, up = CRYSTAL_UP[lv + 1];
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
    <div class="row shop"><span><b>Level ${lv}</b><br><small>${crystalHp()} health · ${capacity} guard post${capacity === 1 ? '' : 's'}</small></span></div>
    <div class="row shop"><span><b>Health</b><br><small>${Math.round(c * 100)}%${c < 1 ? ' · mends a fifth each morning' : ''}</small></span>${c < 1 ? `<button class="mbtn go" id="cMend"${invCount('crystal') ? '' : ' disabled'}>Mend (1 crystal)</button>` : ''}</div>
    <div class="row shop"><span><b>Next raid</b><br><small>${next == null ? 'Not yet' : next === 0 ? 'Tonight at 8 pm!' : `In ${next} day${next === 1 ? '' : 's'}`} · ${S.raidsWon || 0} beaten · foes about level ${raidLv(false)}</small></span></div>
    <button class="mbtn" id="watchReport">Raid report &amp; honours</button>
    <p>Night watch · ${raidCrew().map(id=>({bram:'Bram repairs',iris:'Iris heals you',rowan:'Rowan heals guards'})[id]).join(' · ')||'Settle Bram, Iris or Rowan to get help.'}</p>
    <h3 style="margin:8px 0 2px">Defenders</h3>${Array.from({ length: capacity }, (_, i) => slot(i)).join('')}
    ${up ? `<div class="row shop"><span><b>Grow it to level ${lv + 1}</b><br><small>One more guard post and half again its health. ${Object.entries(up).map(([k, n]) => k === 'gold' ? `${n}g` : `${n} ${itemName(k)}`).join(', ')}${lack.length ? `<br>Still needs ${lack.join(', ')}` : ''}</small></span><button class="mbtn go" id="cUp"${lack.length ? ' disabled' : ''}>Grow it</button></div>` : '<p class="dtip">The crystal is fully grown.</p>'}<div class="row" style="justify-content:flex-end"><button class="mbtn" id="mClose">Close</button></div>`, () => {
    $('watchReport').onclick=reportPanel;
    const b = $('cMend'); if (b) b.onclick = () => { if (!invCount('crystal')) return; invRemove('crystal', 1); R.chp = Math.min(1, c + .5); sfx('heal'); save(); openCrystal(); };
    const u = $('cUp'); if (u) u.onclick = () => { if (costLack(up).length) return; costPay(up); R.clv = lv + 1; sfx('level_up'); save(); ui(); toast(`The crystal grows: level ${lv + 1}.`, 2400); openCrystal(); };
    document.querySelectorAll('#mbox [data-swap]').forEach(b => b.onclick = () => openCrystal(+b.dataset.swap));
    document.querySelectorAll('#mbox [data-rm]').forEach(b => b.onclick = () => { R.def.splice(+b.dataset.rm, 1); save(); openCrystal(); });
    denAnim(); }); }

// The defence pictures are art/props/raid/<name>.png (tools/art/cut_raid_defences.py), loaded by build.py.

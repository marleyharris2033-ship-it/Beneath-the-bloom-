const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const raids=fs.readFileSync('src/raids.js','utf8'),game=fs.readFileSync('src/game.js','utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const S={objs:{}},ITEMS={},ASSETS=JSON.parse(fs.readFileSync('docs/index.html','utf8').split('const ASSETS = ')[1].split('};')[0]+'}'),RECIPES=[],CRAFT_TABS=[['Village',[]]];
const c=vm.createContext({bloomBurst(){},S,ITEMS,ASSETS,RECIPES,CRAFT_TABS,OBJ_TEX:{},T:16,opts:{reduceMotion:true},
  SITES:{},boardAt:()=>false,exitBlock:()=>false,fenceAt:()=>false});
vm.runInContext(part(raids,'const RAID_FIRST =','const raidS =')+
 part(game,'function dynBlock','const blocked =')+part(raids,'function raidFlow','const flowStep')+part(raids,'// Only the two released','function raidFoe(')+
 'function tick(sc,G,dt){'+part(raids,'  // defences: Hollis','  defTick(sc, G, dt);')+'}',c);
const canPlace=vm.runInContext('({'+part(game,'  canPlace(fx, fy, it) {','  // the old game')+'}).canPlace',c);
const ids=CRAFT_TABS[0][1];
assert.equal(new Set(ids).size,13);
for(const id of ids){
  assert.equal(RECIPES.filter(r=>r.out===id).length,1);
  const png=Buffer.from(ASSETS[id].split(',')[1],'base64');
  assert.equal(png.toString('ascii',1,4),'PNG'); assert([3,6].includes(png[25]));   // RGBA, or a palette PNG with transparency (build.py's _pal, 14 Dec 2026)
  assert(png.readUInt32BE(16)<=32);
  S.objs={'5,5':{t:id}};
  const floor=['tw_trap','tw_honey','tw_spore'].includes(id);
  assert.equal(c.dynBlock(5,5),!(floor||id==="tw_gate"));
  assert(!canPlace(5,5,ITEMS[id]));
  const route=c.raidFlow({passable:(x,y)=>y===5 && !c.dynBlock(x,y)},1,5,10);
  assert.equal(route.has('8,5'),floor||id==="tw_gate");
  if(!["tw_brazier","tw_frost","tw_watch"].includes(id)&&!floor)continue;
  const events=[],G={temp:[],lv:20,cd:{}};
  const sc={wilds:[29,0,17,100].map(dx=>({x:88+dx,y:92,hp:100,raid:true})),
    statusOn:(w,k)=>events.push([k,w.x-88]),shoot:()=>events.push('shot'),fx:()=>{},hitWild:()=>events.push('hit')};
  c.tick(sc,G,.05);
  assert.deepEqual(events, {tw_frost:[['chilled',0],['chilled',17]],tw_honey:[['rooted',0]],
    tw_spore:[['withered',29],['withered',0],['withered',17]],tw_watch:['shot'],tw_brazier:['hit','hit','hit'],tw_trap:['hit']}[id]);
  events.length=0;c.tick(sc,G,.05);assert.equal(events.length,0);
}
console.log('Thirteen recipes, textures, pathfinding, placement, raid targets and cooldowns passed');
const noop=()=>{}, buttons={}, bag={};
let near=false,room=false,paid=0;
Object.assign(c,{ROOTGATE:{door:[10,10]},gateNear:()=>near,invCount:id=>bag[id]||0,invRoom:()=>room,
 invAdd:id=>{bag[id]=(bag[id]||0)+1;return 0}, modalOpen:()=>false,document:{body:{classList:{contains:()=>false}}},
 save:noop,ui:noop,questUi:noop,sfx:noop,toast:noop,popNum:noop,heroMax:()=>100,
 itemName:id=>id,modal:(html,show)=>show(),closeBtn:'',closeModal:noop,$:k=>buttons[k]||=( {} ),
 costLack:()=>[],costPay:()=>paid++});
vm.runInContext(part(raids,'const raidS =','function raidDue')+part(raids,'ITEMS.tree_seed=','const raidMain='),c);
const sc={p:{tx:10,ty:10,x:80,y:80},drawObj:noop,add:{image:()=>({active:true,setDepth(){return this},destroy(){this.active=false}})}};
S.objs={};S.day=10;S.raid={};
c.seedTick(sc,1);assert(!sc.seedDrop);
S.raid.tut='done';S.raid.seed='owed';c.seedTick(sc,1);assert(sc.seedDrop.active);
near=true;c.seedTick(sc,1);assert(!bag.tree_seed);
room=true;c.seedTick(sc,1);c.seedTick(sc,1);assert.equal(bag.tree_seed,1);
delete bag.tree_seed;S.objs={'5,5':{t:'raid_crystal'}};S.raid.growing='5,5';
c.seedTick(sc,1);assert(S.raid.growing);c.seedTick(sc,2);assert(!S.raid.growing);assert.equal(S.raid.next,16);
S.raid={tut:'done'};c.seedTick(sc,1);assert(!bag.tree_seed);
for(const base of ids.filter(id=>!ITEMS[id].floorTrap)){
 const o=S.objs['6,6']={t:base};const n=paid;
 for(const tier of [2,3]){
   c.inspectDefence(sc,'6,6',o); buttons.fortUp.onclick();buttons.fortUp.onclick();
   assert.equal(o.t,base+tier);assert(ASSETS[o.t]);assert.equal(ITEMS[o.t].w,ITEMS[base].w);
 }
 assert.equal(paid,n+2);
}
S.objs={'5,5':{t:'raid_crystal'},'6,6':{t:'tw_post3'},'7,5':{t:'tw_post2'},'5,7':{t:'tw_bell2'},'50,50':{t:'tw_bell3'}};
for(let x=3;x<=8;x++)S.objs[x+',4']={t:'tw_stone3'};
assert.equal(c.fortStats().post,3);assert.equal(c.fortStats().bell,2);assert.equal(c.fortStats().wall,60);
S.objs={'5,5':{t:'tw_gate'},'6,5':{part:'5,5'}};
assert(!c.dynBlock(6,5));assert(!canPlace(6,5,ITEMS.tw_post));
const foe={x:80,y:86},G={forts:['gate','decoy','shrine'].map(kind=>({kind,tier:2,x:80,y:80})),defs:[]};
S.hero={hp:60};c.fortTick(sc,G,[foe],.1);assert.equal(S.hero.hp,68);assert.equal(foe.distracted,4);assert.equal(foe.slowT,1.2);
console.log('Seed collection, growth, prior saves, upgrades, walls, posts, gates, bells, shrines and decoys passed');
const ex=fs.readFileSync('src/expedition.js','utf8');
vm.runInContext(part(ex,'const EN =','// each region'),c);
const enemies=vm.runInContext('EN',c);
for(const id of Object.keys(enemies))ASSETS[id]=true;
ASSETS.en_future=true; enemies.en_future={role:'tank'};
const plan=c.nightPlan({textures:{exists:()=>true}});
assert.equal(plan.elites.length,2);
for(const waves of [3,4,5,6,7]) {
  const roster=new Set();
  for(let wave=1;wave<=waves;wave++){
    const group={plan,wave,waves,tut:waves===3,q:[]};
    c.queueNightWave(group);
    for(const entry of group.q){
      const id=entry.replace(/^elite:/,'');
      assert(enemies[id] && !enemies[id].root && !enemies[id].boss && id!=='en_future');
      roster.add(id);
    }
    if(wave===waves)assert(group.q.some(k=>k.startsWith('elite:')));
  }
  assert(roster.has('en_wolf') && roster.has('en_sh_hound'));
}
assert(!c.nightPlan({textures:{exists:()=>false}}));
const only=c.nightPlan({textures:{exists:id=>id==='en_wolf'}});
assert(only.packs.every(p=>p.ids.join()==='en_wolf'));
S.objs={'5,5':{t:'tw_watch2'},'5,6':{t:'tw_trap'},'4,5':{t:'beehive'}};
const fight={targets:c.raidBuildings(),forts:[]}, building=S.objs['5,5'];
assert.equal(fight.targets.length,1);
const brute={sp:'en_bear',en:enemies.en_bear,x:88,y:100,spr:{play:noop}};
Object.assign(sc,{dirOf:()=> 'up',idleMon:noop,fx:noop});
assert(!c.strikeFort(sc,{...fight,tut:true},brute,2));
assert(!c.strikeFort(sc,{...fight,practice:true},brute,2));
assert(!c.strikeFort(sc,fight,{...brute,en:enemies.en_wolf},2));
assert(c.strikeFort(sc,fight,brute,.4));assert(!building.wear);
for(let i=0;i<4;i++) c.strikeFort(sc,fight,brute,1.7);
assert(c.brokenFort(building));assert.equal(c.raidBuildings().length,0);
assert(c.brokenFort(JSON.parse(JSON.stringify(building))));
const oldPaid=paid;
sc.raid=fight;c.repairFort(sc,'5,5',building);buttons.fixFort.onclick();assert.equal(paid,oldPaid);
sc.raid=null;c.repairFort(sc,'5,5',building);buttons.fixFort.onclick();buttons.fixFort.onclick();
assert.equal(paid,oldPaid+1);assert(!building.wear);assert.equal(building.t,'tw_watch2');
building.wear=4;S.sh={end:1};S.raid={tut:'done'};c.scene=sc;sc.scene={key:'farm'};
vm.runInContext(part(raids,'function raidDue','function raidQuest')+part(raids,'function raidMorning','// ---- Bloombeast'),c);
c.raidMorning();assert.equal(building.wear,3);assert(!c.brokenFort(building));
console.log('Existing roster, waves, fallback, protected objects, damage and repairs passed');
// Run the production wave clock with instant kills and a stubbed Phaser scene.
const warnings=[], spawned=[];
Object.assign(c,{toast:m=>warnings.push(m),raidUi:noop,defTick:noop,
 raidFoe:(sc,k,x,y,lv,elite)=>spawned.push([sc.raid.wave,k,elite]),
 raidEnd:(sc,result)=>{sc.raid.done=result}});
vm.runInContext(part(raids,'function raidTick','// a raid foe'),c);
S.objs={};sc.wilds=[];
for(const waves of [3,4,7]){
 const raid=sc.raid={plan,wave:0,waves,tut:waves===3,q:[],qt:0,pause:2.5,lv:24,
   temp:[],hp:100,cd:{},spawns:[[1,1]],extraPause:2};
 warnings.length=spawned.length=0;
 for(let i=0;i<5000 && !raid.done;i++) c.raidTick(sc,.05);
 assert.equal(raid.done,'won');assert.equal(warnings.length,waves);
 assert.equal(new Set(spawned.map(s=>s[0])).size,waves);
 assert(spawned.at(-1)[2]);assert(spawned.every(s=>enemies[s[1]]));
}
console.log('Wave clock, spawn queue, warnings and victory passed');

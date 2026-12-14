const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const raids=fs.readFileSync('src/raids.js','utf8'),game=fs.readFileSync('src/game.js','utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const S={objs:{}},ITEMS={},ASSETS={},RECIPES=[],CRAFT_TABS=[['Village',[]]];
// the pictures live in art/props/raid (tools/art/cut_raid_defences.py) since 14 Dec 2026
for(const f of fs.readdirSync('art/props/raid'))if(f.endsWith('.png'))ASSETS[f.slice(0,-4)]='data:image/png;base64,'+fs.readFileSync('art/props/raid/'+f).toString('base64');
const c=vm.createContext({S,ITEMS,ASSETS,RECIPES,CRAFT_TABS,OBJ_TEX:{},T:16,opts:{reduceMotion:true},
  SITES:{},boardAt:()=>false,exitBlock:()=>false,fenceAt:()=>false});
vm.runInContext(part(raids,'const RAID_FIRST =','const raidS =')+
 part(game,'function dynBlock','const blocked =')+part(raids,'function raidFlow','const flowStep')+
 'function tick(sc,G,dt){'+part(raids,'  // defences: Hollis','  defTick(sc, G, dt);')+'}',c);
const canPlace=vm.runInContext('({'+part(game,'  canPlace(fx, fy, it) {','  // the old game')+'}).canPlace',c);
const ids=CRAFT_TABS[0][1];
assert.equal(new Set(ids).size,13);
for(const id of ids){
  assert.equal(RECIPES.filter(r=>r.out===id).length,1);
  const png=Buffer.from(ASSETS[id].split(',')[1],'base64');
  assert.equal(png.toString('ascii',1,4),'PNG'); assert.equal(png[25],6);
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

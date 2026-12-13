const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const raids=fs.readFileSync('src/raids.js','utf8'),game=fs.readFileSync('src/game.js','utf8');
const part=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
const S={objs:{}},ITEMS={},ASSETS={},RECIPES=[],CRAFT_TABS=[['Village',[]]];
const c=vm.createContext({S,ITEMS,ASSETS,RECIPES,CRAFT_TABS,OBJ_TEX:{},T:16,opts:{reduceMotion:true},
  SITES:{},boardAt:()=>false,exitBlock:()=>false,fenceAt:()=>false});
vm.runInContext(part(raids,'const TOWER =','const raidS =')+raids.slice(raids.indexOf('// Native transparent'))+
 part(game,'function dynBlock','const blocked =')+part(raids,'function raidFlow','const flowStep')+
 'function tick(sc,G,dt){'+part(raids,'  // defences: Hollis','  defTick(sc, G, dt);')+'}',c);
const canPlace=vm.runInContext('({'+part(game,'  canPlace(fx, fy, it) {','  // the old game')+'}).canPlace',c);
const ids=CRAFT_TABS[0][1];
assert.equal(new Set(ids).size,6);
for(const id of ids){
  assert.equal(RECIPES.filter(r=>r.out===id).length,1);
  const png=Buffer.from(ASSETS[id].split(',')[1],'base64');
  assert.equal(png.toString('ascii',1,4),'PNG'); assert.equal(png[25],6);
  assert(png.readUInt32BE(16)<=22);
  S.objs={'5,5':{t:id}};
  const floor=['tw_trap','tw_honey','tw_spore'].includes(id);
  assert.equal(c.dynBlock(5,5),!floor);
  assert(!canPlace(5,5,ITEMS[id]));
  const route=c.raidFlow({passable:(x,y)=>y===5 && !c.dynBlock(x,y)},1,5,10);
  assert.equal(route.has('8,5'),floor);
  const events=[],G={temp:[],lv:20,cd:{}};
  const sc={wilds:[29,0,17,100].map(dx=>({x:88+dx,y:92,hp:100,raid:true})),
    statusOn:(w,k)=>events.push([k,w.x-88]),shoot:()=>events.push('shot'),fx:()=>{},hitWild:()=>events.push('hit')};
  c.tick(sc,G,.05);
  assert.deepEqual(events, {tw_frost:[['chilled',0],['chilled',17]],tw_honey:[['rooted',0]],
    tw_spore:[['withered',29],['withered',0],['withered',17]],tw_watch:['shot'],tw_brazier:['hit','hit','hit'],tw_trap:['hit']}[id]);
  events.length=0;c.tick(sc,G,.05);assert.equal(events.length,0);
}
console.log('Six recipes, textures, pathfinding, placement, raid targets and cooldowns passed');

// Run from the repository root with node tests/discoveries.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync('src/'+n+'.js','utf8');
const game=read('game'), ex=read('expedition');
const noop=()=>{}, S={gold:0,hero:{hp:30},mon:{hp:15},team:[],ranch:[]};
let buttons={}, full=false, food=1, paused=false, saves=0;
const inventory={}, modal=(html,wire)=>{buttons={};wire()};
const ctx=vm.createContext({S,RW_SEED:{wild:9},SH_SEED:{lily:.3},EGG_NEST:23,FABLED_ODDS:500,creaturePool:()=>[{sp:'test',d0:1,d1:8}],window:{},T:16,ASSETS:{en_sh_fly:true},SPECIES:{test:{}},
  rwCreaturePick:()=> 'test', monTex:()=> 'test', monPic:()=>'',itemName:id=>id,
  invRoom:()=>!full, invCount:()=>food,invRemove:()=>food--,ITEMS:{kibble:{}},
  TEAM_MAX:3, RESCUE_MAX:10,monNew:(sp,lv)=>({sp,lv}), SND:{jingle:noop},
  heroMax:()=>100,monMax:()=>80,eggOf:()=> 'egg_'+S.run.reg,
  rwGain:(id,n)=>{inventory[id]=(inventory[id]||0)+n;return n},
  modal,$:id=>buttons[id] ||= {},closeModal:()=>{buttons={}},modalOpen:()=>paused,
  rwHud:noop,toast:noop,ui:noop,save:()=>saves++,stat:noop,bountyEv:noop,popNum:noop,sfx:noop});
const run=s=>vm.runInContext(s,ctx);
run(game.match(/^function mulberry.*$/m)[0]+'\n'+read('rooms')+'\n'+read('valley')+'\n'+
 ex.slice(0,ex.indexOf('function rwStart('))+ex.slice(ex.indexOf('function rwRoom('),ex.indexOf('class Expedition extends'))+
 ex.slice(ex.indexOf('// Optional discoveries.')));
const findPath=run('({'+game.slice(game.indexOf('  findPath(sx'),game.indexOf('  moveVec() {',game.indexOf('  findPath(sx')))+'}).findPath');
function display(x,y){
  return new Proxy({x,y,width:16,height:16,displayHeight:16,setPosition(a,b){this.x=a;this.y=b;return this}},
    {get:(t,k)=>t[k]||function(){return this}});
}
function scene(room,key){
  const [tx,ty]=room.gaps.find(g=>g.role==='in').tiles[0];
  return {roomKey:key,room,cleared:true,p:{tx,ty,x:tx*16+8,y:ty*16+14},front:()=>[0,0],dirOf:()=>'left',findPath,
    passable:(x,y)=>room.grid[y]?.[x]===0,anims:{exists:()=>true},textures:{exists:()=>true},
    add:{sprite:display,text:display},addFoe:(k,x,y)=>({hp:10,x,y,k}),chips:noop};
}
const sample={},counts={};
for(const flags of [{tut:1},{chal:{}}]) {ctx.rwDiscoveries(flags);assert(!flags.discoveries)}
for(const reg of ['rootwood','hollows']) for(let seed=1;seed<=24;seed++){
  const R=S.run={reg,seed,cage:null,rooms:{},graph:ctx.rwGraph(seed,{})};
  const before=JSON.stringify(R.graph);
  ctx.rwDiscoveries(R);
  assert.equal(before,JSON.stringify(R.graph));
  const again={seed};ctx.rwDiscoveries(again);assert.deepEqual(again.discoveries,R.discoveries);
  assert.notEqual(R.discoveries[0].kind,R.discoveries[1].kind);
  for(const n of Object.values(R.graph.nodes).sort((a,b)=>a.d-b.d)){
    R.depth=n.d;R.node=n.id;
    const room=ctx.rwRoom(R,n.d,false),sc=scene(room,n.id),st=R.rooms[n.id]={cleared:true};
    const grid=JSON.stringify(room.grid);
    ctx.rwDiscover(sc,st,false);assert.equal(grid,JSON.stringify(room.grid));
    if(!st.discovery)continue;
    assert(!n.ev && !n.creature && !room.rescue && n.d>1 && room.kind!=='guardian');
    const e=st.discovery;
    assert(sc.passable(e.x,e.y));
    if(['thief','rubble','curse','nest'].includes(e.kind)){
      const targets=ctx.rwDiscoveryTiles(sc,e.x,e.y).filter(([x,y,d])=>d>=5&&d<=14&&Math.hypot(x-e.x,y-e.y)>=4);
      assert(targets.length>=2,reg+' '+seed+' '+e.kind+' '+targets.length);
    }
    const again=scene(room,n.id);ctx.rwDiscover(again,st,true);
    assert.equal(again.discovery.e,e);
    counts[e.kind]=(counts[e.kind]||0)+1;
    sample[e.kind] ||= {sc,R,st,depth:n.d};
  }
  assert.equal(R.discoveries.filter(s=>s.room).length,2);
}
console.log(counts);
assert.equal(Object.keys(sample).length,8);
const press=i=>buttons['discover'+i].onclick();
function load(kind){
  const {sc,R,st,depth}=sample[kind];S.run=R;R.depth=depth;R.node=sc.roomKey;
  const {x,y}=st.discovery; Object.assign(sc.p,{tx:x,ty:y,x:x*16+8,y:y*16+14});
  assert(ctx.discoveryNear(sc)); return sc;
}
function reload(sc){
  const copy=scene(sc.room,sc.roomKey);
  ctx.rwDiscover(copy,JSON.parse(JSON.stringify(S.run.rooms[sc.roomKey])),true);
  return copy;
}
function start(kind){
  const sc=load(kind);
  ctx.discoveryUse(sc);press(0);
  assert(sc.discovery.mode,kind);assert(!reload(sc).discovery);
  return sc;
}
for(const kind of ['curse','nest']){
  const sc=start(kind),a=sc.discovery, gold=S.gold;
  assert.equal(a.foes.length,2);
  a.foes[0].hp=0;ctx.discoveryTick(sc,.05);assert.equal(a.mode,'fight');
  a.foes[1].hp=0;ctx.discoveryTick(sc,.05);
  assert.equal(reload(sc).discovery.e.state,'prize');
  if(kind==='nest'){full=true;ctx.discoveryUse(sc);assert(sc.discovery);full=false;}
  ctx.discoveryUse(sc);assert(!reload(sc).discovery);
  assert.equal(S.gold-gold,kind==='curse'?a.e.gold:0);
  if(kind==='nest')assert.equal(inventory['egg_'+S.run.reg],1);
}
{
  const sc=start('rubble'),a=sc.discovery,gold=S.gold;
  paused=true;ctx.discoveryTick(sc,12);assert.equal(a.left,9);paused=false;
  ctx.discoveryTick(sc,10);assert.equal(S.gold,gold);assert(!sc.discovery);
}
{
  const sc=start('thief'),a=sc.discovery,gold=S.gold;
  sc.p.x=0;sc.p.y=0;
  for(let i=0;i<60;i++)ctx.discoveryTick(sc,.05);
  sc.p.x=a.obj.x;sc.p.y=a.obj.y;
  ctx.discoveryTick(sc,.05);assert.equal(S.gold,gold+a.e.gold);assert(!sc.discovery);
}
{
  const sc=load('camp');full=true;ctx.discoveryUse(sc);press(0);assert(sc.discovery);
  full=false;ctx.discoveryUse(sc);const stale=buttons.discover1.onclick;
  press(0);stale();assert(!sc.discovery);assert(!reload(sc).discovery);
}
{
  const sc=load('spring');ctx.discoveryUse(sc);press(0);assert.equal(S.hero.hp,70);
  assert(!reload(sc).discovery);
}
{
  const sc=load('vault'),a=sc.discovery,gold=S.gold;
  const keys=a.e.order.map(k=>['Bloom','Rain','Seed'].indexOf(k));
  ctx.discoveryUse(sc);press((keys[0]+1)%3);assert(sc.discovery);
  keys.forEach(press);assert.equal(S.gold,gold+a.e.gold);assert(!reload(sc).discovery);
}
{
  const sc=load('hurt');S.team=[{},{}];food=0;ctx.discoveryUse(sc);assert(!buttons.discover0);
  food=1;ctx.discoveryUse(sc);press(0);assert.equal(food,0);assert.equal(S.ranch.length,1);
  assert(!reload(sc).discovery);
}
console.log('All eight encounter flows passed, including inventory limits and save round trips.');
{
  const harvest=run('({'+ex.slice(ex.indexOf('  harvest(nd) {'),ex.indexOf('    const D = rwND(nd.k), anim'))+' throw Error("harvest was allowed") }}).harvest');
  harvest.call({discovery:{mode:'fight'}},{lock:false});
  assert.throws(()=>harvest.call({},{lock:false}),/harvest was allowed/);
}

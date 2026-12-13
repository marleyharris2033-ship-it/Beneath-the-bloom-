// Run from the repository root with node tests/valley-life.cjs
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const fun = fs.readFileSync('src/fun.js','utf8'), game = fs.readFileSync('src/game.js','utf8');
const S = { day:1,time:720,weather:'sun',mon:{bond:0},named:true,petDay:1,fetch:{day:1,n:3} };
const homes = {bram:{b:'smith',state:'resident',x:1,y:1},iris:{b:'clinic',state:'resident',x:14,y:1}};
const RESIDENTS = {bram:{first:'Bram',spr:'bram',anim:'b_'},iris:{first:'Iris',spr:'iris',anim:'i_'}};
const TOWN_B = {smith:{door:3,h:4,name:'Smithy'},clinic:{door:3,h:4,name:'Clinic'}};
const ctx=vm.createContext({S,T:16,RESIDENTS,TOWN_B,resRec:id=>homes[id],shopOf:()=>true,
  modalOpen:()=>false,document:{body:{classList:{contains:()=>false}}},opts:{reduceMotion:false},
  isWet:w=>w==='rain'||w==='storm', BOND_HEART:200, popNum(){}, save(){}, toast(){}, sfx(){},
  SPECIES:{a:{type:'Leaf'},b:{type:'Tide'}},blocked:()=>false,monSp:()=>'a'});
const run = code=>vm.runInContext(code,ctx);
run(fun.slice(fun.indexOf('const MEAL_BOND'),fun.indexOf('ITEMS.toy_ball ='))+
  fun.slice(fun.indexOf('const partnerHere'),fun.indexOf('// a little thought bubble'))+
  'function emote(){}\n'+fun.slice(fun.indexOf('// A visit belongs')));
const findPath=run('({'+game.slice(game.indexOf('  findPath(sx'),game.indexOf('  moveVec() {', game.indexOf('  findPath(sx')))+'}).findPath');
const ids=['bram','iris','pip','hazel','fern','arthur','rowan','abel'];
for(let n=1;n<=8;n++) for(let day=1;day<=8;day++) {
  const roster=ids.slice(0,n), plan=ctx.valleyPlans(roster,day,720,'sun');
  assert.equal(Object.keys(plan).length,n);
  for(const [id,p] of Object.entries(plan)) if(p.peer){
    assert.equal(plan[p.peer].peer,id);assert.equal(plan[p.peer].home,p.home);
    assert.notEqual(plan[p.peer].slot,p.slot);
  }
}
assert.equal(Object.keys(ctx.valleyPlans(ids,1,720,'storm')).length,0);
assert.equal(ctx.valleyPlans(ids,2,720,'snow').iris.kind,'shelter');
assert.equal(ctx.valleyPlans(ids,1,390,'sun').bram.kind,'morning');
assert.equal(ctx.valleyPlans(ids,1,1080,'sun').hazel.home,'hazel');
const sprite=()=>({scene:true,visible:false,setVisible(v){this.visible=v;return this},
  setPosition(x,y){this.x=x;this.y=y;return this},setDepth(){return this},play(k){this.anim=k},anims:{stop(){}}});
let trapped=false;
const sc={scene:{key:'farm'},time:{now:0,delayedCall(){}},p:{tx:0,ty:0,x:0,y:0},bram:sprite(),iris:sprite(),
  passable(x,y){return x>=0 && x<25 && y>=5 && y<10 && !(x===12 && (trapped||y===5))},
  anims:{exists:()=>true},dirOf:()=>'down',findPath,dirMon:()=>'down',idleMon(){},tweens:{add(){}}};
function advance(n=300) {
  while(n--) {
    sc.time.now+=50; ctx.valleyTickLife(sc,.05);
    for(const v of [sc.bram,sc.iris]) if(v.visible) assert(sc.passable(Math.floor(v.x/16),Math.floor((v.y-2)/16)));
  }
}
advance();
assert(sc.valleyLife.actors.bram.met && sc.valleyLife.actors.iris.met);
assert.match(ctx.residentWhere(sc,'bram','Smithy'),/Lunch with Iris/);
assert.match(ctx.residentGreeting(sc,'iris'),/Bram/);
S.time=840;advance();assert(!sc.bram.visible && !sc.iris.visible);
S.time=1080;advance();assert.match(ctx.residentWhere(sc,'iris','Clinic'),/Supper/);
sc.raid={};advance(12);assert(!sc.bram.visible && !sc.iris.visible);
sc.raid=null;trapped=true;advance();assert(!sc.valleyLife.actors.bram.met);
trapped=false;S.time=1260;advance();assert(!sc.bram.visible && !sc.iris.visible);
assert.equal(S.mon.petDay,1);assert.equal(S.mon.fetch.n,3);assert(!S.fetch);
sc.mon={x:16,y:10};sc.mspr=sprite().setVisible(true);sc.mspr.sp='a';
ctx.monPet(sc);assert.equal(S.mon.bond,0);
S.mon={name:'Pip',bond:0};ctx.monPet(sc);ctx.monPet(sc);assert.equal(S.mon.bond,10);
for(let i=0;i<7;i++){
  sc.fetch={t:1,st:'back',ball:{destroy(){}}};sc.mon.x=0;
  ctx.fetchTick(sc,.05);
}
assert.equal(S.mon.fetch.n,5);assert.equal(S.mon.bond,30);
ctx.bondEarn(S.mon,995);assert.equal(S.mon.bond,1000);
S.time=1340;ctx.partnerMoment(sc,.05);assert(ctx.partnerMoment(sc,5));
sc.p.x=2;assert(!ctx.partnerMoment(sc,.05));assert(!sc.mon.nap);
assert(!ctx.offShift(sc,sc.mon,sc.mspr,.1,'Shade'));
assert(!ctx.offShift(sc,sc.mon,sc.mspr,.1,'Glow'));
assert(ctx.offShift(sc,sc.mon,sc.mspr,.1,'Leaf'));
S.time=720;const make=(sp,x)=>({sp,x,y:20,spr:sprite().setVisible(true)});
const a=make('a',10),b=make('b',80);sc.campBeasts=[a,b];
assert(ctx.campMoment(sc,a,.05));assert(a.x>10);
S.rain=true;const x=a.x;assert(ctx.campMoment(sc,a,.05));assert.equal(a.x,x);assert(!ctx.campMoment(sc,b,.05));
// Validate the actual porch draw and lighting hooks through a second site rebuild.
const lampPart = () => ({setVisible(on){this.visible=on}});
let cleaned = 0;
ctx.softGlow = () => ({...lampPart(),heart:lampPart(),night:lampPart()});
ctx.glowOff = () => cleaned++;
ctx.sfx = () => {};
S.res=homes; S.time=1080; S.rain=false;
const lights={textures:{exists:()=>true},siteSpr:[],glows:[],night:{setAlpha(){}},
  add:{image:()=>({...sprite(),setOrigin(){return this}})}};
run(game.slice(game.indexOf('function townDraw(sc)'),game.indexOf('// The notice board',game.indexOf('function townDraw(sc)'))));
ctx.townDraw(lights);ctx.townDraw(lights);
assert.equal(cleaned,2);assert.equal(lights.porchLights.length,2);
const light=run('({'+game.slice(game.indexOf('  light() {'),game.indexOf('  drawRain(dt)'))+'}).light');
for(const [t,on] of [[1079,false],[1080,true],[1439,true],[1500,true],[360,false]]){
  S.time=t;light.call(lights);
  for(const lamp of lights.porchLights) assert([lamp,lamp.heart,lamp.night].every(g=>g.visible===on));
}
console.log('Valley schedules, visits, pathfinding, care, sleep, play and lighting checks passed');

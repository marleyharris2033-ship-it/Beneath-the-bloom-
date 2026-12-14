const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const game=fs.readFileSync('src/game.js','utf8');
function part(a,b){const i=game.indexOf(a),j=game.indexOf(b,i+a.length);assert(i>=0 && j>i,a);return game.slice(i,j)}
const S={mon:{}},ctx=vm.createContext({ASSETS:{},S,T:16,stStun:()=>false,stMul:()=>1,
 DV:{left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]}});
const run=s=>vm.runInContext(s,ctx);
run(part('const SPECIES =','// where each can be rescued')+part('// Motion profiles','class Farm extends'));
const methods=run('({'+[part('  followMon(dt) {','  // the Lumberjack'),part('  idleMon(m, spr) {','  wander('),part('  dirMon(vx','  dirOf(vx'),part('  freeP(px','  tileSync()'),part('  findPath(sx, sy','  moveVec()')].join(',')+'})');
const species=run('SPECIES');
const dummy=()=>({visible:true,alpha:1,sp:'flickit',anims:{isPlaying:false,stop(){this.isPlaying=false}},
 setFrame(n){this.frame={name:n}},setAlpha(n){this.alpha=n},play(key){this.anims.isPlaying=true;this.key=key}});
for(const [sp,q] of Object.entries(species)){
 const spr=dummy();spr.sp=sp;
 for(const [r,dir] of ['down','left','right','up'].entries()){
  const m={dir},cols=q.cols||4, seen=new Set();
  for(let i=0;i<125;i++){ctx.bloomStep(m,spr,.75);assert.equal(Math.floor(spr.frame.name/cols),r);seen.add(spr.frame.name)}
  assert.equal(seen.size,cols);
 }
 const frames=ctx.bloomFrames(sp,[{},{},{},{}],'attack');
 assert.equal(frames[0].duration+frames[1].duration+100,['magic','ranged'].includes(q.role)?200:170);
}
function scene(){return {...methods,p:{x:88,y:94,dir:'right'},mon:{x:56,y:94,dir:'right'},mspr:dummy(),
 trail:[[56,94],[88,94]],passable:(x,y)=>x>=0&&y>=0&&x<64&&y<64}}
for(const hz of [20,30,60,90,120]){
 const sc=scene(),m=sc.mon,p=sc.p,dt=1/hz;
 const move=(vx,vy,n=hz)=>{
  for(let i=0;i<n;i++){
   p.x+=vx*dt;p.y+=vy*dt;
   const [x,y]=sc.trail.at(-1);
   if(Math.hypot(p.x-x,p.y-y)>=1){sc.trail.push([p.x,p.y]);if(sc.trail.length>120)sc.trail.shift()}
   const a=m.x,b=m.y;sc.followMon(dt);
   assert(Math.hypot(m.x-a,m.y-b)<=184*dt+.001);
   assert.equal(sc.mspr.alpha,1);assert(sc.freeP(m.x,m.y));
  }
 };
 move(96,0);move(0,96);move(-96,0);move(96,0);move(0,0);
 assert(Math.abs(p.x-m.x-32)<.5);assert(sc.mspr.key.includes('idle'));
 const x=m.x,y=m.y;move(0,0);assert.equal(x,m.x);assert.equal(y,m.y);
 for(const act of ['hit','faint','atk']){m.act=act;move(0,0);assert.equal(m.x,x)}
}
const sc=scene(),m=sc.mon;
sc.passable=(x,y)=>x>=0&&y>=0&&x<64&&y<64&&!(x===5&&y>=3&&y<=6);
sc.p.x=152;sc.trail=[[120,94],[152,94]];
for(let i=0;i<180;i++){sc.followMon(1/60);assert(sc.freeP(m.x,m.y));assert.equal(sc.mspr.alpha,1)}
assert(Math.abs(m.x-120)<1);
sc.p.x=600;sc.trail=[[568,94],[600,94]];
for(let i=0;i<60;i++){const x=m.x;sc.followMon(1/60);if(Math.abs(x-m.x)>4)assert.equal(sc.mspr.alpha,0)}
assert.equal(sc.mspr.alpha,1);assert.equal(m.x,568);
console.log(Object.keys(species).length+' species passed, motion at 20–120 Hz, turns, stops, obstacles and warps passed');
// Head-on crossing. In a one-tile passage there is no room to dodge.
for(const hz of [20,30,60,90,120]) for(const narrow of [true,false]){
 const sc=scene(),m=sc.mon,p=sc.p;
 if(narrow)sc.passable=(x,y)=>y===5;
 let closest=1000;
 for(let i=0;i<2*hz;i++){
   p.dir=i<hz?'right':'left';p.x+=(i<hz?96:-96)/hz;
   sc.trail.push([p.x,p.y]);sc.followMon(1/hz);
   closest=Math.min(closest,Math.hypot(p.x-m.x,p.y-m.y));
   assert(sc.freeP(m.x,m.y));assert.equal(sc.mspr.alpha,1);
 }
 if (!narrow) assert(closest>=18,'reversal gap '+closest);
 assert.equal(m.dir,'left');
}
const noop=()=>{};
Object.assign(ctx,{sk:()=>0,skHas:()=>false,stHas:()=>false,monMax:()=>100,monRole:()=> 'tank',
 monSp:()=> 'cragbadger',monStat:()=>5,elMult:()=>1,sfx:noop,ui:noop,toast:noop});
const fight=run('({'+part('  hurtMon(dmg, el) {','  // the Fablemon fights by')+
 part('  monFight(dt) {','\n  },')+'}})');
Object.assign(sc,fight,{time:{now:1000,delayedCall:noop},floatNum:noop,foeStatus:noop,wilds:[]});
S.mon.hp=30;
sc.mspr.once=(ev,cb)=>sc.complete=cb;
for(const [damage,action] of [[10,'hit'],[50,'faint']]){
 sc.time.now+=600;sc.hurtMon(damage,'Leaf');
 assert.equal(m.act,action);
 const key=sc.mspr.key;for(let i=0;i<20;i++){
  assert(sc.monFight(.016));sc.followMon(.016);assert.equal(key,sc.mspr.key);
 }
 sc.complete();assert.equal(m.act,null);
}
assert(S.mon.down);assert.equal(sc.mspr.alpha,.5);assert(sc.monFight(.05));
console.log('Hit and faint playback locks passed');

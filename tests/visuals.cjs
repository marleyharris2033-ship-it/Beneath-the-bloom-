// Run from the repository root with node tests/visuals.cjs
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {EventEmitter}=require('node:events');
const valley=fs.readFileSync('src/valley.js','utf8'), game=fs.readFileSync('src/game.js','utf8');
const ter=Array.from({length:22},(_,i)=>Array(34).fill(i===6?2:0));
const opts={}, S={time:720,day:2,mon:{},weather:'sun',soil:{},objs:{a:{t:'bell',wear:2},b:{t:'raid_crystal'}},
  res:{bram:{x:2,y:2,b:'smith',state:'resident',tier:3}}};
const pref={matches:false};
const ctx=vm.createContext({S,T:16,ter,opts,W:34,H:22,Phaser:{BlendModes:{ADD:1}},
  TOWN_B:{smith:{w:8,h:4,door:3}},ROOTGATE:{door:[5,4]},DOOR:{x:8,y:7},DEFENCE:{bell:{kind:'bell'}},
  STATUS:{burn:{el:'Ember'}},SPECIES:{fox:{type:'Ember'}},matchMedia:()=>pref,rwSwamp:()=>true,
  held:()=>({id:'staff'}),runeOf:()=>null,sockOf:()=>null,WEAPONS:{staff:{el:'Tide'}},
  HOUSE:{x:1,y:1},MACH:{},machReady:()=>true,cropRipe:()=>false});
const run=s=>vm.runInContext(s,ctx);
run(game.slice(game.indexOf('const EL = {'),game.indexOf('\n};',game.indexOf('const EL = {'))+3));
run(valley.slice(valley.indexOf('// Bloom visual layers')));
const els=run('EL.order');
let layers=0,marks=0;
function drawable(){
  const o={active:true,setVisible(v){this.visible=v;return this;}};
  for(const m of 'setDepth setBlendMode clear fillStyle lineStyle fillEllipse strokeEllipse fillRect fillTriangle lineBetween setOrigin setFlipX setFlipY setPosition setTexture setAlpha setDisplaySize setTint'.split(' '))
    o[m]=function(...args){
      for(const a of args)if(typeof a==='number') assert(Number.isFinite(a),m);
      if(m==='strokeEllipse')marks++;
      return this;
    };
  return o;
}
const sprite=()=>({visible:true,alpha:1,active:true,texture:{key:'fox'},frame:{name:0},displayWidth:32,sp:'fox'});
function scene(key){
  return {scene:{key},time:{now:50},events:new EventEmitter(),add:{graphics(){layers++;return drawable()},image:drawable},
    cam:{zoom:3,worldView:{x:0,y:0,width:320,height:200,right:320,bottom:200},
      setZoom(z){this.zoom=z},setFollowOffset(x,y){this.offset=[x,y]}},
    room:key==='rootwood'?{ter}:undefined,pspr:sprite(),mspr:sprite(),p:{x:80,y:92},mon:{x:110,y:92},
    wilds:[{x:144,y:45,en:{boss:true},act:'wind',t:.4,hp:2,spr:sprite(),st:{burn:{t:2}}}],
    vtrees:[{spr:{x:120,y:110,active:true}}],objSpr:{a:{x:95,y:89,height:18,active:true},b:{x:112,y:62,height:24,active:true}}};
}
function tick(sc,ms=16){sc.time.now+=ms;ctx.bloomFrame(sc)}
const sc=scene('farm');
tick(sc);
const f=sc.bloomFX;
assert(f.heroMirror.visible && f.companionMirror.visible);
sc.mon.rejoin=true;sc.p.y=71;tick(sc);
assert(!f.heroMirror.visible && !f.companionMirror.visible);
sc.mon.rejoin=false;sc.p.y=92;tick(sc);
assert(f.companionMirror.visible);
const o={im:{x:81,y:92},ph:1,bx:81};
for(let i=0;i<12;i++)ctx.bloomBend(sc,o,1,1,1);
assert(o.im.x>81);
sc.raid={hp:90,max:100,x:112,y:64,pause:1};
for(const weather of ['storm','snow','sun']){
  S.weather=weather;S.rain=weather==='storm';
  for(let i=0;i<45;i++){sc.raid.hp-=.3;tick(sc)}
}
assert.equal(layers,3);
for(const [detail,max] of [['high',120],['medium',72],['low',32]]){
  opts.effects=detail;tick(sc);
  for(let i=0;i<100;i++)ctx.bloomBurst(sc,80,80,0xffd378,'ring',18);
  assert.equal(f.count,max);tick(sc);assert(f.count<=max);assert(f.pool.length<=120);
}
opts.effects='high';
for(let i=0;i<60;i++)tick(sc,48);
assert.equal(f.limit,1);
for(let i=0;i<780;i++)tick(sc);
assert.equal(f.limit,3);
opts.reduceMotion=true;marks=0;tick(sc);
assert.equal(f.count,0);assert(!f.heroMirror.visible && !f.companionMirror.visible);
assert(marks>=2,'wind-up visible with reduced effects');
ctx.bloomBurst(sc,0,0);tick(sc);assert.equal(f.pool[0].k,'still');
opts.reduceMotion=false;pref.matches=true;assert.equal(ctx.bloomQuality(sc),0);pref.matches=false;
for(const key of ['house','shop','rootwood']){
  const s=scene(key);tick(s);
  for(const el of els){ctx.bloomBurst(s,45,60,0xff8877,el,3);tick(s)}
  for(const weapon of 'sword battleaxe dagger spear hammer bow crossbow staff wand scythe katana greatsword trident halberd rapier mace spellbook gauntlets'.split(' ')){
    ctx.bloomSwing(s,weapon,[1,0],22,null,false);tick(s);
  }
  ctx.bloomFocus(s);s.time.now+=560;s.events.emit('update');assert(s.cam.zoom>3);
  s.p.step=true;s.events.emit('update');assert.equal(s.cam.zoom,3);assert.deepEqual(s.cam.offset,[0,0]);
  assert.equal(s.events.listenerCount('update'),0);
  const old=s.bloomFX;old.top.active=false;tick(s);assert.notEqual(s.bloomFX,old);
}
console.log('Four scenes, reflections, weather, raid, elements, attacks, camera release, particle caps and reduced motion passed');

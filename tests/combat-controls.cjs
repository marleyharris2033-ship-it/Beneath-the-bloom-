// Run with node tests/combat-controls.cjs. Exercise real input listeners and both damage paths.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const game = fs.readFileSync('src/game.js','utf8'), expedition = fs.readFileSync('src/expedition.js','utf8');
function part(code, left, right) {
  const i = code.indexOf(left), j = code.indexOf(right, i + left.length);
  assert(i >= 0 && j > i, left);
  return code.slice(i,j);
}
const nothing = () => {}, nodes = {};
function target() {
  const listeners = {};
  return {hidden:true,style:{},classList:{contains:()=>false,toggle:nothing,remove:nothing},setAttribute:nothing,
    setPointerCapture:nothing,getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),
    addEventListener(k,fn){ (listeners[k] ||= []).push(fn); },
    fire(k,e){for(const fn of listeners[k]||[]) fn({preventDefault:nothing,...e});}};
}
const window = target(), document = {...target(),hidden:false,body:{matches:()=>false}}, $ = id => nodes[id] ||= target();
const S = {equip:{hand:'wooden_shield'},hero:{hp:100}}, sounds=[];
let pad, modal=false, rolls=0;
const scene = window.scene = {p:{x:10,y:10},scene:{key:'rootwood'},events:{once:nothing},time:{now:1000,delayedCall:nothing},
  heavyEnd:nothing,hitStop:nothing,heroDodge(){rolls++},cam:{shake:nothing},pspr:{setTint:nothing},
  floatNum:nothing,foeStatus:nothing,bossHit:nothing,wilds:[]};
const ctx = vm.createContext({calmBloom:()=>ctx.opts.reduceMotion,bloomBurst(){},window,document,scene,S,$,navigator:{getGamepads:()=>[pad]},addEventListener:window.addEventListener,
  applyHud:nothing,modalOpen:()=>modal,stStun:()=>false,stHas:()=>false,chalTw:()=>false,wEl:nothing,armRes:()=>1,
  heroTaken:n=>n,ui:nothing,popNum:nothing,sfx:n=>sounds.push(n),held:nothing,sk:()=>0,opts:{reduceMotion:true},HITSTOP_MS:[40,85]});
const run = s => vm.runInContext(s,ctx);
run(part(game,'function relicWorn(', 'function relicDodge('));
run('let actHeld=false,aimPad=null;'+part(game,'const controls = (','  { const hb = $(\'heal\')')+'})();');
const controls=run('controls');
controls.poll(scene);
assert.equal($('guard').hidden,false);
$('stick').fire('pointerdown',{pointerId:1,clientX:90,clientY:50});
$('stick').fire('pointerdown',{pointerId:2,clientX:0,clientY:50});
assert.equal(run('stick.x'),1);
$('use').fire('pointerdown',{pointerId:2,clientX:20,clientY:20});
$('use').fire('pointermove',{pointerId:2,clientX:20,clientY:60});
$('use').fire('pointerup',{pointerId:3});
assert(run('actHeld && aimPad[1] === 1'));
window.fire('blur');
assert(run('!actHeld && !aimPad && stick.id === null && !stick.x'));
for (const code of [game,expedition]) {
  const hurt=run('({'+part(code,'  hurtHero(dmg, from, hazard','\n  }')+'}}).hurtHero');
  const hit=run('({'+part(game,'  hitWild(w, dmg, from, crit, o)','\n  },')+'}}).hitWild');
  scene.time.now+=2000; S.hero.hp=100;
  $('guard').fire('pointerdown',{pointerId:3});
  scene.time.now+=159; hurt.call(scene,20,{});
  assert.equal(S.hero.hp,100); assert.equal(sounds.at(-1),'parry');
  $('guard').fire('pointercancel',{pointerId:3});
  const foe={hp:100,spr:{active:true},en:{boss:true}};
  hit.call(scene,foe,10,scene.p,false,{impact:'steelHit'});
  assert.equal(foe.hp,85);
  hit.call(scene,foe,10,scene.p,true,{impact:'spellHit'});
  assert.equal(foe.hp,75);
  scene.time.now+=600; window.fire('keydown',{code:'KeyF'});
  scene.time.now+=160; hurt.call(scene,20,{});
  assert.equal(S.hero.hp,92);
  scene.time.now+=501; hurt.call(scene,20,{},true);
  assert.equal(S.hero.hp,72);
  window.fire('keyup',{code:'KeyF'});
  assert.equal(scene.blocking,false);
}
pad={connected:true,mapping:'standard',axes:[.1,-1,1,0],buttons:Array.from({length:17},(_,i)=>({pressed:[1,4].includes(i)}))};
controls.poll(scene); controls.poll(scene);
assert.equal(rolls,1); assert(scene.blocking); assert.equal(controls.pad.x,0); assert.equal(controls.pad.y,-1);
assert.equal(controls.pad.aim[0],1);
controls.poll(scene,true); assert(!scene.blocking && $('guard').hidden);
pad=null; controls.poll(scene); assert(!scene.blocking && !controls.pad.aim);
S.equip.hand=null; controls.poll(scene); window.fire('keydown',{code:'KeyF'}); assert(!scene.blocking && $('guard').hidden);
S.equip.hand='wooden_shield'; modal=true; window.fire('keydown',{code:'KeyF'}); assert(!scene.blocking);
console.log('Combat input and damage checks passed');

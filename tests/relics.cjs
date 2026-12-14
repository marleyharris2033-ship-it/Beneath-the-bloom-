const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const game=fs.readFileSync('src/game.js','utf8'), ex=fs.readFileSync('src/expedition.js','utf8');
const noop=()=>{}, ITEMS={}, S={hero:{hp:100},equip:{},cnt:{chief:100,bog:100},inv:[],gold:0};
for(const icon of ['leaf_ring','lucky_charm','diamond_medal','ember_amulet']) ITEMS[icon]={icon};
let open=false;
const c=vm.createContext({bloomBurst(){},S,ITEMS,ARMOUR:{},INV:1,ASSETS:{},heroMax:()=>100,save:noop,ui:noop,
  toast:noop,sfx:noop,stat:noop,diffOpen:()=>open,rwRegK:()=>S.run.reg,itemIcon:id=>ITEMS[id].icon,
  rwSummary:(kind,reveal)=>reveal, rwHud:noop});
vm.runInContext(game.slice(game.indexOf('// Guardian relics'),game.indexOf('// End guardian relics'))+
 game.slice(game.indexOf('function invAdd('),game.indexOf('const FREE_MATS'))+
 ex.slice(ex.indexOf('const RUN_HOME'),ex.indexOf('function rwShowSummary'))+
 ex.slice(ex.indexOf('function discoveryFinish('),ex.indexOf('function discoveryChoice(')),c);
const root='rootwood',bog='hollows', ring='thorn_oath', band='reed_echo', star='hollow_star',bell='dawn_bell';
function finish(reg=root,diff='hard',extra={},kind='victory',event=null) {
 S.run={reg,diff,relicRun:true,got:{},...extra};
 if(event) {
   const a={e:{kind:event,state:'lost'},mark:{destroy:noop},obj:{destroy:noop}};
   c.discoveryFinish({discovery:a},a,event==='failed'?0:10,'');
 }
 return c.rwEnd(kind)||'';
}
assert.match(c.relicCards(),/Locked/);
finish();open=true;
for(const k of ['lost','extract','defeat']) finish(root,'hard',{},k);
for(const v of [{tut:true},{chal:{}},{relicRun:false}]) finish(root,'hard',v);
finish(root,'normal');
for(const id of [ring,band,star,bell]) c.relicClaim(id);
assert.equal(S.inv.length,0);assert.equal(S.relics.hard[0],0);
finish();assert.match(finish(),/LEGENDARY/);
S.inv=[{id:'stone',n:1}];c.relicClaim(ring);assert(!S.relics.claimed[ring]);
S.relics=JSON.parse(JSON.stringify(S.relics));
for(const id of [ring,band,star,bell]) {
 if(id===band){finish(bog);finish(bog,'nightmare',{relicFind:true});assert.equal(S.relics.find[1],0);}
 if(id===star){
   finish(root,'nightmare');finish(root,'hard',{relicFind:true});
   finish(root,'nightmare',{},'extract','thief');
   assert.equal(S.relics.find[0],0);
   for(const reg of [root,bog]) finish(reg,'nightmare',{},'victory','thief');
 }
 if(id===bell){
   for(const reg of [root,bog]) finish(reg,'nightmare');
   finish(root,'nightmare');c.relicClaim(id);assert(!S.relics.claimed[id]);
   assert.match(finish(bog,'nightmare'),/LEGENDARY/);
 }
 S.inv=[];c.relicClaim(id);assert.equal(S.inv[0].id,id);
 S.inv=[];c.relicClaim(id);assert.equal(S.inv.length,0);
}
S.hero.hp=80;c.relicStrike();assert.equal(S.hero.hp,80);
S.equip={ring1:ring,ring2:band,charm:star};c.relicStrike();assert.equal(S.hero.hp,85);
const sc={time:{now:100},dodgeCd:900};c.relicDodge(sc);assert.equal(sc.dodgeCd,500);
const R={};for(let i=0;i<6;i++)c.relicKill(R);assert.equal(S.hero.hp,95);
S.equip.charm=bell;S.hero.hp=0;c.relicRescue(R);assert.equal(S.hero.hp,30);
S.hero.hp=0;c.relicRescue(R);assert.equal(S.hero.hp,0);
console.log('Relic locks, portal wins, claims and effects passed');

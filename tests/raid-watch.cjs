const assert=require('node:assert/strict'), vm=require('node:vm'),fs=require('node:fs');
const raids=fs.readFileSync('src/raids.js','utf8');
const part=(a,b)=>raids.slice(raids.indexOf(a),raids.indexOf(b,raids.indexOf(a)));
const noop=()=>{}, S={day:8,sh:{end:7},hero:{hp:50},gold:0,objs:{},res:{},raid:{}};
const buttons={}, messages=[],bag={},sc={wilds:[],drawObj:noop};
let slots=0, panel='';
const ctx=vm.createContext({bloomBurst(){},S,document:{body:{classList:{contains:()=>false}}},scene:null,
 modalOpen:()=>false,modal:(html,wire)=>{panel=html;wire()},closeBtn:'',closeModal:noop,$:k=>buttons[k]||={},
 toast:x=>messages.push(x),heroMax:()=>100,ui:noop,save:noop,questUi:noop,setTimeout:noop,
 invAdd:(id,n)=>{const got=Math.min(n,slots);slots-=got;bag[id]=(bag[id]||0)+got;return n-got},
 RUNE_GEM:{Leaf:{}},runeId:()=> 'rune',treatId:()=> 'treat',itemName:id=>id,
 defEnd:()=>'',raidUi:noop,SND:{},stat:noop,defList:()=>[],villageForts:()=>[],fortStats:()=>({wall:0,bell:0}),
 TOWER:{},DEFENCE:{tw_watch:1},brokenFort:b=>b.wear>=3});
vm.runInContext(part('const RAID_FIRST =','// raids are fought')+
 part('const raidS =','function raidQuest')+part('// Only victories fought','// ---- Bloombeast defenders'),ctx);
ctx.raidFollowup(sc);ctx.raidFollowup(sc);assert.equal(messages.length,1);assert.match(messages[0],/tomorrow/);
S.res={bram:{state:'resident'},iris:{state:'resident'},rowan:{state:'construction'}};
assert.deepEqual([...ctx.raidCrew()],['bram','iris']);S.res.rowan.state='resident';
const o=S.objs.a={t:'tw_watch',wear:2};
const G={wave:1,waves:4,kills:10,crew:ctx.raidCrew(),help:{},targets:[{o,key:'a'}],temp:[],
 defs:[{hp:10,max:100},{hp:0,max:100,down:true}],hp:50,max:100,honours:6};
ctx.raidAid(sc,G);assert.equal(o.wear,2);
G.wave=2;ctx.raidAid(sc,G);assert.equal(o.wear,1);assert.equal(S.hero.hp,60);
assert.equal(G.defs[0].hp,25);assert.equal(G.defs[1].hp,0);assert.equal(G.hp,53);
S.raid={tut:'done',next:10,ch2:1};S.day=9;
ctx.raidFollowup(sc);assert.match(messages.at(-1),/assign guards/);
S.day=10;S.objs.crystal={t:'raid_crystal'};S.time=600;
ctx.raidMorning();assert(S.raid.report.automatic);assert.equal(S.raid.fought,undefined);
ctx.raidFollowup(sc);assert.match(panel,/crystal was damaged/);
sc.raid=G;ctx.raidEnd(sc,'won');ctx.raidEnd(sc,'won');
assert.equal(S.raid.fought,1);assert.equal(S.raid.report.kills,10);
S.raid=JSON.parse(JSON.stringify(S.raid));
ctx.raidFollowup(sc);assert.match(panel,/Copper Canopy/);assert.match(panel,/Bram patched/);
assert.equal(S.raid.parcel.treat,2);slots=1;buttons.raidCollect.onclick();assert.equal(S.raid.parcel.treat,1);
slots=8;buttons.raidCollect.onclick();ctx.raidParcel();assert.deepEqual(bag,{treat:2,rune:1});
for(let n=2;n<=6;n++){
 sc.raid={...G,done:false,award:''};ctx.raidEnd(sc,'won');
 assert.equal(S.raid.fought,n);
 if(n===3) assert.equal(S.raid.report.award,'Lantern Watch');
 if(n===6) assert.equal(S.raid.report.award,'Evergreen Heart');
}
sc.raid={...G,practice:true,done:false};ctx.raidEnd(sc,'won');
sc.raid={...G,done:false};ctx.raidEnd(sc,'lost');
assert.equal(S.raid.fought,6);assert.equal(S.raid.report.crystal,25);
console.log('Watch warnings, crew, early sleep, reports, honours and partial collection passed');

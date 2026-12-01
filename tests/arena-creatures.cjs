const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const core=html.slice(html.indexOf('const arena={'),html.indexOf("const canvas=document.querySelector('#game')"));
const creatures=html.slice(html.indexOf('const arenaCreatures=[];'),html.indexOf('function arenaMode(){'));
const knock=html.slice(html.indexOf('function applyHitKnockback('),html.indexOf('function hitEnemy('));
let events=[],itemCount=3,meat=0;
const c={Math,performance,console,COBWEB_RADIUS:1.05,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),keys:{},worldTime:0,player:{x:300,y:0,z:-30,angle:0,area:null,hp:5,maxHP:5,epoch:1,grounded:true,vy:0,pvpStun:0,attackCD:0},room:{seat:'host',epoch:1,bot:false,latestPose:{x:300,y:0,z:30,angle:Math.PI,alive:true,epoch:1}},arenaState:{round:1,stage:'fight',motionTime:0},started:true,paused:false,won:false,inventory:[{id:'spawnEgg',count:3}],selectedSlot:0,ITEMS:{spawnEgg:{max:3},sword:{damage:1}},norm:v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},cobwebSpeed:()=>1,burst:()=>{},jumpDust:()=>{},arenaMode:()=>true,arenaFighting:()=>true,guestWorld:()=>c.room.seat==='guest',stack:(id,count)=>({id,count}),storeStack:item=>{if(item.id==='meat')meat+=item.count;else itemCount+=item.count;item.count=0},refreshInventory:()=>{},removeItem:()=>itemCount>0?!!itemCount--:false,toast:()=>{},roomEvent:(...args)=>events.push(args),armoredDamage:x=>x,tryParry:()=>false,shieldBlocks:()=>false,updateHUD:()=>{},endArena:()=>{},syncPracticeBot:()=>{},grantArenaSupplies:()=>{},practiceEvent:()=>{},smoothTurn:(a,b)=>b};
vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function validArrowDamage('),html.indexOf('const MACE='))+core+knock+creatures+`;globalThis.api={arena,arenaCreatures,arenaMeatDrops,arenaLadders,arenaClimb,arenaSolidAt,arenaFloorHeight,resetArenaCreatures,useArenaSpawnEgg,spawnArenaMonster,hurtArenaCreature,updateArenaCreatures,arenaCreatureSnapshot,receiveArenaCreatures,receiveArenaCreatureEvent,receiveArenaCreatureStrike,applyHitKnockback,updateHitKnockback};`,c);
const a=c.api;c.player.area=a.arena;
c.collides=(x,z,actor)=>Math.abs(x-300)>33.75||Math.abs(z)>43.5||a.arenaSolidAt(x,actor.y||0,z);
c.move=(actor,dx,dz)=>{if(actor.climbing)return;const slow=c.cobwebSpeed();if(!c.collides(actor.x+dx*slow,actor.z,actor))actor.x+=dx*slow;if(!c.collides(actor.x,actor.z+dz*slow,actor))actor.z+=dz*slow;};
a.resetArenaCreatures();assert.equal(a.arenaCreatures.length,0,'arena starts without automatic mobs');
for(let i=0;i<3;i++){c.player.attackCD=0;assert(a.useArenaSpawnEgg());}
c.player.attackCD=0;assert(!a.useArenaSpawnEgg());assert.equal(itemCount,0);assert.equal(a.arenaCreatures.filter(x=>x.kind==='monster'&&x.owner==='host').length,3);
assert(!a.spawnArenaMonster('host',{x:300,y:0,z:-30}));
for(let i=0;i<3;i++)assert(a.spawnArenaMonster('guest',{x:300,y:0,z:30}));assert(!a.spawnArenaMonster('guest',{x:300,y:0,z:30}));
assert(a.arenaCreatures.filter(x=>x.kind==='monster').every(x=>x.hp===5&&x.maxHP===5));
const foe=a.arenaCreatures.find(x=>x.owner==='guest');for(let i=0;i<4;i++)assert(a.hurtArenaCreature(foe,'jab',1,c.player,'host'));assert.equal(foe.hp,1);a.hurtArenaCreature(foe,'jab',1,c.player,'host');assert.equal(foe.hp,0);
const ally=a.arenaCreatures.find(x=>x.owner==='host');assert(!a.hurtArenaCreature(ally,'jab',1,c.player,'host'));assert.equal(ally.hp,5);
const animal={id:'loot-fixture',kind:'rabbit',x:300,y:0,z:0,hp:2,maxHP:2,area:a.arena};a.arenaCreatures.push(animal);a.hurtArenaCreature(animal,'jab',2,c.player,'host');assert.equal(meat,0);assert.equal(a.arenaMeatDrops.find(d=>d.id.endsWith(animal.id)).count,1);
// Space climbs continuously; A/D releases the ladder.
const l=a.arenaLadders[0];Object.assign(c.player,{x:l.x,z:l.z,y:0,grounded:true,jumpBuffer:.15,ladderDetach:0,climbing:null});c.keys[' ']=true;
assert(a.arenaClimb(c.player,.05));assert(c.player.climbing);assert(c.player.y>0);const first=c.player.y;a.arenaClimb(c.player,.05);assert(c.player.y>first);c.keys.a=true;assert(!a.arenaClimb(c.player,.02));assert.equal(c.player.climbing,null);c.keys={};
// Knockback is directional, smooth, stronger for sweeps, and collision safe.
function knockDistance(kind,slow=1){const p={area:a.arena,x:300,y:0,z:-30,grounded:true,vy:0};c.cobwebSpeed=()=>slow;a.applyHitKnockback(p,-1,0,kind);assert.equal(p.x,300);for(let i=0;i<25;i++)a.updateHitKnockback(p,.02);assert.equal(p.knockTime,0);assert(p.vy>0);return p.x-300;}
const jab=knockDistance('jab'),sweep=knockDistance('sweep');assert(jab>1);assert(sweep>jab);assert(knockDistance('jab',.25)<jab*.3);c.cobwebSpeed=()=>1;
const wall=a.arenaLadders[0].box,p={area:a.arena,x:wall.x-wall.w-.5,y:wall.top-.4,z:wall.z,grounded:true,vy:0};a.applyHitKnockback(p,-1,0);for(let i=0;i<25;i++)a.updateHitKnockback(p,.02);assert(p.x<wall.x-wall.w-.3);
// Guest snapshots preserve monster IDs and all five health points.
a.resetArenaCreatures();a.spawnArenaMonster('host',{x:300,y:0,z:0});const rows=a.arenaCreatureSnapshot();a.receiveArenaCreatures(rows);assert.equal(a.arenaCreatures.find(x=>x.kind==='monster').hp,5);
// Host validates a guest request and enforces a separate quota.
c.room.seat='host';events=[];for(let i=0;i<4;i++)a.receiveArenaCreatureEvent(c.room,'arenaSpawn',['r'+i,{x:300,y:0,z:29},1,1]);assert.equal(a.arenaCreatures.filter(x=>x.owner==='guest').length,3);assert.equal(events.at(-1)[2],false);
// A minion lands a telegraphed hit on its owner's opponent, not its owner.
a.resetArenaCreatures();Object.assign(c.player,{x:300,y:0,z:-30,hp:5,inv:0,attackCD:0,climbing:null,grounded:true});a.spawnArenaMonster('guest',{x:300,y:0,z:-28.8});for(let i=0;i<90;i++){c.worldTime+=.02;a.updateArenaCreatures(.02);}assert.equal(c.player.hp,4);assert(c.player.knockTime>0);
assert(html.includes("if(k==='c')selectSlot(7)"));assert(html.includes("[6,'mace',1]"));assert(html.includes("[7,'spawnEgg',3]"));
console.log('PASS: directional / collision-safe knockback, webs reduce knockback, Space climbs, empty arena, mace in slot 7 / R and eggs in slot 8 / C, 3 per owner / round, 5 HP, friendly summons, damage, ground meat drops, snapshots, guest quotas and minion attacks.');

// Keep creature motion, climbing and attack cues in the shared snapshot.
a.resetArenaCreatures();a.spawnArenaMonster('host',{x:300,y:0,z:0});
const shared=a.arenaCreatures.find(x=>x.kind==='monster');Object.assign(shared,{stride:2.4,walkBlend:.8,strike:.15,climbing:true,grounded:false,vy:3});
const snapshot=a.arenaCreatureSnapshot();assert.equal(snapshot.find(row=>row[0]===shared.id).length,16);a.receiveArenaCreatures(snapshot);
assert.equal(shared.walkBlend,.8);assert.equal(shared.strike,.15);assert(shared.climbing);assert(!shared.grounded);assert.equal(shared.vy,3);
// The practice bot holds back its next egg while its current summon is alive.
const decision=html.slice(html.indexOf('function botDecision('),html.indexOf('function updatePracticeBot('));
c.botItemCount=id=>id==='spawnEgg'?c.room.ai.eggs:0;c.botRemoveItem=()=>!!c.room.ai.eggs--;
c.room.ai={area:a.arena,x:300,y:0,z:20,angle:0,hp:5,maxHP:5,eggs:3,sensed:{attacking:false,bowPower:0},guardCD:1,webCD:1,attackCD:1};c.room.level='easy';c.room.seat='host';
a.resetArenaCreatures();c.worldTime=100;vm.runInContext(decision+';botDecision(room.ai,{},20);',c);assert.equal(c.room.ai.eggs,2);
c.worldTime+=13;vm.runInContext('botDecision(room.ai,{},20);',c);assert.equal(c.room.ai.eggs,2);
a.arenaCreatures.find(x=>x.owner==='guest').hp=0;vm.runInContext('botDecision(room.ai,{},20);',c);assert.equal(c.room.ai.eggs,1);
console.log('PASS: no automatic animals, replicated movement / attack / climb state and one active practice-bot summon.');

// The host accepts legitimate speed-boosted arrows against a spawned creature.
c.room.seat='host';c.room.bot=false;c.room.latestPose={x:300,y:0,z:0,epoch:42,alive:true,weapon:'bow'};
const movingArrowTarget={id:'momentum-target',kind:'monster',owner:'host',x:300,y:0,z:2,hp:10,maxHP:10};a.arenaCreatures.push(movingArrowTarget);
a.receiveArenaCreatureEvent(c.room,'arenaCreatureHit',[movingArrowTarget.id,'arrow',2.5,{x:300,y:.7,z:2,vx:0,vz:40},42,c.arenaState.round]);assert.equal(movingArrowTarget.hp,7.5);
a.receiveArenaCreatureEvent(c.room,'arenaCreatureHit',[movingArrowTarget.id,'arrow',6,{x:300,y:.7,z:2,vx:0,vz:40},42,c.arenaState.round]);assert.equal(movingArrowTarget.hp,7.5);

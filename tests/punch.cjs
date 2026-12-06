const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>{const start=html.indexOf(a),end=html.indexOf(b,start);assert(start>=0&&end>start,a+' -> '+b);return html.slice(start,end);};
let clock=10000,events=[],blocked=false,parried=false,clear=true;
const c={arena:{},Math,Map,performance:{now:()=>clock},started:true,paused:false,won:false,keys:{},webCut:{held:false},selectedSlot:0,inventory:[],player:{},room:null,peer:null,mode:'world',worldTime:100,enemies:[],boss:null,arenaCreatures:[],arenaState:{round:1},OFFHAND:40,
 ITEMS:{sword:{damage:1},meat:{}},itemKind:id=>id,arenaMode:()=>c.mode==='arena',arenaFighting:()=>true,currentRoomArea:()=>c.mode,
 combatPartner:()=>c.room?.bot?c.room.ai:c.peer,guestWorld:()=>Boolean(c.guest),enemyBase:()=>0,move:(p,x,z)=>{p.x+=x;p.z+=z},
 inPond:()=>false,huntWildlife:()=>{},attackSquad:()=>{},arenaSightClear:()=>clear,burst:()=>{},updateHUD:()=>{},recordPotatoKill:()=>{},recordPotatoHit:()=>{},
 tryParry:()=>parried,shieldBlocks:()=>blocked,armoredDamage:n=>n,roomEvent:(...args)=>events.push(args),syncPracticeBot:()=>{},grantArenaSupplies:()=>{},toast:()=>{},
 PARRY_WINDOW_MS:333,PARRY_COOLDOWN_MS:50,cobwebLoot:()=>0,rewardDefeat:()=>{},guardianKinds:{},discover:()=>{},dropArenaMeat:()=>{},
 receiveExplorationEvent:()=>false,receiveArenaMeatEvent:()=>false,SHRINE_BOSS_ID:99};
vm.createContext(c);
vm.runInContext(slice('const COMBAT=','const BOW_DRAW_TIME=')+
 slice('function useMainHand(','function useOffhand(')+slice('function sendPlayerHit(','function arrowHitsPartner(')+
 slice('function botFront(','function botHitPlayer(')+slice('function hurtArenaCreature(','function arrowHitsArenaCreature(')+
 slice('function receiveArenaCreatureEvent(','function updateArenaCreatures(')+
 slice('function receivePlayerHit(','function receiveRoomEvent(')+slice('function receiveRoomEvent(','function receiveRoomWire(')+
 ';globalThis.api={attack,useMainHand,swordReaches,applyHitKnockback,receivePlayerHit,receivePlayerParry,receiveRoomEvent,receiveArenaCreatureEvent};',c);
const a=c.api;
function reset(){clock+=3000;events=[];blocked=parried=false;clear=true;c.started=true;c.paused=c.won=c.guest=false;c.mode='world';c.room=c.peer=null;c.inventory=Array(41).fill(null);c.selectedSlot=0;c.enemies=[];c.arenaCreatures=[];c.player={x:300,y:0,z:0,angle:0,hp:10,maxHP:10,grounded:true,shield:false,pvpStun:0,attackCD:0,sweepCD:0,lastSpaceTap:0,vx:0,vy:0,vz:0,inv:0};}
function enemy(z=1.5,x=300){const e={id:1,x,y:0,z,hp:10};c.enemies.push(e);return e;}
reset();let e=enemy();assert(a.useMainHand());assert.equal(e.hp,9.5);assert.equal(c.player.attackType,'punch');assert.equal(c.player.swing,.28);assert.equal(c.player.attackCD,.35);assert(e.z>1.5&&e.z<2,'light world knockback');
assert(!a.useMainHand(),'rapid click respects cooldown');assert.equal(e.hp,9.5);c.player.attackCD=0;e.z=1.5;assert(a.useMainHand());assert.equal(c.player.attackType,'punch','double click never creates an empty-hand sweep');
for(const [x,z] of [[300,2],[300,-1],[301.5,0]]){reset();e=enemy(z,x);a.useMainHand();assert.equal(e.hp,10,'fist must be close and in front');}
for(const [key,value] of [['paused',true],['won',true],['started',false]]){reset();e=enemy();c[key]=value;assert(!a.useMainHand());assert.equal(e.hp,10);}
reset();c.player.pvpStun=.5;assert(!a.useMainHand());
reset();c.inventory[0]={id:'sword'};e=enemy(3);a.useMainHand();assert.equal(c.player.attackType,'jab');assert.equal(e.hp,9,'sword reach and damage preserved');assert(!a.attack('punch'),'armed hand cannot punch');
reset();c.inventory[0]={id:'meat'};c.eatMeat=()=> 'ate';assert.equal(a.useMainHand(),'ate','food still uses its own action');
reset();c.player.shield=true;c.beginParry=()=> 'parried';assert.equal(a.useMainHand(),'parried','raised offhand shield keeps LMB parry');
function practice(){c.mode='arena';c.room={seat:'host',epoch:1,bot:true,eventId:0,ai:{x:300,y:0,z:1.5,angle:Math.PI,hp:10,maxHP:10,epoch:2,alive:true,pvpStun:0,parryStart:-Infinity,parrySpent:true,inv:0,dash:0}};}
reset();practice();a.useMainHand();assert.equal(c.room.ai.hp,9.5);assert.equal(c.room.ai.knockZ,6,'fist knockback is lighter than a sword');
reset();practice();c.player.sprint=true;c.player.vz=9;c.keys.w=true;a.useMainHand();assert.equal(c.room.ai.hp,9.5);assert.equal(c.room.ai.knockZ,9,'sprint boosts only knockback');c.keys.w=false;
for(const defense of ['shield','wall','inv','parry']){reset();practice();if(defense==='wall')clear=false;if(defense==='inv')c.room.ai.inv=.5;if(['shield','parry'].includes(defense))c.room.ai.shield=true;if(defense==='parry'){c.room.ai.parryStart=100;c.room.ai.parrySpent=false;}a.useMainHand();assert.equal(c.room.ai.hp,10,defense+' blocks fists');}
reset();c.mode='arena';c.room={seat:'host',epoch:1};c.arenaCreatures=[{id:'mob-1',x:300,y:0,z:1.5,hp:4,kind:'monster',owner:'guest'}];a.useMainHand();assert.equal(c.arenaCreatures[0].hp,3.5);
reset();c.mode='arena';c.room={seat:'host',epoch:1};c.arenaCreatures=[{id:'mob-1',x:300,y:0,z:1.5,hp:4,kind:'monster',owner:'host'}];a.useMainHand();assert.equal(c.arenaCreatures[0].hp,4,'friendly summons remain protected');
reset();c.mode='arena';c.room={epoch:1,seat:'host',eventId:0};c.peer={x:300,y:0,z:1.5,epoch:2,alive:true};a.useMainHand();assert.equal(events[0][0],'playerHit');assert.equal(events[0][1].kind,'punch');assert.equal(events[0][1].damage,.5);
function defend(overrides={},options={}){reset();c.mode='arena';c.player.z=1.5;c.room={epoch:1,seat:'host'};c.peer={x:300,y:0,z:0,epoch:2,weapon:null,...options.peer};blocked=!!options.block;parried=!!options.parry;clear=!options.wall;const hit={id:1,kind:'punch',x:300,y:0,z:0,facing:0,damage:.5,vx:0,vy:0,vz:0,area:'arena',targetEpoch:1,epoch:2,...overrides};a.receivePlayerHit(c.room,hit);return hit;}
let hit=defend();assert.equal(c.player.hp,9.5);assert.equal(c.player.knockZ,6);c.player.inv=0;a.receivePlayerHit(c.room,hit);assert.equal(c.player.hp,9.5,'network duplicate cannot deal damage');
for(const [patch,options] of [[{damage:2},{}],[{z:-1},{}],[{facing:Math.PI},{}],[{epoch:3},{}],[{damage:NaN},{}],[{}, {peer:{weapon:'sword'}}],[{},{block:true}],[{},{parry:true}],[{},{wall:true}]]){defend(patch,options);assert.equal(c.player.hp,10,'invalid or defended online punch rejected');}
// The actual host accepts bounded empty-hand enemy hits and rejects armed / distant / rapid punches.
function worldHit(patch={},weapon=null){reset();e=enemy();c.room={seat:'host',epoch:1,latestPose:{x:300,y:0,z:0,alive:true,area:'world',epoch:2,weapon}};const args=[1,.5,'punch',300,0,0,0,false,null];for(const [key,v] of Object.entries(patch))args[key]=v;a.receiveRoomEvent(c.room,'hit',args);return args;}
let args=worldHit();assert.equal(e.hp,9.5);a.receiveRoomEvent(c.room,'hit',args);assert.equal(e.hp,9.5,'host bounds world punch rate');
for(const patch of [{1:2},{5:-1},{6:Math.PI}]){worldHit(patch);assert.equal(e.hp,10);}
worldHit({},'sword');assert.equal(e.hp,10);
function summonHit(damage=.5,weapon=null){reset();c.mode='arena';c.room={seat:'host',epoch:1,latestPose:{x:300,y:0,z:0,alive:true,weapon,epoch:2}};c.arenaCreatures=[{id:'mob-1',x:300,y:0,z:1.5,hp:4,kind:'monster',owner:'host'}];const args=['mob-1','punch',damage,{x:300,y:0,z:0,angle:0},2,1];a.receiveArenaCreatureEvent(c.room,'arenaCreatureHit',args);return args;}
args=summonHit();assert.equal(c.arenaCreatures[0].hp,3.5);a.receiveArenaCreatureEvent(c.room,'arenaCreatureHit',args);assert.equal(c.arenaCreatures[0].hp,3.5,'duplicate summon hit rejected');
summonHit(2);assert.equal(c.arenaCreatures[0].hp,4);summonHit(.5,'sword');assert.equal(c.arenaCreatures[0].hp,4);
// Replay recording does not turn the new empty-hand attack back into a sword.
vm.runInContext(slice('function sampleArenaReplay(','function startPotatoReplay(')+slice('function replayActors(','function replayCamera(')+';globalThis.sample=sampleArenaReplay;globalThis.replay=replayActors;',c);
reset();c.room={bot:true,ai:{x:300,y:0,z:1.5,hp:10,maxHP:10,weapon:'sword'}};c.arenaExpansion={actors:[{x:301,y:0,z:1,hp:10,maxHP:10,kit:[{id:'sword'}]}]};c.arenaRecording={clock:0,next:0,frames:[]};c.player.swing=.14;c.player.attackType='punch';c.sample(.2);c.replayPlayer={time:0,record:c.arenaRecording};c.arena={};const actors=c.replay();assert.equal(actors[0].weapon,null);assert.equal(actors[0].attackType,'punch');assert.equal(actors[1].weapon,'sword');assert.equal(actors[2].weapon,'sword','squad fighters retain their kit');
// Relay keeps the animation while representing the empty main hand as null.
const server=fs.readFileSync(path.join(__dirname,'../server/rooms.mjs'),'utf8'),relay={};vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);
const pose=relay.clean({x:300,y:0,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:.28,vx:0,vy:0,vz:0,weapon:null,attackType:'punch'});assert(pose);assert.equal(pose.weapon,null);assert.equal(pose.attackType,'punch');
console.log('PASS: actual empty-hand input, punch cooldown/reach/damage/knockback, armed actions, bots, shields/parries/walls, friendly summons, PvP packets, host enemy validation and relay animation.');

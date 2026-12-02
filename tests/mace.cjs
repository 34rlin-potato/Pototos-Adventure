const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const between=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const items=between('const ITEMS={','const HOTBAR_SIZE=');
const combat=between('const COMBAT=','const BOW_DRAW_TIME=');
const send=between('function sendPlayerHit(','function arrowHitsPartner(');
const bot=between('function botFront(','function botHitPlayer(');
const creature=between('function hurtArenaCreature(','function arrowHitsArenaCreature(');
const receive=between('function receivePlayerHit(','function receivePlayerParry(');
const kit=between('function arenaKit(','function grantArenaSupplies(');
let clock=10000,events=[],shield=false,parry=false,clear=true;
const c={applyCustomArenaKit:k=>k,attackSquad:()=>{},recordPotatoHit:()=>{},recordPotatoKill:()=>{},Math,performance:{now:()=>clock},Map,player:{},inventory:[],selectedSlot:6,keys:{},boss:null,enemies:[],arenaCreatures:[],room:null,mode:'world',started:true,paused:false,won:false,worldTime:100,ARENA_ACTOR_HEIGHT:1.55,OFFHAND:40,
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),arenaMode:()=>c.mode==='arena',arenaFighting:()=>c.mode==='arena',currentRoomArea:()=>c.mode,
 combatPartner:()=>c.room?.bot?c.room.ai:c.peer,arenaSightClear:()=>clear,guestWorld:()=>Boolean(c.guest),enemyBase:()=>0,rockHeight:()=>0,
 move:(p,dx,dz)=>{p.x+=dx;p.z+=dz},burst:()=>{},toast:()=>{},syncPracticeBot:()=>{},grantArenaSupplies:()=>{},updateHUD:()=>{},endArena:()=>{},tryParry:()=>parry,shieldBlocks:()=>shield,armoredDamage:n=>n,
 roomEvent:(...args)=>events.push(args),stack:(id,count=1)=>({id,count}),dropArenaMeat:()=>{},PARRY_WINDOW_MS:333,PARRY_COOLDOWN_MS:50,
 damageSelf:n=>{c.player.hp=Math.max(0,c.player.hp-n)},guardianKinds:{},discover:()=>{},rewardDefeat:()=>{},cobwebLoot:()=>0};
vm.createContext(c);vm.runInContext(items+combat+send+bot+creature+receive+kit+`;globalThis.api={ITEMS,MACE,pendingMaceStrikes,maceBursts,attackMace,maceDamage,validMaceStrike,confirmMaceStrike,rejectMaceStrike,deferMaceFallDamage,updateMaceBursts,receivePlayerHit,arenaKit,deferred:()=>deferredMaceFall};`,c);const a=c.api;
function reset(extra={}){clock+=3000;events=[];shield=parry=false;clear=true;c.room=null;c.peer=null;c.guest=false;c.mode='world';c.won=false;c.paused=false;c.started=true;c.enemies=[];c.arenaCreatures=[];a.pendingMaceStrikes.clear();a.maceBursts.length=0;c.inventory=Array(41).fill(null);c.inventory[6]={id:'mace',count:1};c.selectedSlot=6;c.player={x:300,y:1,z:0,angle:0,fallPeak:9,vy:-10,vx:0,vz:0,grounded:false,swimming:false,shield:false,pvpStun:0,attackCD:0,hp:20,maxHP:20,inv:0,dash:0,...extra};}
function practice(extra={}){c.mode='arena';c.room={seat:'host',epoch:1,bot:true,eventId:0,pvpPending:new Map(),ai:{x:300,y:0,z:2,angle:Math.PI,epoch:2,hp:20,maxHP:20,alive:true,inv:0,dash:0,shield:false,pvpStun:0,parryStart:-Infinity,parrySpent:true,...extra}};}
function remote(){c.mode='arena';c.room={seat:'host',epoch:1,bot:false,eventId:0,pvpPending:new Map()};c.peer={x:300,y:0,z:2,epoch:2,weapon:'sword',alive:true};}
assert.equal(a.ITEMS.mace.windBurst,2);assert(a.ITEMS.mace.name.includes('Wind Burst II'));
const loadout=a.arenaKit();assert.equal(loadout[6].id,'mace');assert.equal(loadout[7].id,'spawnEgg');assert.equal(loadout[7].count,3);assert(html.includes("if(k==='r')selectSlot(6)"));assert(html.includes("if(k==='c')selectSlot(7)"));
for(const fall of [0,1,2,5,10,64])assert(a.maceDamage(fall)>=2&&a.maceDamage(fall)<=8);assert(a.maceDamage(5)>a.maceDamage(2));
assert(!a.validMaceStrike({id:'x',fall:NaN},2));assert(!a.validMaceStrike({id:'x',fall:1000},8));assert(!a.validMaceStrike({id:'x',fall:4},99));
// Real practice-bot combat, including its shield and parry paths.
reset();practice();assert(a.attackMace());assert.equal(c.room.ai.hp,15.5);assert(c.player.vy>29&&c.player.vy<30);assert.equal(c.player.fallPeak,c.player.y);assert(!c.player.grounded);assert(!a.attackMace(),'heavy cooldown applies');
const strike=c.player.maceSwing;c.player.vy=2;assert(!a.confirmMaceStrike(strike.id,1),'duplicate confirmation cannot bounce again');assert.equal(c.player.vy,2);
reset({grounded:true,vy:0,fallPeak:1});practice();a.attackMace();assert.equal(c.room.ai.hp,18);assert.equal(c.player.vy,0,'ordinary hit does not trigger wind burst');
for(const defense of [{shield:true},{inv:.5},{shield:true,parryStart:100,parrySpent:false}]){reset();practice(defense);a.attackMace();assert.equal(c.room.ai.hp,20);assert(c.player.vy<=0,'blocked / invulnerable / parried strikes do not launch');}
reset();a.attackMace();assert.equal(c.player.vy,-10,'miss does not launch');assert(!a.deferMaceFallDamage(20),'a miss never defers fall damage');
// Actual world enemy and arena summon handlers both confirm only successful hits.
reset();c.enemies=[{id:1,x:300,y:0,z:2,hp:20}];a.attackMace();assert.equal(c.enemies[0].hp,15.5);assert(c.player.vy>29);
reset();c.enemies=[{id:1,x:300,y:0,z:2,hp:20,guardian:'shield',angle:Math.PI}];a.attackMace();assert.equal(c.enemies[0].hp,20);assert.equal(c.player.vy,-10);
reset();remote();c.peer=null;c.arenaCreatures=[{id:'mob-1-1',kind:'monster',owner:'guest',x:300,y:0,z:2,hp:20}];a.attackMace();assert.equal(c.arenaCreatures[0].hp,15.5);assert(c.player.vy>29);
reset();remote();c.peer=null;c.arenaCreatures=[{id:'mob-1-1',kind:'monster',owner:'host',x:300,y:0,z:2,hp:20}];a.attackMace();assert.equal(c.arenaCreatures[0].hp,20);assert.equal(c.player.vy,-10,'friendly summons are not bounce targets');
// Real outgoing PvP message captures fall height; confirmation waits for the defender.
reset();remote();a.attackMace();let packet=events.find(e=>e[0]==='playerHit')[1];assert.equal(packet.kind,'mace');assert(a.validMaceStrike(packet.mace,packet.damage));assert.equal(c.player.vy,-10);assert(c.player.maceSwing.awaiting);
assert(a.deferMaceFallDamage(20));assert(!a.confirmMaceStrike(packet.mace.id,99));assert(a.confirmMaceStrike(packet.mace.id,1));assert.equal(a.deferred(),null);assert(c.player.vy>29);
// Network delay cannot kill a valid smash before its acknowledgement, or grant permanent immunity.
reset();remote();a.attackMace();packet=events.find(e=>e[0]==='playerHit')[1];assert(a.deferMaceFallDamage(20));a.rejectMaceStrike(packet.mace.id,1);a.updateMaceBursts(.02);assert.equal(c.player.hp,0,'rejected smash restores deferred fall damage');
reset();remote();a.attackMace();assert(a.deferMaceFallDamage(20));clock+=1501;a.updateMaceBursts(.02);assert.equal(c.player.hp,0,'unanswered smash expires safely');
// The defender's real receive path validates weapon / damage and acknowledges only unblocked damage.
function defend(opts={}){
 reset({x:300,y:0,z:2,vy:0,grounded:true});remote();c.peer={x:300,y:1,z:0,epoch:2,weapon:opts.weapon||'mace',alive:true};shield=Boolean(opts.shield);parry=Boolean(opts.parry);clear=!opts.wall;
 const hit={id:1,kind:'mace',x:300,y:1,z:0,facing:0,damage:opts.damage||4.5,mace:{id:'2-1',fall:5},vx:0,vy:0,vz:0,area:'arena',epoch:2,targetEpoch:1};
 a.receivePlayerHit(c.room,hit);return c.player.hp;
}
assert.equal(defend(),15.5);assert(events.some(e=>e[0]==='maceConfirm'));
for(const opts of [{shield:true},{parry:true},{wall:true},{weapon:'sword'},{damage:99}]){assert.equal(defend(opts),20);assert(!events.some(e=>e[0]==='maceConfirm'));}
// The server preserves held mace and its distinct swing animation for the other player.
const server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8');const relay={};vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);
const pose=relay.clean({x:300,y:26,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:.38,vx:0,vy:29.46,vz:0,weapon:'mace',attackType:'mace'});assert(pose);assert.equal(pose.weapon,'mace');assert.equal(pose.attackType,'mace');
console.log('PASS: mace in slot 7 / R and eggs in slot 8 / C, bounded falling damage, real bot/enemy/summon/PvP hits, Wind Burst II launch, misses/shields/parries, single-use acknowledgements, deferred fall resolution and synchronized mace visuals.');

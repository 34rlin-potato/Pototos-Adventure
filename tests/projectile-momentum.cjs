const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const helpers=slice('function projectileMomentum(','function holdingCobweb('),combat=slice('const COMBAT=','function confirmMaceStrike(');
let hits=[],landed=false;
const c={recordPotatoShot:()=>{},recordPotatoHit:()=>{},attackSquad:()=>{},adaptiveBotConfig:()=>c.BOT_LEVELS.easy,receiveExplorationEvent:()=>false,Math,Map,performance,player:{},inventory:[],selectedSlot:0,OFFHAND:40,itemKind:id=>id,started:true,paused:false,won:false,room:null,arena:{cx:300},arenaState:{round:1},yaw:0,ARROW_GRAVITY:8,arrows:[],pearls:[],windCharges:[],windBursts:[],nextProjectileId:0,nextPearlId:0,nextWindChargeId:0,
 ITEMS:{bow:{speed:41,damage:1},longbow:{speed:49,damage:2}},norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},
 bowPower:()=>c.power,aimTarget:()=>[0,10,-25],itemCount:()=>10,removeItem:(id,slot)=>{c.used++;c.consumedSlot=slot;return true},refreshInventory:()=>{},arenaMode:()=>c.player.area===c.arena,arenaFighting:()=>true,
 cameraPose:()=>({eye:[c.player.x,c.player.y+1.65,c.player.z],target:[c.player.x,c.player.y-5,c.player.z]}),collides:()=>false,cobwebSpeed:()=>1,webArea:()=> 'world',pearlSurface:()=>0,pearlLanding:()=>{landed=true},
 currentRoomArea:()=>c.player.area===c.arena?'arena':'world',combatPartner:()=>({x:0,y:0,z:0,epoch:2,weapon:'bow',alive:true,area:c.currentRoomArea()}),
 tryParry:()=>false,shieldBlocks:()=>false,armoredDamage:n=>n,applyHitKnockback:()=>{},burst:()=>{},updateHUD:()=>{},roomEvent:()=>{},arenaSightClear:()=>true,syncPracticeBot:()=>{},
 receiveArenaMeatEvent:()=>false,receiveArenaCreatureEvent:()=>false,enemyBase:()=>0,SHRINE_BOSS_ID:999,enemies:[],boss:null,
 hitEnemy:(enemy,dx,dz,kb,damage)=>{enemy.hp-=damage;hits.push(damage);},BOT_LEVELS:{easy:{lead:0,aimError:0}}};
vm.createContext(c);vm.runInContext(helpers+combat+slice('function swordReaches(','function isSprintStrike(')+slice('function releaseBow(','const stuckArrows=[];')+slice('function throwPearl(','function botThrowPearl(')+slice('const WIND_CHARGE=','function windTargets(')+slice('function returnPlayerArrow(','function receivePlayerHit(')+slice('function receivePlayerHit(','function receivePlayerParry(')+slice('function receiveRoomEvent(','function receiveRoomWire(')+slice('function fireBotArrow(','function stepBotArrows(')+slice('function useOffhand(','function armoredDamage(')+`;globalThis.api={projectileMomentum,arrowLaunchDamage,validArrowDamage,releaseBow,throwPearl,updatePearls,throwWindCharge,returnPlayerArrow,receivePlayerHit,receiveRoomEvent,fireBotArrow,swordReaches,useOffhand};`,c);
const a=c.api;
function reset(velocity=[0,0,0],id='bow'){
 c.started=true;c.paused=c.won=false;c.power=1;c.used=0;c.selectedSlot=0;c.room=null;c.arrows.length=c.pearls.length=c.windCharges.length=0;landed=false;hits=[];
 c.inventory=[{id}];c.player={x:0,y:10,z:0,vx:velocity[0],vy:velocity[1],vz:velocity[2],hp:20,maxHP:20,shield:false,pvpStun:0,attackCD:0,inv:0,dash:0,area:null,angle:0,bowDraw:{slot:0,id,button:0}};
}
function arrow(velocity,id='bow',power=1){reset(velocity,id);c.power=power;assert(a.releaseBow(0));assert.equal(c.used,1);return {...c.arrows[0]};}
const still=arrow([0,0,0]),moving=arrow([15,-30,7]);
for(const [key,amount] of [['vx',15],['vy',-30],['vz',7]])assert(Math.abs(moving[key]-still[key]-amount)<1e-9,'arrow inherits '+key);
assert(moving.damage>still.damage);assert.equal(moving.damage,3);c.player.vy=0;assert.equal(moving.damage,3,'damage remains captured at firing');
assert.equal(arrow([0,0,0],'longbow').damage,2);assert.equal(arrow([0,-120,0],'longbow').damage,5);assert.equal(arrow([0,0,0],'longbow',.2).damage,1);
reset([4,-5,6]);c.player.knockTime=.2;c.player.knockX=7;c.player.knockZ=-2;assert.deepEqual(Array.from(a.projectileMomentum()),[11,-5,4]);
for(const damage of [1,1.5,2,2.5,3,3.5,4,4.5,5])assert(a.validArrowDamage(damage));for(const damage of [0,2.25,5.5,Infinity,NaN])assert(!a.validArrowDamage(damage));
// The falling pearl reaches the floor while the player is still above the ground.
reset([0,-30,0],'enderPearl');assert(a.throwPearl());assert(c.pearls[0].vy<-47);
for(let i=0;i<100&&!landed;i++){a.updatePearls(.005);c.player.y+=c.player.vy*.005-10*.005**2;c.player.vy-=20*.005;}
assert(landed);assert(c.player.y>0,'downward pearl lands before the falling player');
reset([11,-20,3],'windCharge');assert(a.throwWindCharge());assert.equal(c.windCharges[0].vx,11);assert.equal(c.windCharges[0].vz,3);assert(c.windCharges[0].vy<-45);
// Receiver accepts legitimate boosted arrows and rejects forged damage or boosted melee.
function receive(damage,kind='arrow'){
 reset();c.player.y=0;c.player.area=c.arena;
 a.receivePlayerHit({epoch:1},{id:1,kind,x:0,y:1,z:0,facing:0,damage,vx:0,vy:0,vz:30,area:'arena',epoch:2,targetEpoch:1});
 return c.player.hp;
}
assert.equal(receive(2.5),17.5);assert.equal(receive(5),15);assert.equal(receive(100),20);assert.equal(receive(2.25),20);assert.equal(receive(2.5,'jab'),20);
// Reflected arrows retain damage and inherit the returner's momentum without re-buffing.
reset([10,-20,0]);a.returnPlayerArrow({id:7,damage:3});assert.equal(c.arrows[0].damage,3);assert.equal(c.arrows[0].pvpReturnId,7);
// Host world handler accepts the same arrow damage and applies the smaller sweep radius.
reset();c.player.y=0;c.room={seat:'host',epoch:1,latestPose:{x:0,y:0,z:0,alive:true,area:'world'}};c.enemies=[{id:1,x:0,y:0,z:3,hp:10}];
a.receiveRoomEvent(c.room,'hit',[1,2.5,'arrow',0,.8,3,0]);assert.equal(c.enemies[0].hp,7.5);
a.receiveRoomEvent(c.room,'hit',[1,1,'sweep',0,0,0,0]);assert.equal(c.enemies[0].hp,7.5,'remote sweep misses beyond 2.2 units');
c.enemies[0].z=2;a.receiveRoomEvent(c.room,'hit',[1,1,'sweep',0,0,0,0]);assert.equal(c.enemies[0].hp,7.5,'remote spin attacks are rejected at any radius');
for(const facing of [0,1,3]){assert(!a.swordReaches('sweep',facing,2.1,0),'spin attacks are disabled');assert(!a.swordReaches('sweep',facing,2.3,0));}
assert(html.includes("function spaceAttack(){return attack('jab');}"),'double clicks remain slashes');
// Bot arrows use the same velocity and damage; a parry keeps the incoming damage.
reset();c.room={level:'easy',remoteArrows:[],ai:{x:0,y:0,z:0,angle:0,vx:15,vy:-10,vz:0,sensed:{x:0,y:0,z:20,vx:0,vz:0}}};
a.fireBotArrow(1);const shot=c.room.remoteArrows.at(-1);assert.equal(shot.vx,15);assert.equal(shot.damage,2);
a.fireBotArrow(1,8,3.5);assert.equal(c.room.remoteArrows.at(-1).damage,3.5);
// F-swapped throwable stacks can be used from the offhand without selecting them.
for(const id of ['windCharge','enderPearl']){
 reset([0,0,0],'sword');c.inventory[40]={id,count:3};a.useOffhand();assert.equal(c.consumedSlot,40);assert.equal(c.inventory[0].id,'sword');assert.equal(c.selectedSlot,0);
 assert.equal(id==='windCharge'?c.windCharges.length:c.pearls.length,1);
}
console.log('PASS: three-axis projectile inheritance, falling pearl arrives before player, speed-based arrow damage captured at firing, capped PvP/world damage and reflection, bot parity, and rejection of removed spin attacks.');

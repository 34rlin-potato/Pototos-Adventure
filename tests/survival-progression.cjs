const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j);};
let clock=1000,events=[],damage=[];
const c={SHRINE_BOSS_ID:99,Math,Map,Set,biomeAt:()=>({leaf:[.28,.43,.21],ground:[.39,.43,.24]}),performance:{now:()=>clock},worldTime:0,time:0,arena:{},room:null,arenaMode:()=>c.player.area===c.arena,guestWorld:()=>c.room?.seat==='guest',
 player:{x:0,y:0,z:3,angle:Math.PI,area:null,grounded:true,hp:5,maxHP:5},yaw:0,STORAGE_SIZE:36,HOTBAR_SIZE:9,OFFHAND:40,inventory:Array(41).fill(null),inventoryHistory:[],inventoryOpen:true,carried:null,selectedSlot:0,
 ITEMS:{stick:{max:64,name:'Stick'},sword:{damage:1,name:'Wooden Sword'},steelSword:{damage:2,name:'Iron Sword'},stoneSword:{damage:1.5,maxDurability:180},goldSword:{damage:2.5,maxDurability:340},refinedSword:{damage:3,maxDurability:420}},stack:(id,count=1)=>({id,count}),maxStack:id=>c.ITEMS[id].max||1,
 refreshInventory:()=>{},inventoryTransaction:fn=>fn(),toast:()=>{},burst:()=>{},roomEvent:(...a)=>events.push(a),surfaceHeight:()=>0,enemyBase:()=>0,
 WORLD_EDGE:1600,inOcean:()=>false,frontierRandom:seed=>{let n=seed>>>0;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)},villageBuildings:[],FRIEND_HOMES:[],expeditionGroundSite:()=>null,
 itemCount:id=>c.inventory.reduce((n,i)=>n+(i?.id===id?i.count:0),0),supportHeight:()=>0,particles:[],keys:{},started:true,paused:false,won:false,
 inPond:()=>false,huntWildlife:()=>{},attackPartner:()=>{},attackArenaCreatures:()=>{},enemies:[],boss:null,arenaFighting:()=>true,
 hitEnemy:(e,dx,dz,kb,n,remote,arrow,crit)=>{e.hp-=n;damage.push({n,crit});},};
vm.createContext(c);vm.runInContext(slice('function enemyDifficulty(','function updateVariant('),c);vm.runInContext(slice('// Survival resources share authoritative state','// Persistent, cosmetic-only progression.')+
 slice('function removeItem(','function transferSlot(')+slice('const COMBAT=','const MACE=')+slice('function spaceAttack(','function applyHitKnockback(')+
 ';globalThis.state={bushes:survivalBushStates,loot:survivalLoot,drops:survivalDrops};',c);
// A real empty start reaches a usable wooden sword using two bushes, with no free resources.
assert(c.inventory.every(i=>i===null));const bushes=c.survivalBushes(0,3,8),starter=bushes.find(b=>b.id==='starter:0');assert(starter);assert.equal(c.nearbySurvivalBush().id,starter.id);
for(let i=0;i<3;i++){clock+=400;assert(c.punchSurvivalBush());c.player.attackCD=0;}assert.equal(c.itemCount('stick'),2);assert.equal(c.bushState(starter).hp,0);assert(!c.harvestSurvivalBush(starter,c.player));assert.equal(c.itemCount('stick'),2);
const second=bushes.find(b=>b.id==='starter:2');for(let i=0;i<3;i++)c.harvestSurvivalBush(second,c.player);assert.equal(c.itemCount('stick'),4);
assert(c.craftWoodenSword());assert.equal(c.itemCount('stick'),0);assert.equal(c.itemCount('sword'),1);assert(!c.craftWoodenSword());
c.worldTime=181;assert.equal(c.bushState(starter).hp,3,'bush regrows after three minutes');
// Full inventories neither consume craft ingredients nor lose dropped swords.
c.inventory=Array.from({length:41},()=>({id:'sword',count:1}));c.inventory[0]={id:'stick',count:8};assert(!c.craftWoodenSword());assert.equal(c.itemCount('stick'),8);
const enemy={id:71,x:0,z:3,hp:0};c.dropEnemySword(enemy);c.dropEnemySword(enemy);assert.equal(c.state.loot.size,1);assert(c.claimSurvivalLoot());assert.equal(c.state.loot.get('sword:71').claimed,false);
c.inventory[1]=null;assert(c.claimSurvivalLoot());assert(c.state.loot.get('sword:71').claimed);const total=c.itemCount('sword');assert(!c.claimSurvivalLoot());assert.equal(c.itemCount('sword'),total);
c.dropEnemySword({id:72,x:0,z:3,guardian:'shield'});assert.equal(c.state.loot.get('sword:72').item,'goldSword');
// Host validates area, epoch, weapon, proximity and punch cadence. Guests receive a reward once.
c.resetSurvival();c.worldTime=0;c.player.area=null;const peer={x:0,y:0,z:3,angle:Math.PI,area:'world',alive:true,epoch:7,weapon:null};const host={seat:'host',latestPose:peer};
for(const patch of [{epoch:8},{area:'arena'},{alive:false},{weapon:'sword'},{x:100}]){c.receiveSurvivalEvent({...host,latestPose:{...peer,...patch}},'survivalBush',[starter.id,7]);assert.equal(c.bushState(starter).hp,3);}
for(let i=0;i<3;i++){clock+=400;c.receiveSurvivalEvent(host,'survivalBush',[starter.id,7]);}assert.equal(c.bushState(starter).hp,0);assert.equal(events.at(-1)[0],'survivalGrant');
c.inventory=Array(41).fill(null);const guest={seat:'guest',epoch:7},grant=events.at(-1).slice(1);c.receiveSurvivalEvent(guest,'survivalGrant',grant);c.receiveSurvivalEvent(guest,'survivalGrant',grant);assert.equal(c.itemCount('stick'),2);
// Critical damage works while rising and falling, but not on the ground, in water or while climbing.
c.player={x:0,y:.5,z:0,grounded:false,area:null};for(const vy of [-5,5]){c.player.vy=vy;assert(c.airborneCritical());assert.equal(c.meleeDamage('jab',c.player,'sword'),1.5);assert.equal(c.meleeDamage('jab',c.player,'steelSword'),3);assert.equal(c.meleeDamage('punch'),.75);}
for(const patch of [{grounded:true},{swimming:true},{climbing:true},{gliding:true},{y:.01}])assert(!c.airborneCritical({...c.player,...patch}));
assert(c.validMeleeDamage('jab',1.5,true,c.player));assert(!c.validMeleeDamage('jab',1.5,true,{...c.player,grounded:true}));assert(!c.validMeleeDamage('jab',50,true,c.player));
// Double-clicks stay forward slashes; explicit spin requests and behind-the-player hits fail.
c.inventory=[{id:'sword',count:1}];c.player={...c.player,attackCD:0,sweepCD:0,pvpStun:0,angle:0};c.enemies=[{x:0,z:1.5,hp:10},{x:0,z:-1.5,hp:10}];
assert(c.spaceAttack(1));assert.equal(c.player.attackType,'jab');assert.equal(damage.at(-1).n,1.5);assert.equal(c.enemies[1].hp,10);assert(!c.attack('sweep'));assert(!c.swordReaches('sweep',0,0,1));
c.player.attackCD=0;c.spaceAttack(1.1);assert.equal(c.player.attackType,'jab');assert.equal(c.enemies[0].hp,7);
c.criticalBurst(c.enemies[0],0);assert.equal(c.particles.length,12);assert(c.particles.every(p=>p.life>0&&p.c.length===3));
// Real host damage path accepts airborne criticals and rejects grounded forged criticals.
Object.assign(c,{receiveExplorationEvent:()=>false,receiveArenaMeatEvent:()=>false,receiveArenaCreatureEvent:()=>false,
 move:()=>{},recordPotatoKill:()=>{},recordPotatoHit:()=>{},cobwebLoot:()=>0,rewardDefeat:()=>{},guardianKinds:{},discover:()=>{}});
vm.runInContext(slice('function hitEnemy(','const BOW_DRAW_TIME=')+slice('function receiveRoomEvent(','function receiveRoomWire('),c);
c.player={x:0,y:0,z:0,area:null};c.room={seat:'host',latestPose:{x:0,y:.5,z:0,angle:0,area:'world',alive:true,grounded:false,weapon:'sword',weaponId:'sword',epoch:8}};
c.enemies=[{id:77,x:0,y:0,z:1,hp:10}];clock+=1000;c.receiveRoomEvent(c.room,'hit',[77,1.5,'jab',0,.5,0,0,false,null,true]);assert.equal(c.enemies[0].hp,8.5);
c.room.latestPose.grounded=true;clock+=1000;c.receiveRoomEvent(c.room,'hit',[77,1.5,'jab',0,.5,0,0,false,null,true]);assert.equal(c.enemies[0].hp,8.5);
c.room.latestPose.weapon='bow';clock+=1000;c.receiveRoomEvent(c.room,'hit',[77,1,'jab',0,.5,0,0,false,null,false]);assert.equal(c.enemies[0].hp,8.5);
// The real segment-vs-box query prevents slashing through a wall or closed door.
vm.runInContext(slice('function rayBounds(','function arenaLadderRay('),c);c.explorationBoxes=()=>[{x:0,z:.5,w:1,d:.1,bottom:0,top:2}];
assert(!c.meleeSightClear({x:0,y:0,z:0,area:null},{x:0,y:0,z:1}));c.explorationBoxes=()=>[];assert(c.meleeSightClear({x:0,y:0,z:0,area:null},{x:0,y:0,z:1}));
console.log('PASS: empty survival start → bush harvest → four-stick crafting; regrowth, full-inventory safety, once-only sword drops, host resource validation, duplicate grants, rising/falling criticals, particles and spin-free directional slashes.');

module.exports={context:c,html};

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
let boxes=[],peer=null,events=[],slow=1;
const c={applyCustomArenaKit:k=>k,Math,Set,Map,performance,started:true,paused:false,won:false,player:{},room:null,arena:{cx:300},arenaState:{round:1},arenaCreatures:[],enemies:[],boss:null,windCharges:[],windBursts:[],nextWindChargeId:0,inventory:[],selectedSlot:5,OFFHAND:40,STORAGE_SIZE:36,armorNames:[],arrows:[],pendingMaceStrikes:new Map(),maceBursts:[],inventoryDialog:{classList:{add:()=>{}}},
 resetInventoryInteraction:()=>{},itemKind:id=>id,stack:(id,count=1)=>({id,count}),refreshInventory:()=>{},refreshWallet:()=>{},arenaMode:()=>c.player.area===c.arena,arenaFighting:()=>c.fighting!==false,guestWorld:()=>c.room?.seat==='guest',currentRoomArea:()=>c.player.area===c.arena?'arena':'world',
 norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},cameraCollisionBoxes:()=>boxes,cameraTerrainHeight:()=>0,enemyBase:()=>0,combatPartner:()=>peer,burst:()=>{},syncPracticeBot:()=>{},roomEvent:(...args)=>events.push(args),cobwebSpeed:()=>slow,move:(p,dx,dz)=>{p.x+=dx;p.z+=dz;}};
c.removeItem=(id,slot)=>{const it=c.inventory[slot];if(it?.id!==id)return false;if(!--it.count)c.inventory[slot]=null;return true;};
c.cameraPose=()=>({eye:[c.player.x,c.player.y+1.65,c.player.z],target:[c.player.x,c.player.y-5,c.player.z]});
vm.createContext(c);vm.runInContext(slice('function projectileMomentum(','function holdingCobweb(')+slice('function rayBounds(','function arenaLadderRay(')+slice('const WIND_CHARGE=','function updateVerticalPhysics(')+slice('function arenaKit(','function grantArenaSupplies(')+slice('function resetInventory(','function itemCount(')+slice('function useMainHand(','function useOffhand(')+`;globalThis.api={throwWindCharge,windTrace,windVisible,windPush,burstWind,receiveWindBurst,updateWindCharges,arenaKit,resetInventory,useMainHand};`,c);const a=c.api;
function reset(extra={}){boxes=[];peer=null;events=[];slow=1;c.selectedSlot=5;c.started=true;c.paused=c.won=false;c.fighting=true;c.room=null;c.arenaCreatures=[];c.enemies=[];c.windCharges.length=c.windBursts.length=0;c.inventory=[];c.inventory[5]={id:'windCharge',count:8};c.player={x:300,y:0,z:0,area:c.arena,hp:5,vy:0,vx:0,vz:0,grounded:true,shield:false,pvpStun:0,attackCD:0,...extra};}
reset();const kit=a.arenaKit();assert.equal(kit[3].id,'potion');assert.equal(kit[4].id,'meat');assert.equal(kit[5].id,'windCharge');assert.equal(kit[5].count,8);assert.equal(kit[6].id,'mace');assert.equal(kit[7].id,'spawnEgg');
a.resetInventory();assert(c.inventory.every(item=>item===null),'new survival inventory starts empty');assert.equal(c.windCharges.length,0);
reset();assert(a.useMainHand(),'real left-click dispatch');assert.equal(c.inventory[5].count,7);assert.equal(c.windCharges.length,1);assert(!a.throwWindCharge(),'shared cooldown');assert.equal(c.inventory[5].count,7);
a.updateWindCharges(.1);assert.equal(c.windCharges.length,0);assert.equal(c.windBursts.length,1);assert(c.player.vy>14,'downward shot launches the player');assert(!c.player.grounded);assert.equal(c.player.hp,5,'burst deals no damage');
for(const extra of [{shield:true},{pvpStun:.4},{attackCD:.1}]){reset(extra);assert(!a.throwWindCharge());assert.equal(c.inventory[5].count,8);}
reset();c.paused=true;assert(!a.throwWindCharge());c.paused=false;c.fighting=false;assert(!a.throwWindCharge());
reset();c.inventory[5]=null;assert(!a.throwWindCharge());
// Swept collision catches thin walls, platform undersides and other actors.
const wall={x:300,y:1,z:2,w:1,d:.05,bottom:0,top:3};
let hit=a.windTrace([300,1,0],[300,1,10],[wall]);assert(hit&&hit[2]<2);
hit=a.windTrace([300,.5,2],[300,5,2],[{...wall,bottom:2,top:2.2}]);assert(hit&&hit[1]<2);
hit=a.windTrace([300,1,0],[300,1,10],[],[{x:300,y:0,z:3,hp:5}]);assert(hit&&hit[2]<3);
assert.equal(a.windTrace([300,4,0],[300,4,1],[]),null);
// Burst pushes enemies away; cover and distance prevent a shove through walls.
reset();let actor={x:301,y:0,z:0,hp:5,vy:0};assert(a.windPush(actor,{x:300,y:.2,z:0},[]));assert(actor.knockX>0&&actor.vy>0);
assert(!a.windPush({x:310,y:0,z:0,hp:5},{x:300,y:.2,z:0},[]));
assert(!a.windPush({x:302,y:0,z:0,hp:5},{x:300,y:.2,z:0},[{x:301,z:0,w:.1,d:1,bottom:0,top:3}]));
// Real multiplayer burst delivery: one impulse, valid area/epoch/round, removed projectile.
reset();c.room={seat:'host',epoch:1,remoteWindCharges:[]};peer={x:300,y:0,z:1,epoch:2,alive:true};
const packet={id:4,x:300,y:.2,z:0,area:'arena',epoch:2,round:1};c.room.remoteWindCharges=[{id:4}];
assert(a.receiveWindBurst(c.room,packet));const impulse=c.player.vy;assert(!a.receiveWindBurst(c.room,packet));assert.equal(c.player.vy,impulse);assert.equal(c.room.remoteWindCharges.length,0);
for(const bad of [{epoch:9},{round:2},{area:'world'},{x:Infinity},{y:361},{id:NaN}])assert(!a.receiveWindBurst(c.room,{...packet,id:5,...bad}));
// Local impact sends its effect, with the current round and epoch.
reset();c.room={seat:'host',epoch:1};a.throwWindCharge();a.updateWindCharges(.1);assert.equal(events[0][0],'windBurst');assert.equal(events[0][1].epoch,1);
reset();a.throwWindCharge();c.player.area=null;a.updateWindCharges(.02);assert.equal(c.windCharges.length,0,'discard when changing areas');
reset();a.throwWindCharge();c.cameraPose=()=>({eye:[300,5,0],target:[300,5,-5]});c.player.attackCD=0;c.windCharges.length=0;a.throwWindCharge();slow=.25;a.updateWindCharges(.1);assert(Math.abs(c.windCharges[0].z+.65)<1e-8,'web slows projectile');a.updateWindCharges(4);assert.equal(c.windCharges.length,0,'expiry uses real elapsed time');
// Room relay accepts the new held item after switching to the mace.
const server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8'),relay={};vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);
assert.equal(relay.clean({x:300,y:0,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:0,weapon:'windCharge'}).weapon,'windCharge');
console.log('PASS: empty survival start and preserved arena meat / wind-charge slots; real item use, cooldown/ammo, downward self-launch, swept impacts, cover-aware push, multiplayer event validation and duplicate rejection, web slowing and lifetime.');

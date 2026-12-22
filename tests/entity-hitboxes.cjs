const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
let peer=null,boxes=[],hits=0,stuck=0,ends=0;
const c={Math,Set,Map,performance,player:{},room:null,arena:{cx:300},arenaState:{round:1},started:true,paused:false,won:false,arenaCreatures:[],enemies:[],boss:null,wildlife:[],FRIEND_HOMES:[],sideQuests:[],villageFolk:{x:500,z:500},survivalLoot:new Map(),playerItemDrops:new Map(),meatDrops:[],arenaMeatDrops:[],enemyShots:[],arrows:[],pearls:[],windCharges:[],windBursts:[],trees:[],arenaExpansion:null,
 webArea:e=>e.area===c.arena?'arena':typeof e.area==='string'?e.area:'world',currentRoomArea:()=>c.webArea(c.player),combatPartner:()=>peer,enemyBase:e=>e.y||0,wildlifeHeight:e=>e.y||0,fieldBossVisible:()=>true,terrainHeight:()=>0,surfaceHeight:()=>0,rockHeight:()=>0,
 expeditionNearby:()=>[],expeditionHostile:()=>false,expeditionSafe:()=>false,civilizationOf:()=>null,dropZone:e=>e.area==='__arena'?'arena':e.area||'world',cameraCollisionBoxes:()=>boxes,supportHeight:()=>0,cobwebSpeed:()=>1,burst:()=>{},syncPracticeBot:()=>{},toast:()=>{},damageSelf:n=>c.player.hp-=n,endArena:()=>ends++,guestWorld:()=>false,arenaMode:()=>c.player.area===c.arena,
 hitEnemy:(e,dx,dz,kb,damage)=>{e.hp-=damage;hits++;},recordPotatoHit:()=>{},sendPlayerHit:()=>hits++,hurtArenaCreature:()=>hits++,hurtSquadActor:()=>hits++,dropWildlifeMeat:()=>hits++,roomEvent:()=>{},cameraTerrainHeight:()=>0,
 collides:(x,z,a)=>boxes.some(b=>Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&a.y<b.top&&a.y+1.55>b.bottom),norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)}};
vm.createContext(c);vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/entity-hitboxes.js'),'utf8')+slice('function pearlActor(','function botThrowPearl(')+slice('function rayBounds(','function arenaLadderRay(')+slice('const WIND_CHARGE=','function updateVerticalPhysics('),c);c.stickArrow=()=>stuck++;
function reset(){c.player={x:0,y:0,z:-3,hp:20,maxHP:20,area:null,grounded:true,vy:0};peer=null;boxes=[];hits=0;stuck=0;c.room=null;c.enemies=[];c.arenaCreatures=[];c.wildlife=[];c.survivalLoot.clear();c.playerItemDrops.clear();c.arrows=[];c.pearls=[];c.windCharges=[];}
function pearl(extra={}){const p={x:0,y:1,z:0,vx:0,vy:0,vz:100,life:5,area:null,epoch:0,...extra};c.pearls.push(p);return p;}
reset();let b=c.entityBox({x:0,y:0,z:0});assert.equal(b.min[0],-.35);assert.equal(b.max[1],1.55);assert(c.boxOverlap(b,c.entityBox({x:.69,y:0,z:.69})),'corner contact uses rectangles, not circles');
assert(Math.abs(c.sweepEntityBox([0,1,-10],[0,1,10],[.1,.1,.1],b)-.4775)<1e-9);assert(Math.abs(c.sweepEntityBox([3,1,0],[-3,1,0],[.1,.1,.1],b)-.425)<1e-9);assert.equal(c.sweepEntityBox([0,4,-10],[0,4,10],[.1,.1,.1],b),null);
assert(c.sweepEntityBox([0,1,0],[0,1,0],[.1,.1,.1],c.entityBox({x:2,y:0,z:0}),[-4,0,0])!==null,'moving target relative sweep');
for(const [kind,target] of [['enemy',{x:0,y:0,z:3,hp:5,variant:{width:.6,height:1.8}}],['actor',{x:0,y:0,z:3,hp:5,alive:true,area:'world'}],['item',{id:'drop',x:0,y:1,z:3,age:2,area:null}],['wind',{id:4,x:0,y:1,z:3,life:3,area:null}],['arrow',{id:4,x:0,y:1,z:3,life:3,area:null}]]){
 for(const fps of [30,60,120,144]){reset();if(kind==='enemy')c.enemies.push({...target});if(kind==='actor'){peer={...target};c.room={seat:'host',epoch:0};}if(kind==='item')c.playerItemDrops.set('drop',{...target});if(kind==='wind')c.windCharges.push({...target});if(kind==='arrow')c.arrows.push({...target});pearl();for(let i=0;i<60&&c.pearls.length;i++)c.updatePearls(1/fps);assert.equal(c.pearls.length,0,kind+' swept impact');assert(c.player.z>1&&c.player.z<4,'teleported near '+kind);assert.equal(c.player.hp,19.5,'one pearl cost');assert(!c.collides(c.player.x,c.player.z,c.player));}
}
// Solid surfaces win over an entity behind them, including paper-thin walls.
reset();c.enemies=[{x:0,y:0,z:5,hp:5}];boxes=[{x:0,z:2,w:3,d:.01,bottom:0,top:4}];pearl({vz:300});c.updatePearls(.1);assert(c.player.z<2,'no teleport through a wall to target behind it');
// A pearl hitting a flying actor stays at that height rather than snapping to the ground.
reset();c.enemies=[{x:0,y:12,z:3,hp:5}];pearl({y:13});c.updatePearls(.05);assert.equal(c.player.y,12);assert.equal(c.player.grounded,false);assert.equal(c.player.vy,0);
// Another area and the shooter are excluded; dead entities do not catch the pearl.
reset();peer={x:0,y:0,z:2,area:'arena',alive:true};c.room={};c.enemies=[{x:0,y:0,z:2,hp:0}];const p=pearl();c.updatePearls(.025);assert.equal(c.pearls.length,1);assert.equal(c.player.hp,20);
// Actual arrow entity dispatch uses the closest hit and scene occlusion.
reset();c.enemies=[{x:0,y:0,z:5,hp:5},{x:0,y:0,z:3,hp:5}];let arrow={x:0,y:1,z:10,previous:[0,1,0],vx:0,vy:0,vz:300,damage:2,area:null};assert(c.arrowEntityCollision(arrow));assert.equal(c.enemies[1].hp,3);assert.equal(c.enemies[0].hp,5);assert.equal(hits,1);
reset();c.enemies=[{x:0,y:0,z:5,hp:5}];boxes=[{x:0,z:2,w:3,d:.01,bottom:0,top:4}];arrow={x:0,y:1,z:10,previous:[0,1,0],vx:0,vy:0,vz:300,damage:2,area:null};assert(c.arrowEntityCollision(arrow));assert.equal(hits,0);assert.equal(stuck,1);
// Wind charges also hit the box of a small airborne item rather than passing through.
reset();c.player.x=0;c.player.z=0;c.player.y=0;c.playerItemDrops.set('drop',{id:'drop',x:0,y:2,z:3,area:null});c.windCharges.push({id:3,x:0,y:2,z:0,vx:0,vy:0,vz:200,life:3,area:null,epoch:0});c.updateWindCharges(.04);assert.equal(c.windCharges.length,0);assert.equal(c.windBursts.length,1);
// Walking boxes block entry while allowing recovery out of an existing overlap.
reset();c.player.z=0;c.enemies=[{x:0,y:0,z:1,hp:5}];assert(c.entityMovementBlocked(c.player,0,.5));assert(!c.entityMovementBlocked(c.player,0,-.1));c.player.z=.7;assert(!c.entityMovementBlocked(c.player,0,.6));
assert(!html.includes('drawEntityHitbox('),'no hitbox rendering in player builds');
console.log('PASS: scaled invisible AABBs, box corners, swept / relative motion, pearl collisions with enemies / players / items / arrows / wind charges at four frame rates, wall occlusion, airborne safe placement, area and owner isolation, nearest arrow impact, wind-item contact and separating movement.');

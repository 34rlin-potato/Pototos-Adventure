const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
const logic=slice('// Optional exploration content','function drawVillageFriend('),render=slice('function drawVillageFriend(','// Purposeful ground and sky expeditions,');
const buildings=[{x:100,z:-92,w:3.3,d:2.5,h:2.5},{x:119,z:-89,w:3.9,d:2.8,h:2.9},{x:100,z:-103,w:3.9,d:2.7,h:2.5},{x:120,z:-103,w:4.1,d:2.8,h:3.2},{x:108,z:-119,w:2.2,d:2.1,h:5.2}];
for(const b of buildings)b.merchant={color:[.4,.6,.4],trade:'Guide'};
let clock=0,messages=[],draws=[],guest=false,events=[],offerPanel={append(...nodes){this.nodes=nodes;}},shop=null;
const c={software:false,vastInteraction:()=>false,vastPrompt:()=>'',stepSkyFlight:()=>false,inLauncherInterior:()=>false,frontierSolid:()=>false,frontierSkyNear:()=>[],skyRockSolid:()=>false,skyTopHeight:p=>p.y,skyContains:()=>true,expeditionBoxes:()=>[],expeditionAt:()=>null,expeditionInteraction:()=>false,expeditionPrompt:()=>'',mountainBoxes:()=>[],potatoMantleStep:()=>false,recordPotatoJump:()=>{},Math,performance:{now:()=>clock},console,player:{x:0,z:0,y:0,hp:5,maxHP:5,coins:5},won:false,room:null,worldTime:100,daylightOffset:0,time:1,yaw:0,SEA_LEVEL:.12,villageBuildings:buildings,well:{},trees:[],WORLD_EDGE:160,
 surfaceHeight:(x,z)=>z>80?-8:2.1,terrainHeight:(x,z)=>z>80?-8:2.1,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),dayPhase:t=>t%480,guestWorld:()=>guest,
 discover:()=>{},toast:s=>messages.push(s),burst:()=>{},refreshWallet:()=>{},updateHUD:()=>{},supportHeight:()=>2.1,roomEvent:(...args)=>events.push(args),showShop:h=>{shop=h;return true;},renderShop:()=>{},
 document:{createElement:tag=>({tag}),querySelector:()=>offerPanel},sceneryModels:{stone:'cube'},sphere:'sphere',cube:'cube',gable:'gable',drawVillager:()=>{},draw:(...d)=>draws.push(d),drawChest:()=>{}};
c.mesh=(v,n,i,colors)=>({v,n,i,colors});vm.createContext(c);vm.runInContext(slice('// Original procedural scenery meshes:','function mul(')+logic+render+slice('// Shared architectural parts','function expeditionGeometry(')+`;globalThis.api={SKY_ISLANDS,SKY_STONES,SKY_CRYSTALS,SKY_TUNES,TIDE_TUNES,FRIEND_HOMES,resetExploration,explorationBoxes,explorationSolid,explorationFloor,explorationVerticalContact,nearExplore,skyCrystalCount,residentPose,explorationPrompt,activateExplorationControl,useExplorationControl,receiveExplorationEvent,receiveExplorationSnapshot,openExploreChest,explorationInteraction,renderExplorationQuest,explorationQuestStatus,updateExploration,drawWorldExpansion,get state(){return exploration;}};`,c);const a=c.api;c.skyTopHeight=p=>p.y;c.skyContains=()=>true;c.drawNaturalIsland=()=>{};c.drawSkySilhouette=()=>{};a.resetExploration();
function at(p){Object.assign(c.player,{x:p.x,y:p.y,z:p.z,area:null,caveLayer:null,swimming:false,vy:0,grounded:true});}
// The island floor never replaces the terrain far below it; stepping stones and ceilings are solid.
assert.equal(a.explorationFloor(-100,24,2.1),-Infinity);assert.equal(a.explorationFloor(-100,24,638.1),638);assert(!a.explorationSolid(-100,638,24));assert(a.explorationSolid(-100,637.7,24));
at({x:-100,y:637,z:24});c.player.vy=8;a.explorationVerticalContact(635.5);assert(c.player.y+1.55<=637.16+.001);assert.equal(c.player.vy,0);
for(const route of [[a.SKY_ISLANDS[0],...a.SKY_STONES.slice(0,5),a.SKY_ISLANDS[1]],[a.SKY_ISLANDS[1],...a.SKY_STONES.slice(5,10),a.SKY_ISLANDS[2]],[a.SKY_ISLANDS[2],...a.SKY_STONES.slice(10),a.SKY_ISLANDS[3]]])for(let i=1;i<route.length;i++){
 const p=route[i-1],q=route[i];assert(q.y-p.y<=1.01,'normal jump can climb each step');assert(Math.hypot(Math.max(0,Math.abs(p.x-q.x)-p.w-q.w),Math.max(0,Math.abs(p.z-q.z)-p.d-q.d))<2.3,'jump gap');
}
at({x:-100,y:2.1,z:24});assert(a.explorationInteraction());assert.equal(c.player.y,638.05);assert(a.state.local.skyActive);
at(a.SKY_ISLANDS[1]);a.updateExploration(.02);assert.equal(a.state.local.checkpoint,1);c.player.y=11;a.updateExploration(.02);assert.equal(c.player.y,644.04);assert.equal(c.player.fallPeak,644);
for(const p of a.SKY_CRYSTALS.slice(0,2)){at(p);a.updateExploration(.02);a.updateExploration(.02);}assert.equal(a.skyCrystalCount(),2);at(a.SKY_CRYSTALS[2]);a.updateExploration(.02);assert.equal(a.skyCrystalCount(),2,'vault crystal locked until puzzle');
// Both three-note puzzles reject wrong order, open once, and remain open.
for(const kind of ['sky','tide']){a.activateExplorationControl(kind,1);assert.equal(a.state.shared[kind+'Progress'],0);for(const i of [0,2,1])a.activateExplorationControl(kind,i);assert(a.state.shared[kind+'Open']);a.activateExplorationControl(kind,2);assert(a.state.shared[kind+'Open']);}
a.updateExploration(.02);assert.equal(a.skyCrystalCount(),3);
a.resetExploration();assert(a.explorationSolid(58,-7.35,106),'tide gate blocks at swimming floor');for(const i of [0,2,1])a.activateExplorationControl('tide',i);assert(!a.explorationSolid(58,-7.35,106));assert(a.explorationSolid(69,-7.35,112));a.activateExplorationControl('secret',0);assert(!a.explorationSolid(69,-7.35,112),'passage actually opens through eastern wall');assert(Math.abs(a.explorationFloor(73,113,-7.35)+7.35)<1e-8);
for(let x=47.6;x<68.5;x+=.2){a.state.shared.tideOpen=false;assert(a.explorationSolid(x,-7.35,106),'closed crosswall has no side gap at '+x);}
a.state.shared.tideOpen=true;
// Swim floor and head contact constrain actual new geometry.
at({x:73,y:-7.5,z:113});c.player.swimming=true;a.explorationVerticalContact(-7.6);assert(Math.abs(c.player.y+7.35)<1e-8);
// Optional treasure and friend rewards cannot be duplicated.
const coins=c.player.coins,hearts=c.player.maxHP;a.openExploreChest('tide');a.openExploreChest('tide');assert.equal(c.player.coins,coins+18);assert.equal(c.player.maxHP,hearts+1);assert(a.state.local.relic);
for(const h of a.FRIEND_HOMES){a.renderExplorationQuest(h);let button=offerPanel.nodes[1];button.onclick();assert(a.state.local.accepted[h.id]);if(h.id==='egg')a.state.local.skyBits=7;a.renderExplorationQuest(h);button=offerPanel.nodes[1];const before=c.player.coins;button.onclick();button.onclick();assert.equal(c.player.coins,before+24);assert(a.state.local.claimed[h.id]);a.renderExplorationQuest(h);assert(offerPanel.nodes[1].disabled);}
// Villagers follow smooth routes and are home at night, with every route avoiding walls / counters.
vm.runInContext(slice('function villageSolid(','function villagePathDistance('),c);
for(const h of [...buildings,...a.FRIEND_HOMES]){
 c.worldTime=100;const work=a.residentPose(h);c.worldTime=270;const plaza=a.residentPose(h);assert(Math.hypot(work.x-plaza.x,work.z-plaza.z)>5);c.worldTime=400;assert(a.residentPose(h).sleeping);
 let previous=null;for(let phase=0;phase<480;phase+=.25){c.worldTime=phase;const p=a.residentPose(h);assert(!c.villageSolid(p.x,p.z,.25),'resident blocked at '+h.x+','+h.z+' phase '+phase);assert(!a.explorationSolid(p.x,p.y,p.z,1.55,.25),'friend route blocked at '+h.x+','+h.z+' phase '+phase);if(previous)assert(Math.hypot(p.x-previous.x,p.z-previous.z)<1.3,'no schedule teleport');previous=p;}
}
// Host validates distance, world area, epoch, alive state and message rate. Guests request shared changes.
a.resetExploration();const p=a.SKY_TUNES[0],session={seat:'host',latestPose:{...p,alive:true,area:'world',epoch:4}};clock=1000;
for(const request of [{kind:'sky',index:0,epoch:3},{kind:'sky',index:5,epoch:4},{kind:'sky',index:'0',epoch:4}])a.receiveExplorationEvent(session,'exploreUse',[request]);assert.equal(a.state.shared.skyProgress,0);
a.receiveExplorationEvent(session,'exploreUse',[{kind:'sky',index:0,epoch:4}]);assert.equal(a.state.shared.skyProgress,1);a.receiveExplorationEvent(session,'exploreUse',[{kind:'sky',index:0,epoch:4}]);assert.equal(a.state.shared.skyProgress,1);
clock+=250;session.latestPose={...a.SKY_TUNES[2],alive:true,area:'arena',epoch:4};a.receiveExplorationEvent(session,'exploreUse',[{kind:'sky',index:2,epoch:4}]);assert.equal(a.state.shared.skyProgress,1);
const before=a.state.shared.version;a.receiveExplorationSnapshot({version:before-1,skyProgress:3,skyOpen:true,tideProgress:0,tideOpen:false,secretOpen:false});assert.equal(a.state.shared.version,before);
a.receiveExplorationSnapshot({version:before+1,skyProgress:3,skyOpen:true,tideProgress:3,tideOpen:true,secretOpen:true});assert(a.state.shared.skyOpen);assert(a.state.shared.secretOpen);
guest=true;c.room={epoch:7,sky:100,skyReceived:clock,worldReceived:true};a.useExplorationControl('tide',2);assert.equal(events.at(-1)[0],'exploreUse');assert.equal(events.at(-1)[1].epoch,7);guest=false;c.room=null;
// All nearby rendering paths use finite connected geometry at day/night and in both expedition areas.
for(const phase of [20,100,240,400])for(const p of [{x:-76,y:644,z:24},{x:58,y:-7.35,z:106},{x:109,y:2.1,z:-99},{x:92,y:2.36,z:-108},{x:126,y:2.36,z:-110}]){
 c.worldTime=phase;at(p);draws=[];a.drawWorldExpansion();assert(draws.length>20);for(const d of draws)for(const n of d.slice(1,7))assert(Number.isFinite(n),'finite expansion draw');
}
assert(html.includes('exploration:{...exploration.shared}'));assert(html.includes('receiveExplorationSnapshot(world.exploration)'));
// Exercise the production movement / support / fall / swim path against the new boxes.
Object.assign(c,{keys:{},FLOAT_DEPTH:.61,COBWEB_RADIUS:1.05,cobwebs:[],arenaCreatures:[],arenaMeatDrops:[],arenaState:{},platformSurface:()=>-Infinity,rockHeight:c.terrainHeight,wellDistance:()=>Infinity,walkCaveAt:()=>null,houseAt:()=>null,inOcean:(x,z)=>z>80,inPond:()=>false,arenaMode:()=>false,currentRoomArea:()=> 'world',webArea:()=> 'world',wouldOverlapEnemy:()=>false,jumpDust:()=>{},deferMaceFallDamage:()=>false,finish:()=>assert.fail('unexpected fatal fall'),norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n);}});
vm.runInContext(slice('const arena={',"const canvas=document.querySelector('#game')")+slice('function cobwebSpeed(','function giveCobweb(')+slice('function collides(','function wouldOverlapEnemy(')+slice('function move(','const COMBAT=')+slice('function supportHeight(','function swimSpeed(')+slice('function fallDamageForDrop(','function pearlActor(')+slice('function updateVerticalPhysics(','function inPond('),c);
a.resetExploration();at({x:-100,y:2.1,z:24});a.explorationInteraction();Object.assign(c.player,{landing:0,jumpBuffer:0});
for(let n=0;n<50;n++)c.updateVertical(.02);assert(Math.abs(c.player.y-638)<.01,'lift lands on real island floor');
// A run-and-jump between two actual raised stones lands without sideways embedding.
const one=a.SKY_STONES[0],two=a.SKY_STONES[1];at(one);Object.assign(c.player,{jumpBuffer:.1,landing:0,fallPeak:one.y,cameraLift:one.y});
let landed=false;for(let n=0;n<70;n++){const dx=two.x-c.player.x,dz=two.z-c.player.z,d=Math.hypot(dx,dz);if(d>.08)c.move(c.player,dx/d*Math.min(d,5.8*.02),dz/d*Math.min(d,5.8*.02));c.updateVertical(.02);if(n>8&&c.player.grounded){landed=true;break;}}
assert(landed);assert(Math.abs(c.player.y-two.y)<.02);assert(!c.collides(c.player.x,c.player.z));
at({x:-100,y:656,z:24});Object.assign(c.player,{grounded:false,vy:0,fallPeak:656,jumpBuffer:0,landing:0});const hp=c.player.hp;for(let n=0;n<120&&!c.player.grounded;n++)c.updateVertical(.02);assert.equal(c.player.y,638);assert.equal(c.player.hp,hp,'cloud cushioning also protects a lower-island landing');
at({x:58,y:-7.35,z:104});c.player.swimming=true;c.move(c.player,0,4);assert(c.player.z<106,'actual swim movement stops at closed tide gate');for(const note of [0,2,1])a.activateExplorationControl('tide',note);c.move(c.player,0,4);assert(c.player.z>106,'actual swim movement passes opened gate');c.keys.arrowdown=true;for(let n=0;n<50;n++)c.updateVertical(.02);assert(Math.abs(c.player.y+7.35)<.01,'ocean diving respects ruin floor');
// The original village entrance remains usable with shared detailed walls and roof geometry.
const home=buildings[0];at({x:home.x,y:2.1,z:home.z+home.d+2});Object.assign(c,{started:true,paused:false,won:false,yaw:0});assert(c.interactHouseDoor(),'open the new physical cottage door');Object.assign(c.player,{landing:0,jumpBuffer:0});for(let i=0;i<60;i++){c.move(c.player,0,-.08);c.updateVertical(.02);}assert(c.player.z<home.z+home.d-.3,'walk through the rebuilt original cottage door');
console.log('PASS: sky lift / checkpoints / optional crystals, climbable jump gaps, solid floors / ceilings, tide and secret gates, unique treasure and quest rewards, seven continuous daily routes clear of walls, validated shared puzzles, and finite day/night geometry.');

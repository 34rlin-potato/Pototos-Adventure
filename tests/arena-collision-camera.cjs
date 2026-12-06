const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const core=html.slice(html.indexOf('const arena={'),html.indexOf("const canvas=document.querySelector('#game')"));
const movement=html.slice(html.indexOf('function move('),html.indexOf('const COMBAT='));
const camera=html.slice(html.indexOf('function cameraCollisionBoxes('),html.indexOf('function bowPower('));
let calls=[],prevented=0;const button={textContent:''};
const c={atlasOpen:false,frontierSkyNear:()=>[],inLauncherInterior:()=>false,replayPlayer:null,potatoProfileOpen:false,Math,performance,console,keys:{},player:{},room:null,arenaState:{stage:'fight',motionTime:0},arenaCreatures:[],arenaMeatDrops:[],cobwebs:[],stuckArrows:[],won:false,started:true,
 arenaGateLift:5,cameraMode:'third',cameraNearHero:false,yaw:0,pitch:.13,cameraDistance:4.5,SEA_LEVEL:.12,well:{floor:-6.5},trees:[],villageBuildings:[],
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},guestWorld:()=>false,cobwebSpeed:()=>1,burst:()=>{},jumpDust:()=>{},wouldOverlapEnemy:()=>false,webArea:()=> 'arena',
 holdingAimTool:()=>false,houseAt:()=>null,usingWellCamera:()=>false,visibleCave:()=>null,rockHeight:()=>0,pocketFloor:()=>0,
 document:{querySelector:()=>button},toast:s=>calls.push(s),window:{addEventListener:(type,fn)=>{if(type==='keydown')c.keydown=fn;}}};
vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const ITEMS={'),html.indexOf('const armorNames=')),c);vm.runInContext(core+movement+camera+';globalThis.api={arena,arenaObstacles,ARENA_ACTOR_HEIGHT,ARENA_ACTOR_RADIUS,arenaTerrainHeight,arenaSolidAt,arenaFloorHeight,arenaResolveOverlap,arenaVertical,updateArenaMotion,move,cameraPose,clipCameraSegment,toggleCameraPerspective,cameraCollisionBoxes,recoverCameraDistance};',c);const a=c.api,H=a.ARENA_ACTOR_HEIGHT,R=a.ARENA_ACTOR_RADIUS;
c.collides=(x,z,p)=>a.arenaSolidAt(x,p.y,z);
function actor(x,y,z){return {area:a.arena,x,y,z,vy:0,vx:0,vz:0,grounded:false,jumpBuffer:0,cameraLift:y,walkBlend:0,walkPhase:0,shieldPose:0};}
assert.equal(a.arenaObstacles.length,51,'40 percent fewer blocks');
for(const b of a.arenaObstacles){
 const p=actor(b.x,b.bottom+.01,b.z);assert(a.arenaResolveOverlap(p),'escape overlap in box '+b.id);assert(!a.arenaSolidAt(p.x,p.y,p.z),'not embedded after escape');
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const p=actor(b.x-dx*(b.w+R+.03),b.bottom+.05,b.z-dz*(b.d+R+.03));
  a.move(p,dx*.3,dz*.3);assert(!a.arenaSolidAt(p.x,p.y,p.z),'side approach '+b.id);
 }
}
const platform=a.arenaObstacles.find(b=>b.kind==='platform'&&!b.motion&&b.bottom>2);
// Body-width edge landing used to fall into a block because support used a narrower pad.
let p=actor(platform.x+platform.w+.25,platform.top+.12,platform.z);p.vy=-5;a.arenaVertical(p,.05);
assert(p.grounded);assert.equal(p.y,platform.top);assert(!a.arenaSolidAt(p.x,p.y,p.z));
p=actor(platform.x,platform.bottom-H-.08,platform.z);p.vy=7.5;a.arenaVertical(p,.05);
assert(p.y+H<=platform.bottom+.001,'head stops at the underside');assert(!a.arenaSolidAt(p.x,p.y,p.z));
// A fast shove cannot tunnel through thin cover.
const wall=a.arenaObstacles.find(b=>b.kind==='wall');p=actor(wall.x,0,wall.z-wall.d-R-.1);a.move(p,0,6);assert(p.z<wall.z-wall.d-R+.001);
// A moving platform pushes an overlapped body clear, with no pearl or inventory action.
const moving=a.arenaObstacles.find(b=>b.motion?.axis==='x'),m=moving.motion,t=.02;
const nextX=m.baseX+Math.sin(t*.65+m.phase)*m.span;
c.player=actor(nextX+moving.w+R-.015,moving.bottom+.03,moving.z);a.updateArenaMotion(t);assert(!a.arenaSolidAt(c.player.x,c.player.y,c.player.z));
// Sphere-sized camera sweep, including the near plane, stops at all six box faces.
const box={x:0,z:0,w:1,d:1,bottom:2,top:4};
for(const [from,to,axis,sign,face] of [
 [[-3,3,0],[3,3,0],0,-1,-1],[[3,3,0],[-3,3,0],0,1,1],
 [[0,3,-3],[0,3,3],2,-1,-1],[[0,3,3],[0,3,-3],2,1,1],
 [[0,1,0],[0,5,0],1,-1,2],[[0,5,0],[0,1,0],1,1,4]]){
 c.player={area:null};const eye=a.clipCameraSegment(from,to,[box]);assert((eye[axis]-face)*sign>=.24,'camera stays outside padded face');
}
// Actual orbit beside real cover stays on the player's side of the obstacle.
c.player=actor(wall.x,0,wall.z-wall.d-R-.03);c.player.cameraLift=0;c.yaw=0;c.pitch=.13;
let pose=a.cameraPose();assert(pose.eye[2]<wall.z-wall.d-.23);assert(c.cameraNearHero);
// A shoulder aim offset also cannot put the orbit pivot through a side wall.
c.holdingAimTool=()=>true;c.player=actor(wall.x-wall.w-R-.04,0,wall.z);c.yaw=0;
pose=a.cameraPose();assert(pose.target[0]<wall.x-wall.w-.23);c.holdingAimTool=()=>false;
// First person uses the real player eye position and looks along the same mouse yaw/pitch.
c.cameraMode='first';c.player=actor(300,2,-30);c.yaw=.7;c.pitch=-.4;pose=a.cameraPose();
assert.deepEqual(Array.from(pose.eye),[300,3.65,-30]);assert(pose.target[1]>pose.eye[1]);
// The raised eye retreats below low platforms instead of entering their underside.
c.player=actor(platform.x,platform.bottom-H-.02,platform.z);pose=a.cameraPose();
assert(pose.eye[1]<=platform.bottom-.24,'raised first-person eye stays below ceiling');
c.player=actor(300,2,-30);c.player.swimming=true;pose=a.cameraPose();
assert(Math.abs(pose.eye[1]-2.98)<1e-9,'swimming eye sits above the waterline');
const keycode=html.slice(html.indexOf("window.addEventListener('keydown',e=>{"),html.indexOf("canvas.addEventListener('wheel'"));vm.runInContext(keycode,c);
for(const repeat of [false,true,false])c.keydown({key:'F5',repeat,preventDefault:()=>prevented++});
assert.equal(prevented,3,'F5 always cancels browser refresh');assert.equal(c.cameraMode,'first','repeat does not switch twice');assert(calls.some(x=>x.includes('Third-person')));assert(calls.some(x=>x.includes('First-person')));
// R only selects slot 7; it must never move either camera or the character's facing.
let chosenSlot=-1;
Object.assign(c,{paused:false,sleep:null,activeShop:null,inventoryOpen:false,journalOpen:false,conversationLook:true,canvas:{},selectSlot:index=>{chosenSlot=index;}});
for(const view of ['first','third']){
 c.cameraMode=view;c.yaw=.83;c.pitch=.34;c.player.angle=1.27;
 c.keydown({key:'r',code:'KeyR',repeat:false,preventDefault:()=>{}});
 assert.equal(chosenSlot,6);assert.equal(c.yaw,.83);assert.equal(c.pitch,.34);assert.equal(c.player.angle,1.27);
 c.keydown({key:'v',code:'KeyV',repeat:false,preventDefault:()=>{}});assert.equal(chosenSlot,5);
 c.keydown({key:'Z',code:'KeyZ',repeat:false,preventDefault:()=>{}});assert.equal(chosenSlot,4);
 c.keydown({key:'C',code:'KeyC',repeat:false,preventDefault:()=>{}});assert.equal(chosenSlot,7);
 c.keydown({key:'7',code:'Digit7',repeat:false,preventDefault:()=>{}});assert.equal(chosenSlot,6);
 c.keydown({key:'8',code:'Digit8',repeat:false,preventDefault:()=>{}});assert.equal(chosenSlot,7);
}
// Real mouse input reaches nearly straight down in either camera view.
c.document.pointerLockElement=c.canvas;c.document.addEventListener=(type,fn)=>{if(type==='mousemove')c.mousemove=fn;};
vm.runInContext(html.slice(html.indexOf("document.addEventListener('mousemove'"),html.indexOf("canvas.addEventListener('mousedown'")),c);
for(const mode of ['first','third']){
 c.cameraMode=mode;c.pitch=0;c.mousemove({movementX:0,movementY:2000});assert.equal(c.pitch,1.52);
 const down=a.cameraPose();assert(down.target[1]<down.eye[1],'camera aims down in '+mode);
}
c.cameraMode='first';
// Every held item renders finite geometry in first person; the full head/body stays absent.
const hands=html.slice(html.indexOf('function drawFirstPersonHands('),html.indexOf('function hero('));
Object.assign(c,{sphere:'sphere',cube:'cube',cobwebMesh:'web',HERO_SURFACE:16,OFFHAND:40,itemKind:id=>id,inventory:[],selectedSlot:0,draw:(...args)=>calls.push(args)});vm.runInContext(hands+';globalThis.drawHands=drawFirstPersonHands;',c);
for(const id of ['sword','mace','bow','spawnEgg','cobweb','enderPearl','windCharge','meat','potion']){
 const equipment=[];equipment[0]={id};equipment[40]={id:'shield'};calls=[];c.drawHands(equipment,0);assert(calls.length>=3);
 for(const d of calls)for(const v of d.slice(1,7))assert(Number.isFinite(v),'first-person item geometry');
 assert(!calls.some(d=>d[4]===.55&&d[5]===.73),'body does not obstruct eye');
}
console.log('PASS: all 51 blocks release embedded actors; side/edge/ceiling/fast-shove and moving-platform collisions; six-face camera clearance, shoulder aim, F5 refresh prevention and first-person items.');

// Retraction is immediate; release from a wall eases outward without passing the desired eye.
a.cameraPose.recovery=null;let eye=a.recoverCameraDistance([300,2,0],[300,2,5],[]);assert.equal(eye[2],5);eye=a.recoverCameraDistance([300,2,0],[300,2,1],[]);assert.equal(eye[2],1);eye=a.recoverCameraDistance([300,2,0],[300,2,5],[]);assert(eye[2]>1&&eye[2]<5);for(let i=0;i<80;i++)eye=a.recoverCameraDistance([300,2,0],[300,2,5],[]);assert(eye[2]>4.9&&eye[2]<=5);

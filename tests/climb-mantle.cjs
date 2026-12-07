const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {context:c,html}=require('./natural-climbing.cjs');require('./rock-walking-hills.cjs');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
Object.assign(c,{ARENA_ACTOR_HEIGHT:1.55,exploration:{local:{}},explorationVerticalContact:()=>{},deferMaceFallDamage:()=>false,landingDust:()=>{},damageSelf:()=>{throw Error('unexpected fall damage after climbing')}});
vm.runInContext(slice('function fallDamageForDrop(','function damageSelf('),c);
vm.runInContext(slice('function updateVertical(dt)','function pearlActor('),c);
let boxes=[];
c.explorationSolid=(x,y,z)=>boxes.some(b=>Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&y<b.top-.045&&y+1.55>b.bottom+.035);
c.explorationFloor=(x,z,feet)=>Math.max(-Infinity,...boxes.filter(b=>Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&b.top<=feet+.08).map(b=>b.top));
function reset(extra={}){c.player={x:0,y:0,z:1.2,area:null,caveLayer:null,swimming:false,climbing:null,mantle:null,grounded:true,jumpBuffer:0,landing:0,vy:0,vx:0,vz:0,pvpStun:0,cameraLift:0,fallPeak:0,...extra};c.keys={w:true,' ':true};c.yaw=0;c.trees=[];c.rocks=[];c.weather='Clear';c.terrainHeight=()=>0;c.surfaceHeight=(x,z)=>c.terrainHeight(x,z);boxes=[];}
function frame(fps){c.move(c.player,0,-4.8/fps);c.updatePotatoTraversal(1/fps);c.updateVertical(1/fps);}
for(const kind of ['wall','tree','rock'])for(const fps of [30,60,144]){
 reset(kind==='rock'?{z:6.4}:{});if(kind==='wall')boxes=[{x:0,z:0,w:4,d:.2,bottom:0,top:5}];if(kind==='tree')c.trees=[{x:0,z:0,s:1,c:0}];if(kind==='rock')c.rocks=[{x:0,z:0,s:7}];assert(c.startNaturalClimb());let ticks=0,mantleFrames=0;
 while((c.player.climbing||c.player.mantle)&&ticks++<fps*16){const before={...c.player};frame(fps);if(c.player.mantle)mantleFrames++;assert(!c.collides(c.player.x,c.player.z,c.player));assert(Math.abs(c.player.y-before.y)<.15,'no vertical teleport');assert(Math.hypot(c.player.x-before.x,c.player.z-before.z)<.14,'no horizontal ejection');}
 assert(ticks<fps*16,kind+' reaches the top');assert(mantleFrames>fps*.5,'a real climb-over animation runs');assert(c.player.grounded);assert(c.player.mantleLanding);const landed={x:c.player.x,y:c.player.y,z:c.player.z};
 for(let i=0;i<fps*2;i++){frame(fps);assert(c.player.grounded,kind+' stays grounded after top');assert(!c.collides(c.player.x,c.player.z,c.player));assert(Math.hypot(c.player.x-landed.x,c.player.z-landed.z)<1e-8,'holding W does not walk off the top');assert(Math.abs(c.player.y-landed.y)<.06);}
 c.keys={};c.updatePotatoTraversal(1/fps);assert(!c.player.mantleLanding);const z=c.player.z;c.keys={s:true};c.move(c.player,0,.04);assert(c.player.z>z,'released control resumes normal movement');
}
// Face angle comes from a vertical pair of contacts. Flat walls are 90°, slopes retain their angle.
const saved=c.collides;for(const degrees of [60,70,90]){reset({z:.8});const slope=degrees===90?Infinity:Math.tan(degrees*Math.PI/180);c.collides=(x,z,p)=>z<0&&(slope===Infinity||p.y<-z*slope);const face=c.climbSurfaceContact(c.player,0,1.7,true);assert(face);assert(Math.abs(face.incline-degrees*Math.PI/180)<.035);assert(Math.abs(Math.hypot(...face.normal)-1)<1e-9);}
c.collides=saved;
// Terrain walking follows path length on both uphill and downhill 45° inclines.
for(const sign of [-1,1])for(const fps of [30,60,144]){reset({z:0});c.terrainHeight=(x,z)=>sign*z;c.player.y=0;c.keys={w:true};for(let i=0;i<fps;i++){c.move(c.player,0,-4.8/fps);c.updatePotatoTraversal(1/fps);c.updateVerticalPhysics(1/fps);assert(!c.player.climbing&&!c.player.mantle);}assert(Math.abs(Math.hypot(c.player.z,c.player.y)-4.8)<.02);}
const relay={},server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8');vm.createContext(relay);vm.runInContext(server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('))+';globalThis.clean=validPose;',relay);const pose={x:0,y:1,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:0,climbing:true,mantling:true,climbPitch:100,mantleProgress:100};assert.equal(relay.clean(pose).climbPitch,.7);assert.equal(relay.clean(pose).mantleProgress,1);
console.log('PASS: real move/traversal/vertical pipeline climbs walls, tree tops and boulders at 30/60/144 FPS, plays a swept climb-over, stays supported with W held, resumes on release; measured 60/70/90° normals, constant-speed uphill/downhill 45° walking and bounded network poses.');

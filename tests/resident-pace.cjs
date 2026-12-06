const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8'),slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
let phase=0;const homes=[{x:100,z:-92,w:3.3,d:2.5,h:2.5},{x:119,z:-89,w:3.9,d:2.8,h:2.9},{x:100,z:-103,w:3.9,d:2.7,h:2.5},{x:120,z:-103,w:4.1,d:2.8,h:3.2},{x:108,z:-119,w:2.2,d:2.1,h:5.2},{id:'egg',x:92,z:-108,w:3,d:2.5,h:3},{id:'dripp',x:126,z:-110,w:3,d:2.5,h:3}],c={Math,surfaceHeight:()=>0,explorationClock:()=>phase,villageBuildings:homes,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))};
vm.createContext(c);vm.runInContext(slice('function pathPose(','function friendlyNearby(')+';globalThis.pose=residentPose;',c);
for(const h of homes){
 phase=1;const a=c.pose(h);phase=1.25;const b=c.pose(h);const speed=Math.hypot(b.x-a.x,b.z-a.z)/.25;assert(speed>=1.79&&speed<3,'short errands use a normal walking pace');assert(b.stridePhase>a.stridePhase);
 phase=15;assert(!c.pose(h).walk,'arrived residents wait instead of stretching a short walk across 35 seconds');
 let previous=null;for(phase=0;phase<480;phase+=.1){const p=c.pose(h);assert([p.x,p.y,p.z,p.angle,p.stridePhase].every(Number.isFinite));if(previous)assert(Math.hypot(p.x-previous.x,p.z-previous.z)<.5,'no schedule-boundary teleport');previous=p;}
}
// Generated village keepers also move at walking speed, returning smoothly to rest.
c.worldTime=10;c.expeditionFloor=()=>0;c.expeditionLocal=(p,x,z)=>({x:p.x+x*(p.sx||1),z:p.z+z*(p.sz||1)});
vm.runInContext(slice('function expeditionNPC(','function expeditionRuneOrder(')+';globalThis.keeper=expeditionNPC;',c);
const p={x:0,z:0,sx:1,sz:1,seed:71,turn:0},a=c.keeper(p);c.worldTime=10.1;const b=c.keeper(p);assert(Math.hypot(a.x-b.x,a.z-b.z)/.1>1.3,'keepers no longer drift at 0.07 units per second');
c.worldTime=239.99;const near=c.keeper(p);c.worldTime=240;const rest=c.keeper(p);assert(Math.hypot(near.x-rest.x,near.z-rest.z)<.01,'roaming settles without jumping');assert.equal(rest.walkBlend,0);
console.log('PASS: normal resident speed, waiting after short errands, stride-linked motion, smooth daily schedule boundaries and faster generated keepers with smooth nighttime rest.');

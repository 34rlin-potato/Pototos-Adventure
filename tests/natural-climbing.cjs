const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j);};
let boxes=[],blocked=false;
const c={Math,Map,WeakMap,arena:{},weather:'Clear',particles:[],player:{},trees:[],rocks:[],keys:{},yaw:0,terrainHeight:()=>0,structureSceneryBlocked:()=>false,skyFlight:null,
 clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),smoothEdge:(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},wouldOverlapEnemy:()=>blocked,recordPotatoJump:()=>{},cameraCollisionBoxes:()=>boxes,};
vm.createContext(c);vm.runInContext(slice('// Natural traversal uses the same branch','function drawPotatoEquipment('),c);
c.collides=(x,z,p)=>c.naturalRockSolid(x,p.y,z)||c.trees.some(t=>p.y<c.treeTrunkHeight(t)&&Math.hypot(x-t.x,z-t.z)<t.s*.3+.35)||boxes.some(b=>Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&p.y<b.top-.045&&p.y+1.55>b.bottom+.035);
c.supportHeight=(x,z,p)=>{let h=0;for(const b of boxes)if(Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&b.top<=p.y+.08)h=Math.max(h,b.top);return Math.max(h,c.naturalRockSupport(x,z,p),c.naturalGripSupport(x,z,p.y),c.naturalTreeTopSupport(x,z,p.y));};
function reset(extra={}){c.player={x:0,y:0,z:1.2,area:null,caveLayer:null,grounded:true,swimming:false,gliding:false,shield:false,pvpStun:0,climbDetach:0,climbing:null,vy:0,vx:0,vz:0,jumpBuffer:0,fallPeak:0,cameraLift:0,...extra};c.keys={w:true,' ':true};c.yaw=0;c.weather='Clear';c.particles=[];boxes=[];blocked=false;}
function climbToTop(fps){let ticks=0,maximum=0;while((c.player.climbing||c.player.mantle)&&ticks++<fps*15){const old={...c.player};if(c.player.mantle)c.potatoMantleStep(1/fps);else c.naturalClimbStep(1/fps);assert(Math.abs(c.player.y-old.y)<.09,'continuous vertical motion');assert(Math.hypot(c.player.x-old.x,c.player.z-old.z)<.10,'continuous horizontal motion');assert(!c.collides(c.player.x,c.player.z,c.player),'body remains outside solids');maximum=Math.max(maximum,c.player.y);}assert(ticks<fps*15);return maximum;}
const tree={x:0,z:0,s:1,c:0};c.trees=[tree];
// Branches still draw and support feet, but grabbing works at arbitrary angles and heights.
const grips=c.naturalGrips(tree,'tree').filter(g=>g.angle===Math.PI/4);assert(grips.length>=3);for(let i=1;i<grips.length;i++)assert(Math.abs(grips[i].y-grips[i-1].y-2.3)<1e-8);
for(const fps of [30,60,144]){reset();assert(c.startNaturalClimb());assert.equal(c.player.y,0);assert(climbToTop(fps)>=c.treeTrunkHeight(tree));assert(c.player.grounded);}
for(const angle of [.13,.71,1.3,2.44]){reset({x:Math.sin(angle)*1.1,z:Math.cos(angle)*1.1,y:3.27,grounded:false});c.yaw=angle;assert(c.startNaturalClimb(),'no branch angle / height required');for(let i=0;i<40;i++)c.naturalClimbStep(1/60);assert(c.player.y>3.5);}
reset();c.startNaturalClimb();for(let i=0;i<100;i++)c.naturalClimbStep(1/60);const height=c.player.y,phase=c.player.climbPhase;c.keys={};for(let i=0;i<20;i++)c.naturalClimbStep(1/60);assert.equal(c.player.y,height);assert.equal(c.player.climbPhase,phase);
c.keys={s:true};c.naturalClimbStep(.05);assert(c.player.y<height);assert(c.detachNaturalClimb(true));assert.equal(c.player.vy,5.8);assert(!c.startNaturalClimb());
// High boulders retain solid sides and can be climbed without using ledges as a route.
c.trees=[];c.rocks=[{x:0,z:0,s:7}];reset({z:6.4});assert.equal(c.naturalRockSupport(0,0,c.player),-Infinity);assert(c.startNaturalClimb());assert(climbToTop(60)>6.8);assert(c.player.grounded);
// A plain wall has no grip metadata, and the same body sweep makes its top reachable.
c.rocks=[];for(const fps of [30,60,144]){reset();boxes=[{x:0,z:0,w:4,d:.2,bottom:0,top:5}];assert(c.startNaturalClimb());assert(climbToTop(fps)>=5);assert(c.player.grounded);}
// Out-of-reach walls, looking away, stun, removed doors and overhead blockers release safely.
reset();boxes=[{x:0,z:0,w:3,d:.2,bottom:0,top:5}];c.yaw=Math.PI;assert(!c.startNaturalClimb());c.yaw=0;c.player.z=3;assert(!c.startNaturalClimb());c.player.z=1.2;assert(c.startNaturalClimb());c.player.pvpStun=1;assert(!c.naturalClimbStep(.02));assert(!c.player.climbing);
reset();boxes=[{x:0,z:0,w:3,d:.2,bottom:0,top:5}];c.startNaturalClimb();boxes=[];c.keys={};assert(!c.naturalClimbStep(.02));assert(!c.player.climbing);
reset();boxes=[{x:0,z:0,w:3,d:.2,bottom:0,top:8}];c.startNaturalClimb();boxes.push({x:0,z:.8,w:3,d:1,bottom:1.7,top:2});for(let i=0;i<30&&c.player.climbing;i++)c.naturalClimbStep(1/60);assert(!c.player.climbing);assert(c.player.y<=.19);assert(!c.collides(c.player.x,c.player.z,c.player));
console.log('PASS: arbitrary unmarked tree / rock / wall surfaces, body-ray contacts and downward top checks, smooth climb / mantle at 30/60/144 FPS, holding / descent / jump-off, detach delay, missing surfaces, headroom and stun release.');
module.exports={context:c,html,reset,setBoxes:b=>{boxes=b}};

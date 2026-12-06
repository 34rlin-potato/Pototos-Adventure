const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i);assert(i>=0&&j>i,a);return html.slice(i,j);};
const c={Math,Map,WeakMap,player:{},trees:[],rocks:[],keys:{},yaw:0,terrainHeight:()=>0,structureSceneryBlocked:()=>false,meleeSightClear:()=>true,skyFlight:null,
 clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),smoothEdge:(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},wouldOverlapEnemy:()=>false,recordPotatoJump:()=>{},cameraCollisionBoxes:()=>[],};
vm.createContext(c);vm.runInContext(slice('// Natural traversal uses the same branch','function drawPotatoEquipment('),c);
let wall=null;
c.collides=(x,z,p)=>c.naturalRockSolid(x,p.y,z)||c.trees.some(t=>p.y<c.treeTrunkHeight(t)&&Math.hypot(x-t.x,z-t.z)<t.s*.3+.35)||Boolean(wall&&Math.abs(x-wall.x)<wall.w+.35&&Math.abs(z-wall.z)<wall.d+.35&&p.y<wall.top&&p.y+1.55>wall.bottom);
function reset(extra={}){c.player={x:0,y:0,z:1.2,area:null,caveLayer:null,grounded:true,swimming:false,gliding:false,shield:false,pvpStun:0,climbDetach:0,climbing:null,vy:0,vx:0,vz:0,jumpBuffer:0,fallPeak:0,cameraLift:0,...extra};c.keys={w:true,' ':true};wall=null;}
const tree={x:0,z:0,s:1,c:0};c.trees=[tree];
const grips=c.naturalGrips(tree,'tree').filter(g=>g.angle===Math.PI/4);assert(grips.length>=3);for(let i=1;i<grips.length;i++)assert(Math.abs(grips[i].y-grips[i-1].y-2.3)<1e-8);
// Actual climbing advances incrementally at a fixed world speed at all render rates.
for(const fps of [30,60,144]){reset();assert(c.startNaturalClimb());assert.equal(c.player.y,0,'grabbing does not teleport');let steps=0;
 while(c.player.climbing&&steps++<fps*10){const before={...c.player};c.naturalClimbStep(1/fps);assert(Math.abs(c.player.y-before.y)<=1.65/fps+1e-6);assert(Math.hypot(c.player.x-before.x,c.player.z-before.z)<=2.8/fps+.04);assert(!c.collides(c.player.x,c.player.z,c.player));}
 assert(steps<fps*10);assert(c.player.grounded);assert(Math.abs(c.player.y-grips.at(-1).y-.08)<1e-8);assert(c.naturalGripSupport(c.player.x,c.player.z,c.player.y)>=c.player.y-1e-8);
}
reset();c.startNaturalClimb();for(let i=0;i<100;i++)c.naturalClimbStep(1/60);const height=c.player.y,phase=c.player.climbPhase;c.keys={};for(let i=0;i<20;i++)c.naturalClimbStep(1/60);assert.equal(c.player.y,height);assert.equal(c.player.climbPhase,phase,'hands hold still between moves');
c.keys={s:true};c.naturalClimbStep(.05);assert(c.player.y<height);assert(c.detachNaturalClimb(true));assert.equal(c.player.vy,5.8);assert(c.player.climbDetach>0);assert(!c.startNaturalClimb(),'detach cooldown prevents immediate sticking again');
// Obstructions and knockback abort the hold without pushing the body through a wall.
reset();c.startNaturalClimb();wall={x:.2,z:.9,w:2,d:2,bottom:1.6,top:3};const y=c.player.y;for(let i=0;i<30&&c.player.climbing;i++)c.naturalClimbStep(1/60);assert(!c.player.climbing);assert(c.player.y-y<.05);assert(!c.collides(c.player.x,c.player.z,c.player));wall=null;
reset();c.startNaturalClimb();c.player.pvpStun=.5;assert(!c.naturalClimbStep(.02));assert(!c.player.climbing);
// A huge boulder has solid sides, physical shelves and no immediate top-height support.
c.trees=[];const rock={x:0,z:0,s:7};c.rocks=[rock];reset({z:6.4});assert.equal(c.naturalRockSupport(0,0,c.player),-Infinity);assert(c.naturalRockSolid(0,0,0));assert(!c.naturalRockSolid(0,7.1,0));assert(c.naturalGrips(rock,'rock').length>12);
for(const g of c.naturalGrips(rock,'rock')){const shelf=c.naturalRockShelf(g),rad=c.rockClimbRadius(rock,g.y)/1.08,axis=Math.abs(Math.sin(g.angle))>.5?'x':'z',surface=rad*(axis==='z'?.8:1);assert(Math.abs(shelf[axis])-shelf.d<surface,'rock ledge intersects its parent rock instead of floating');}
assert(c.startNaturalClimb());let ticks=0;while(c.player.climbing&&ticks++<1200){const y=c.player.y,x=c.player.x,z=c.player.z;c.naturalClimbStep(1/60);assert(Math.abs(c.player.y-y)<=1.65/60+1e-6);assert(Math.hypot(c.player.x-x,c.player.z-z)<=2.8/60+.04);assert(!c.collides(c.player.x,c.player.z,c.player));}assert(ticks<1200);assert(c.player.grounded);assert(c.player.y>7);
// View direction and solid obstacles restrict grabbing.
reset({z:6.4});c.yaw=Math.PI;assert(!c.startNaturalClimb());c.yaw=0;c.meleeSightClear=()=>false;assert(!c.startNaturalClimb());
console.log('PASS: visible shared branch spacing, non-teleporting tree / rock climbs at 30/60/144 FPS, real top support, holds / descent / jump-off / cooldown, body sweeps, headroom / stun release and solid high-rock sides.');
module.exports={context:c,html};

const vm=require('node:vm'),assert=require('node:assert/strict');
const {context:c,html}=require('./natural-climbing.cjs');require('./natural-steps.cjs');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
Object.assign(c,{stepSkyFlight:()=>false,inOcean:()=>false,inPond:()=>false,pond:{},jumpDust:()=>{},currentRoomArea:()=> 'world',cobwebVerticalNext:(p,dt)=>{p.vy-=20*dt;return p.y+p.vy*dt}});
vm.runInContext(slice('function updateVerticalPhysics(','function inPond('),c);
function reset(){c.player={x:0,y:0,z:2,area:null,caveLayer:null,swimming:false,climbing:null,mantle:null,grounded:true,jumpBuffer:0,landing:0,vy:0,vx:0,vz:0,pvpStun:0,cameraLift:0,fallPeak:0};c.yaw=0;c.keys={w:true};c.trees=[];c.rocks=[];c.terrainHeight=()=>0;c.surfaceHeight=(x,z)=>c.terrainHeight(x,z);}
for(const fps of [30,60,144])for(const size of [.2,.45,.65,.774,.775]){
 reset();c.rocks=[{x:0,z:0,s:size}];let peak=0,frames=0;
 while(c.player.z>-2&&frames++<fps*3){c.move(c.player,0,-4.8/fps);c.updatePotatoTraversal(1/fps);c.updateVerticalPhysics(1/fps);assert(!c.player.climbing&&!c.player.mantle,'small rock stays a walk, no grip or clamber');assert(!c.collides(c.player.x,c.player.z,c.player),'rock traversal remains outside the solid');assert(Number.isFinite(c.player.y));assert(c.player.y<size+.055,'never raises the player above the small rock');peak=Math.max(peak,c.player.y);}
 assert(c.player.z<-2,'walks across a rock shorter than half the body');assert(peak>size*.82,'feet pass over the rock instead of phasing through it');assert(c.player.y<.15,'returns to the ground');
}
// Walking and jump-held movement on shallow hills must never become a wall grip or clamber.
for(const degrees of [1,5,15,30,45])for(const jumpHeld of [false,true]){
 reset();const slope=Math.tan(degrees*Math.PI/180);c.terrainHeight=(x,z)=>-z*slope;c.player.y=c.terrainHeight(0,2);c.keys={'w':true,' ':jumpHeld};
 for(let i=0;i<120;i++){assert.equal(c.naturalClimbCandidate(true),null,'incline is not a climbing wall: '+degrees);c.move(c.player,0,-.035);c.updatePotatoTraversal(1/120);assert(!c.player.climbing&&!c.player.mantle);c.updateVerticalPhysics(1/120);}
}
// Wall grabs and jumping off them still work, but the proximity hint and rock latch geometry are gone.
reset();c.trees=[{x:0,z:0,s:1,c:0}];c.player.z=1.1;assert(c.naturalClimbCandidate(true));assert.equal(c.naturalTraversalPrompt(),'');assert(c.startNaturalClimb());assert(c.detachNaturalClimb(true));
reset();c.rocks=[{x:0,z:0,s:7}];assert.equal(c.naturalGripSupport(0,0,20),-Infinity);assert(!html.includes('drawNaturalRockGrips'));assert(!html.includes('function naturalRockShelf('));assert(!html.includes('W + Space · Climb surface'));
console.log('PASS: actual walk / support / vertical physics crosses sub-half-height rocks at 30/60/144 FPS without grip, clamber, penetration or hovering; 1–45° hills reject climb while walking or holding jump; wall grabs remain, hints and rock latches / ghost supports are removed.');

const vm=require('node:vm'),assert=require('node:assert/strict');
const {context:c,html}=require('./natural-climbing.cjs');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
c.surfaceHeight=()=>0;c.rocks=[];c.trees=[];c.started=true;c.won=c.paused=false;c.yaw=-Math.PI/2;c.keys={w:true};c.cameraCollisionBoxes=()=>[];
vm.runInContext(slice('function worldStepTo(','function resolveWorldOverlap('),c);
let height=.49,ceiling=Infinity;
c.supportHeight=(x,z)=>x>.6&&x<2&&Math.abs(z)<1?height:0;
c.collides=(x,z,p)=>x>.6&&x<2&&Math.abs(z)<1&&p.y<height-.02||p.y+1.55>ceiling;
function reset(){c.player={x:0,y:0,z:0,area:null,caveLayer:null,swimming:false,climbing:null,mantle:null,grounded:true,jumpBuffer:0,vy:0,vx:0,vz:0,pvpStun:0,cameraLift:0,fallPeak:0};c.keys={w:true};c.yaw=-Math.PI/2;ceiling=Infinity;}
for(const h of [.1,.38,.49,.5]){height=h;reset();assert(c.worldStepTo(c.player,.7,0));assert.equal(c.player.y,h);assert.equal(c.player.vy,0);assert(c.player.grounded);}
for(const h of [.51,1,1.2,2]){height=h;reset();assert(!c.worldStepTo(c.player,.7,0));assert.equal(c.player.y,0);assert.equal(c.player.x,0);}
height=.49;reset();ceiling=1.9;assert(!c.worldStepTo(c.player,.7,0),'a low ceiling prevents a step');assert.equal(c.player.y,0);
// Mid-height obstacles use a paced low clamber without requiring a jump.
height=.8;reset();c.updatePotatoTraversal(1/120);assert(c.player.mantle);assert.equal(c.player.y,0,'beginning a mantle does not raise the player instantly');let last=0,frames=0;
while(c.player.mantle&&frames++<120){c.potatoMantleStep(1/120);assert(c.player.y>=last);assert(c.player.y-last<.06);last=c.player.y;assert(!c.collides(c.player.x,c.player.z,c.player));}assert(frames>30&&frames<120);assert(c.player.grounded);assert(Math.abs(c.player.y-.84)<1e-9);
height=1.2;reset();c.updatePotatoTraversal(1/120);assert(!c.player.mantle,'over one meter requires a jump / reachable ledge');
// A newly obstructed mantle aborts and leaves the body outside the blocker.
height=.8;reset();c.updatePotatoTraversal(1/120);ceiling=1.8;for(let i=0;i<120&&c.player.mantle;i++)c.potatoMantleStep(1/120);assert(!c.player.mantle);assert(!c.player.grounded);assert(c.player.y<.26);assert(!c.collides(c.player.x,c.player.z,c.player));
// Integrate the actual world collision / support / movement functions against a huge boulder.
Object.assign(c,{arena:{},well:{radius:2},wellDistance:()=>Infinity,walkCaveAt:()=>null,explorationSolid:()=>false,frontierSolid:()=>false,
 surfaceHeight:()=>0,villageSolid:()=>false,WORLD_EDGE:1600,inLauncherInterior:()=>false,platformSurface:()=>-Infinity,explorationFloor:()=>-Infinity,
 houseAt:()=>null,webArea:()=> 'world',cobwebStepScale:()=>1});
vm.runInContext(slice('function collides(','function wouldOverlapEnemy(')+slice('function supportHeight(','function swimSpeed(')+slice('function move(','const COMBAT='),c);
reset();c.player.z=6.4;c.rocks=[{x:0,z:0,s:7}];c.trees=[];assert.equal(c.supportHeight(0,0,c.player),0,'high rock top is not ground beneath the player');
for(let i=0;i<60;i++)c.move(c.player,0,-.09);assert(c.player.z>6);assert.equal(c.player.y,0,'walking into a tall boulder never teleports to its top');
console.log('PASS: ≤0.5m automatic steps, 0.5–1m paced clambers, taller obstacles require a jump / ledge, upward head clearance and mid-mantle obstruction release.');

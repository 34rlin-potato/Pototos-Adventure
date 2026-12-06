const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.yaw=0;c.mesh=(v,n,i,colors)=>({v,n,i,colors});c.canopyMesh=c.sphere;
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul('))+';globalThis.apiModels=sceneryModels;',c);
// The visible wall shell is one welded mesh with actual door/window apertures.
function ray(mesh,origin,dir){
 let best=Infinity;for(let j=0;j<mesh.i.length;j+=3){const [a,b,d]=mesh.i.slice(j,j+3).map(i=>mesh.v.slice(i*3,i*3+3)),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],e=sub(b,a),f=sub(d,a),p=cross(dir,f),det=dot(e,p);if(Math.abs(det)<1e-9)continue;const s=sub(origin,a),u=dot(s,p)/det,q=cross(s,e),v=dot(dir,q)/det,t=dot(f,q)/det;if(u>=-1e-8&&v>=-1e-8&&u+v<=1+1e-8&&t>1e-6)best=Math.min(best,t);}return best;
}
for(const [w,d,h] of [[3,2.6,3],[4.1,3.1,3.2],[2.2,2.1,5.2]]){
 const m=c.cottageWallMesh(w,d,h);assert(m.i.length>60);assert(m.i.every(i=>i>=0&&i<m.v.length/3&&i<65536));assert(m.v.every(Number.isFinite));assert.equal(c.cottageWallMesh(w,d,h),m);
 for(const y of [.4,.9,2.4])for(let i=0;i<100;i++){const angle=i*Math.PI*2/100,dir=[Math.sin(angle),0,Math.cos(angle)],distance=ray(m,[0,y,0],dir);if(Math.abs(angle)<.01&&y<2.1)continue;const hit=[dir[0]*distance,y,dir[2]*distance];if(!Number.isFinite(distance)){
  // A ray may leave through a deliberately modeled door or window, never a corner seam.
  const side=Math.abs(dir[0])>Math.abs(dir[2]),u=side?dir[2]*w/Math.abs(dir[0]):dir[0]*(d+.14)/Math.abs(dir[2]),front=dir[2]>0,cy=Math.min(h*.58,1.8),wy=Math.min(.48,h*.19),window=y>=cy-wy&&y<=cy+wy&&(side?Math.abs(u)<.56:front&&[-1,1].some(s=>Math.abs(u-s*(w+.94)/2)<.56));
  assert(window||front&&!side&&Math.abs(u)<.94&&y<Math.min(2.1,h-.15),'no unintended opening in the joined wall shell');
 }}
 for(const dx of [-1,1])for(const dz of [-1,1])assert(Number.isFinite(ray(m,[0,.8,0],[dx*w,0,dz*(d+.14)])),'all four wall corners join');
}
// Rendering keeps the sealed wall body in one draw, while detail meshes remain attached.
let draws=[];c.draw=(m,...args)=>draws.push({m,args});Object.assign(c.player,{x:100,y:0,z:6,area:null,caveLayer:null});
c.residentPose=h=>({x:h.x,y:0,z:h.z-2,walk:false});
const home={x:100,z:0,w:3,d:2.6,h:3,wall:[.7,.65,.5],roof:[.3,.4,.3]};c.drawCottageShell(home,0);assert.equal(draws.filter(d=>d.m===c.cottageWallMesh(3,2.6,3)).length,1,'one joined body draw');
// Closed doors block the real collision query; opening them clears the corridor immediately.
let now=1000;c.performance={now:()=>now};c.started=true;c.paused=false;c.won=false;c.guestWorld=()=>false;c.room=null;c.enemies=[];c.villageBuildings=[home];c.FRIEND_HOMES=[];c.surfaceHeight=()=>0;c.toast=()=>{};
Object.assign(c.player,{x:100,y:.26,z:4,area:null,caveLayer:null});c.yaw=0;
const door=c.nativeHouseDoor(home,0),closed=c.houseDoorPose(door,true);assert.equal(c.houseDoorTarget(door),false);assert(closed.w>.8&&closed.d<.1);
assert(c.interactHouseDoor());assert(c.houseDoorTarget(door));assert.equal(c.houseDoorProgress(door),0,'hinged opening starts from the closed pose');now+=300;assert.equal(c.houseDoorProgress(door),1);const opened=c.houseDoorPose(door,true);assert(opened.w<.1&&opened.d>.8);assert(Math.abs(opened.x-c.player.x)>.7,'open panel clears center of doorway');
assert(c.interactHouseDoor());assert(!c.houseDoorTarget(door));now+=300;assert.equal(c.houseDoorProgress(door),0);
Object.assign(c.player,{z:door.z});now+=300;assert(c.interactHouseDoor());now+=300;assert(c.interactHouseDoor());assert(c.houseDoorTarget(door),'closing cannot trap the player in the panel');
// Residents open their own door on approach, independent of the manually stored state.
c.setHouseDoor(door.key,false);c.residentPose=()=>({x:door.x,y:.26,z:door.z+.4});assert(c.houseDoorTarget(door));
// Online changes are accepted only for a nearby live player in the right world and epoch.
let events=[];c.roomEvent=(...args)=>events.push(args);c.residentPose=()=>({x:0,y:0,z:0});c.setHouseDoor(door.key,false);
const session={seat:'host',latestPose:{x:100,y:.26,z:4,area:'world',alive:true,epoch:7}};c.receiveHouseDoorEvent(session,'houseDoor',[door.key,true,7]);assert(c.houseDoorTarget(door));assert.equal(events.at(-1)[0],'houseDoorState');
for(const patch of [{epoch:8},{area:'arena'},{alive:false},{x:140}]){c.setHouseDoor(door.key,false);c.receiveHouseDoorEvent({...session,latestPose:{...session.latestPose,...patch}},'houseDoor',[door.key,true,7]);assert(!c.houseDoorTarget(door));}
c.receiveHouseDoorSnapshot([[door.key,true],['bad',17],[null,false]]);assert(c.houseDoorTarget(door));
// Wall bodies stay visible beyond the distance used to cull small decorative fittings.
let visible=[];const distant={id:'distant-house',x:160,z:0};
c.expeditionNearby=()=>[distant];c.expeditionFloor=()=>0;c.inView=()=>true;c.drawComposition=()=>{};
c.expeditionGeometry=()=>({doors:[],shapes:[{mesh:'houseShell',part:'joined-wall-shell',solid:false,x:160,z:0}]});
c.drawNaturalShape=s=>visible.push(s);c.expeditionChest=()=>({x:160,y:0,z:0});c.drawTreasureChest=()=>{};c.expeditionSafe=()=>false;c.expeditionGoal=()=>({count:0});
c.drawExpeditions([100,4,0]);assert.equal(visible.length,1,'a distant house retains its joined wall body');
console.log('PASS: one welded wall body, sealed corners, intentional door/window openings, cached model draw, hinged blocking doors, clear open doorway, safe closing, automatic resident passage and validated multiplayer door changes.');

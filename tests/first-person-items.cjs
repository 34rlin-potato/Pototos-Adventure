const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const capture=[];let color;
const c={Math,Float32Array,software:false,HERO_SURFACE:16,OFFHAND:40,inventory:[],selectedSlot:0,yaw:0,pitch:0,
 sphere:{name:'sphere'},cube:{name:'cube'},cobwebMesh:{name:'web'},boundMesh:null,modelMatrix:new Float32Array(16),loc:{},
 surfaceMaterial:()=>16,clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),norm:v=>{const n=Math.hypot(...v);return v.map(x=>x/n)},bowPower:()=>c.power,
 itemKind:id=>({steelSword:'sword',stoneSword:'sword',goldSword:'sword',refinedSword:'sword',longbow:'bow'}[id]||id),
 player:{grounded:true,walkPhase:.7,walkBlend:1,swing:0,shieldPose:0},
 gl:{uniformMatrix4fv:(_,__,matrix)=>{c.matrix=Array.from(matrix)},uniform3fv:(_,value)=>{color=value;},uniform1f:()=>{},bindBuffer:()=>{},enableVertexAttribArray:()=>{},disableVertexAttribArray:()=>{},vertexAttribPointer:()=>{},vertexAttrib3f:()=>{},drawElements:()=>capture.push({matrix:c.matrix,color,mesh:c.boundMesh.name})}};
c.cameraPose=()=>({eye:[10,5,-7],target:[10-Math.sin(c.yaw)*Math.cos(c.pitch),5-Math.sin(c.pitch),-7-Math.cos(c.yaw)*Math.cos(c.pitch)]});
vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const ITEMS={'),html.indexOf('const armorNames=')),c);
vm.runInContext(html.slice(html.indexOf('function draw('),html.indexOf('function filmColor('))+
 html.slice(html.indexOf('function drawFirstPersonHands('),html.indexOf('function hero('))+';globalThis.render=drawFirstPersonHands;',c);
const dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),sub=(a,b)=>a.map((v,i)=>v-b[i]);
const center=d=>d.matrix.slice(12,15),axes=d=>[d.matrix.slice(0,3),d.matrix.slice(4,7),d.matrix.slice(8,11)];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function touches(a,b){
 const aa=axes(a),ba=axes(b),delta=sub(center(b),center(a));
 // Separating-axis test on the renderer's actual oriented part bounds.
 for(const axis of [...aa,...ba,...aa.flatMap(x=>ba.map(y=>cross(x,y)))]){
  if(Math.hypot(...axis)<1e-8)continue;
  const reach=[...aa,...ba].reduce((n,v)=>n+Math.abs(dot(v,axis)),0);
  if(Math.abs(dot(delta,axis))>reach+1e-7)return false;
 }
 return true;
}
function frameDraws(id,offhand){capture.length=0;const eq=[];eq[0]=id?{id}:null;if(offhand)eq[40]={id:offhand};c.render(eq,0);const hands=capture.filter(d=>d.color.join(',')==='0.82,0.63,0.41');assert.equal(hands.length,2,'two simple hands in every pose');for(const hand of hands){assert.equal(hand.mesh,'sphere');const sizes=axes(hand).map(v=>Math.hypot(...v));assert(Math.max(...sizes)-Math.min(...sizes)<1e-7,'sphere stays round under the camera transform');}return capture.slice();}
function cameraLocal(draws){
 const right=[Math.cos(c.yaw),0,-Math.sin(c.yaw)],up=[-Math.sin(c.yaw)*Math.sin(c.pitch),Math.cos(c.pitch),-Math.cos(c.yaw)*Math.sin(c.pitch)];
 const forward=[-Math.sin(c.yaw)*Math.cos(c.pitch),-Math.sin(c.pitch),-Math.cos(c.yaw)*Math.cos(c.pitch)];
 return draws.flatMap(d=>[...axes(d),sub(center(d),[10,5,-7])].flatMap(v=>[right,up,forward].map(axis=>dot(v,axis))));
}
const poses=[{}, {grounded:false,walkBlend:0}, {swing:.08,attackType:'jab'}, {swing:.14,attackType:'punch'}, {swing:.22,attackType:'sweep'}, {swing:.18,attackType:'jab',sprintStrike:true}, {swing:.19,attackType:'mace'}, {shieldPose:1}, {bowDraw:{started:0}}];
for(const pose of poses){
 Object.assign(c.player,{grounded:true,walkBlend:1,swing:0,attackType:'jab',sprintStrike:false,shieldPose:0,bowDraw:null},pose);c.power=pose.bowDraw?1:0;
 for(const id of ['stick','sword','stoneSword','steelSword','goldSword','refinedSword','mace','bow','longbow','spawnEgg','cobweb','enderPearl','windCharge','meat','potion','shield','arrow',null]){
  c.yaw=c.pitch=0;const baseline=cameraLocal(frameDraws(id,'shield'));
  for(const [yaw,pitch] of [[.8,-1.52],[2.4,.9],[-1.7,1.52]]){
   c.yaw=yaw;c.pitch=pitch;const actual=cameraLocal(frameDraws(id,'shield'));assert.equal(actual.length,baseline.length);
   actual.forEach((v,i)=>assert(Math.abs(v-baseline[i])<.000005,'item centers and mesh axes share one camera frame: '+id));
  }
 }
 for(const id of ['stick','sword','stoneSword','steelSword','goldSword','refinedSword','mace','bow','potion','shield','arrow']){
  const draws=frameDraws(id),visited=new Set(draws.flatMap((d,i)=>d.color.join(',')==='0.82,0.63,0.41'?[i]:[]));
  // Every structural part must connect back to the holding hand in every pose.
  for(let pass=0;pass<draws.length;pass++)for(let j=0;j<draws.length;j++)if(!visited.has(j)&&[...visited].some(i=>touches(draws[i],draws[j])))visited.add(j);
  assert.equal(visited.size,draws.length,'no floating structural parts: '+id);
 }
 // Offhand items render independently of what the main hand holds.
 const solo=frameDraws('sword').length;
 for(const id of ['bow','meat','potion','shield'])assert(frameDraws('sword',id).length>solo,'offhand '+id+' includes its model');
}
for(const style of [0,1,2]){Object.assign(c.player,{climbing:true,climbSlip:.17,climbSlipStyle:style,climbPhase:1.8});const slipping=frameDraws(null);assert(slipping.every(d=>d.matrix.every(Number.isFinite)));assert.equal(slipping.length,2,'climbing has two spheres and no block arms');}
c.potatoScene=()=>({});c.potatoVisualPose=()=>({climb:c.climbBlend});
const blended=[0,.5,1].map(blend=>{c.climbBlend=blend;return frameDraws(null).map(d=>center(d));});
for(let hand=0;hand<2;hand++)for(let axis=0;axis<3;axis++)assert(Math.abs(blended[1][hand][axis]-(blended[0][hand][axis]+blended[2][hand][axis])*.5)<1e-6,'gripping spheres blend smoothly from normal hand positions');
c.potatoVisualPose=null;c.potatoScene=null;
c.player.climbing=null;c.player.climbSlip=0;
c.player.bowDraw=null;c.player.swing=0;
c.yaw=c.pitch=0;const restingFist=frameDraws(null);
c.player.attackType='punch';c.player.swing=.14;const punchingFist=frameDraws(null);
assert.equal(punchingFist.length,2,'two round hands without fingers or knuckles');
assert(punchingFist.every(d=>d.mesh==='sphere'),'fists have no weapon geometry');
assert(punchingFist[0].matrix[14]<restingFist[0].matrix[14]-.25,'fist extends forward at punch peak');
c.player.swing=0;
c.yaw=c.pitch=0;const direct=cameraLocal(frameDraws('mace','shield'));
c.cameraPose=()=>({eye:[10,5,-7],target:[10-Math.sin(.8)*Math.cos(.65),5-Math.sin(.65),-7-Math.cos(.8)*Math.cos(.65)]});
const constrained=frameDraws('mace','shield');c.yaw=.8;c.pitch=.65;
cameraLocal(constrained).forEach((v,i)=>assert(Math.abs(v-direct[i])<.000005,'item frame follows the actual camera direction'));
console.log('PASS: actual GPU model matrices keep first-person pieces rigid at extreme look angles, walking/jumping/attacking/blocking/bow draw; sword, mace, bow and potion parts connect to the hand; independent offhand equipment.');

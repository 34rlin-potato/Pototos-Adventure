const vm=require('node:vm'),assert=require('node:assert/strict');
const {context:c,html}=require('./floating-platform-collision.cjs');
const slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
Object.assign(c,{started:true,paused:false,won:false,room:null,yaw:0,cameraMode:'third',worldTime:0,time:0,wetGround:0,WALK_SPEED:5.2,froststone:{},biomeAt:()=>({}),coastZ:()=>1000,
 collides:()=>false,wouldOverlapEnemy:()=>false,smoothTurn:(a,b)=>b,updateHitKnockback:()=>{},updatePotatoTraversal:()=>{},surfaceHeight:()=>0,rockHeight:()=>0,walkCaveAt:()=>null,
 webArea:()=>'world',updateArena:()=>{},updatePracticeBot:()=>{},updateArenaCreatures:()=>{},updateExpansion:()=>{},outdoorWeather:()=>{},burst:()=>{},jumpDust:()=>{},tick:0});
vm.runInContext(slice('function move(','const COMBAT=')+slice('function startPlayerDash(','function update(dt,elapsed=dt)')+slice('const PHYSICS_STEP=','function loop(now){'),c);
const begin=html.indexOf('player.dashCD=Math.max(0,player.dashCD-dt);',html.indexOf('function update(dt,elapsed=dt)')),end=html.indexOf('updateVertical(dt);',begin)+'updateVertical(dt);'.length;
vm.runInContext('function physicsFrame(dt){worldTime+=dt;tick++;keys.w=tick<210;player.sprint=tick>70&&tick<180;if(tick===60)player.jumpBuffer=.15;if(tick===90)startPlayerDash();'+html.slice(begin,end)+'}update=physicsFrame;',c);
function reset(extra={}){c.tick=0;c.worldTime=0;c.keys={};c.player={x:0,y:0,z:3,area:null,caveLayer:null,grounded:true,swimming:false,angle:0,vx:0,vz:0,vy:0,jumpBuffer:0,landing:0,cameraLift:0,fallPeak:0,hp:20,maxHP:20,dash:0,dashCD:0,bowCD:0,shield:false,pvpStun:0,...extra};vm.runInContext('physicsRemainder=0;',c);}
// Real movement, jump, air dash and landing are identical at different render rates.
let baseline;for(const fps of [30,60,144]){reset();for(let i=0;i<fps*3;i++)c.advancePhysics(1/fps);assert.equal(c.tick,360);const state=['x','y','z','vy','vx','vz','dashCD'].map(k=>c.player[k]);if(baseline)state.forEach((v,i)=>assert(Math.abs(v-baseline[i])<1e-8,'frame-rate independent '+fps));else baseline=state;assert(c.player.grounded);}
reset();const before=c.tick;c.advancePhysics(4);assert(c.tick-before<=18,'long stalls cannot produce an unbounded catch-up or teleport');assert.equal(c.advancePhysics(NaN),0);
// Real world steps climb ankle-height blocks; tall walls stay solid and permit wall sliding.
c.supportHeight=(x,z)=>x>.6&&x<2&&Math.abs(z)<1?.28:0;
c.collides=(x,z,p)=>x>.6&&x<2&&Math.abs(z)<1&&p.y<.255;
reset({z:0});c.move(c.player,1.2,0);assert(c.player.x>1);assert.equal(c.player.y,.28);
c.supportHeight=(x,z)=>x>.6&&x<2&&Math.abs(z)<1?2:0;c.collides=(x,z,p)=>x>.6&&x<2&&Math.abs(z)<1&&p.y<1.98;
reset({z:0});c.move(c.player,1.2,.5);assert(c.player.x<=.60001);assert(c.player.z>.4);
reset({x:1,z:0});assert(c.resolveWorldOverlap(c.player));assert(!c.collides(c.player.x,c.player.z,c.player));assert(Math.hypot(c.player.x-1,c.player.z)<=1.80001);assert.equal(c.player.y,0);
// Walking off a ledge starts a fall; grounded contact does not hover or ease through the floor.
c.collides=()=>false;c.supportHeight=()=>0;reset({y:.6});c.updateVerticalPhysics(.02);assert(!c.player.grounded&&c.player.y>.5&&c.player.y<.6);
reset({y:.2,vy:-2});c.updateVerticalPhysics(.02);assert.equal(c.player.y,0);assert.equal(c.player.vy,0);
reset({y:200,grounded:false,vy:-200});c.updateVerticalPhysics(.02);assert.equal(c.player.vy,-72);
reset();c.player.area=null;c.biomeAt=()=>c.froststone;const ice=c.movementResponse(c.player,0,.02);c.biomeAt=()=>({});const grass=c.movementResponse(c.player,0,.02);assert(ice<grass,'ice retains momentum while ordinary ground brakes');
// Fallback textures are deterministic, seamless and materially different on vertical faces too.
Object.assign(c,{software:true,Int8Array,Map});vm.runInContext(slice('// Small seamless, deterministic material atlases','function cpuFlush(')+';globalThis.atlases=materialAtlases;',c);
const signatures=new Set();for(const [kind,pixels] of c.atlases){assert.equal(pixels.length,65536);let lo=127,hi=-128;for(const p of pixels){lo=Math.min(lo,p);hi=Math.max(hi,p);}assert(hi-lo>10);const sample=[];for(const [x,y] of [[3,7],[17,29],[127,201],[255,255]]){assert.equal(c.materialTexel(kind,x,y),c.materialTexel(kind,x+256,y+256));sample.push(c.materialTexel(kind,x,y));}signatures.add(sample.join(','));}assert.equal(signatures.size,10);
assert(html.includes('Math.abs(normal[2])>.55?[0,1]:[2,1]'),'vertical walls use vertical texture coordinates');
console.log('PASS: identical real motion at 30 / 60 / 144 FPS, bounded stall recovery, jump / dash / landings, ankle-height steps, tall walls, overlap release, ledge falls, terminal speed, ice traction and ten distinct seamless material atlases.');

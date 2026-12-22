const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const core=html.slice(html.indexOf('const arena={'),html.indexOf("const canvas=document.querySelector('#game')"));
const web=html.slice(html.indexOf('function cobwebSpeed('),html.indexOf('function giveCobweb('));
const movement=html.slice(html.indexOf('function move('),html.indexOf('const COMBAT='));
const fall=html.slice(html.indexOf('function fallDamageForDrop('),html.indexOf('function pearlActor('));
const physics=html.slice(html.indexOf('function updateVerticalPhysics('),html.indexOf('function inPond('));
const knockback=html.slice(html.indexOf('function applyHitKnockback('),html.indexOf('function hitEnemy('));
let defeats=0;
const c={stepSkyFlight:()=>false,potatoMantleStep:()=>false,recordPotatoJump:()=>{},explorationVerticalContact:()=>{},explorationFloor:()=>-Infinity,exploration:{local:{}},Math,performance,console,COBWEB_RADIUS:1.05,cobwebs:[],keys:{},player:{},room:{seat:'host',epoch:1},arenaState:{motionTime:0},arenaCreatures:[],arenaMeatDrops:[],won:false,well:{radius:1},
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},
 webArea:p=>p.area===c.api.arena?'arena':'world',currentRoomArea:()=>c.player.area===c.api.arena?'arena':'world',guestWorld:()=>false,
 collides:()=>false,wouldOverlapEnemy:()=>false,supportHeight:()=>0,wellDistance:()=>Infinity,inOcean:()=>false,inPond:()=>false,
 deferMaceFallDamage:()=>false,updateHUD:()=>{},burst:()=>{},jumpDust:()=>{},roomEvent:()=>{},arenaMode:()=>c.player.area===c.api.arena,endArena:()=>defeats++,finish:()=>defeats++};
vm.createContext(c);vm.runInContext(core+web+movement+fall+physics+knockback+';globalThis.api={arena,ARENA_ACTOR_HEIGHT,arenaVertical,cobwebSpeed,cobwebStepScale,cobwebVerticalNext,move,fallDamageForDrop,fallDamageForImpact,applyHitKnockback,updateVertical};',c);const a=c.api,H=a.ARENA_ACTOR_HEIGHT;
// Exact thresholds, half hearts and fatal falls even with bonus maximum health.
for(const [height,damage] of [[0,0],[3.99,0],[4,1.5],[5,1.5],[5.99,1.5],[6,3],[7.99,3],[8,4],[9.99,4],[10,20],[11,20]])assert.equal(a.fallDamageForDrop(height*H,20),damage,'height '+height);
function newPlayer(height,area=a.arena){return {x:300,z:-39,y:height*H,vy:0,grounded:false,area,hp:20,maxHP:20,jumpBuffer:0,cameraLift:height*H};}
for(const area of [a.arena,null])for(const [height,damage] of [[3.8,0],[4.5,1.5],[7,3],[9,4],[10.5,20]]){
 c.player=newPlayer(height,area);for(let i=0;i<1000&&!c.player.grounded;i++)a.updateVertical(.02);
 assert(c.player.grounded,'landed');assert.equal(c.player.hp,20-damage,'actual fall '+height+' in '+(area?'arena':'world'));
 for(let i=0;i<10;i++)a.updateVertical(.02);assert.equal(c.player.hp,20-damage,'landing is charged once');
}
assert.equal(defeats,2,'lethal falls end both modes');
c.cobwebs=[{x:300,y:10,z:0,area:'arena'}];
// Whole-body contact from the four sides, feet and head, plus area isolation.
for(const [x,y,z] of [[301.3,10,0],[298.7,10,0],[300,10,1.3],[300,10,-1.3],[300,11.64,0],[300,8.5,0]])assert.equal(a.cobwebSpeed(x,y,z,'arena'),.25);
for(const [x,y,z] of [[301.5,10,0],[300,11.66,0],[300,8.4,0]])assert.equal(a.cobwebSpeed(x,y,z,'arena'),1);
assert.equal(a.cobwebSpeed(300,10,0,'world'),1);
assert.equal(a.cobwebStepScale(300,14,0,0,-8,0,'arena'),.25,'long downward sweep cannot miss web');
for(const [dx,dz] of [[.8,0],[-.8,0],[0,.8],[0,-.8],[.6,.6],[-.6,-.6]]){
 const p={x:300,y:10,z:0,area:a.arena};a.move(p,dx,dz);assert(Math.abs(p.x-300-dx*.25)<1e-8);assert(Math.abs(p.z-dz*.25)<1e-8);
}
for(const vy of [-30,12]){
 const p={x:300,y:10.3,z:0,vy,fallPeak:40};const next=a.cobwebVerticalNext(p,.1,'arena');
 assert(Math.abs(next-10.3)<=.101,'sticky vertical movement '+vy);assert(Math.abs(p.vy)<=4);assert(p.fallPeak<11,'caught fall resets remaining drop');
}
const above={x:300,y:12,z:0,vy:-30};assert(a.cobwebVerticalNext(above,.1,'arena')>11,'fall entering from above is caught');
const below={x:300,y:8.2,z:0,vy:12};assert(a.cobwebVerticalNext(below,.1,'arena')<8.5,'head-first jump entering from below is caught');
// The real player and summoned-creature arena physics both use vertical web drag.
for(const isPlayer of [true,false]){
 const p={x:300,y:10.3,z:0,vy:-30,grounded:false,area:a.arena,jumpBuffer:0};if(isPlayer)c.player=p;
 a.arenaVertical(p,.1);assert(p.y>10.19&&p.y<10.4);
}
c.cobwebs=[{x:300,y:0,z:-39,area:'arena'}];c.player=newPlayer(11);for(let i=0;i<3000&&!c.player.grounded;i++)a.updateVertical(.02);
assert(c.player.grounded);assert.equal(c.player.hp,20,'web cushions a tall fall before landing');
// Landing speed, including actual multiplayer hit knockback, overrides old peak height.
c.cobwebs=[];
for(const [height,damage] of [[3.99,0],[4,1.5],[6,3],[8,4],[10,20]])assert.equal(a.fallDamageForImpact(Math.sqrt(40*height*H),20),damage);
for(const speed of [-72,0,NaN,Infinity])assert.equal(a.fallDamageForImpact(speed,20),0);
function land(dt){for(let i=0;i<6000&&!c.player.grounded;i++)a.updateVertical(dt);assert(c.player.grounded,'landed after rescue / impact');}
for(const area of [a.arena,null])for(const fps of [30,60,120,144]){
 const dt=1/fps;
 // Same tiny remaining distance: a fast impact is fatal; a slow one is harmless.
 for(const [speed,damage] of [[2,0],[18,1.5],[21,3],[24,4],[72,20]]){
  c.player={...newPlayer(.03,area),vy:-speed,fallPeak:1e7,fallArea:area};land(dt);
  assert.equal(c.player.hp,20-damage,`speed ${speed} at ${fps} FPS in ${area?'arena':'world'}`);
 }
 c.player={...newPlayer(.5,area),vy:-72,fallPeak:1e7,fallArea:area};
 a.applyHitKnockback(c.player,1,0,'jab');assert.equal(c.player.vy,2.2,'real friend hit cancels downward velocity');
 a.updateVertical(dt);assert.equal(c.player.fallPeak,1e7,'mace peak survives rescue; it does not determine landing damage');land(dt);
 assert.equal(c.player.hp,20,'near-ground friend rescue prevents fall damage');
 for(let i=0;i<10;i++)a.updateVertical(dt);assert.equal(c.player.hp,20,'no delayed charge from old fall');
 // A rescue high up is not permanent immunity: accelerating again is dangerous.
 c.player={...newPlayer(20,area),vy:-72,fallPeak:1e7,fallArea:area};a.applyHitKnockback(c.player,1,0,'jab');land(dt);
 assert.equal(c.player.hp,0,'fall after an early rescue builds fresh impact damage');
 c.player={...newPlayer(.5,area),vy:-72,fallPeak:1e7,fallArea:area,gliding:true};land(dt);
 assert.equal(c.player.hp,20,'glider slows a huge fall before landing');
 c.player={...newPlayer(.03,area),vy:-72,fallPeak:1e7,fallArea:area,padSafeFall:true};land(dt);
 assert.equal(c.player.hp,20,'launch-pad safety remains');
}
console.log('PASS: speed-calibrated damage tiers, real rescue knockback after huge falls, renewed acceleration, same-height fast/slow impacts at 30/60/120/144 FPS in world and arena, single charges, glider / pad safety and six-direction web cushioning.');

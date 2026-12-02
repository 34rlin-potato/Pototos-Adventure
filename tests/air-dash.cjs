const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const core=html.slice(html.indexOf('const arena={'),html.indexOf("const canvas=document.querySelector('#game')"));
const collision=html.slice(html.indexOf('function collides('),html.indexOf('function wouldOverlapEnemy('));
const movement=html.slice(html.indexOf('function move('),html.indexOf('const COMBAT='));
const dash=html.slice(html.indexOf('function startPlayerDash('),html.indexOf('function update(dt,elapsed=dt)'));
const start=html.indexOf('player.dashCD=Math.max(0,player.dashCD-dt);',html.indexOf('function update(dt,elapsed=dt)'));
const end=html.indexOf('updateVertical(dt);',start)+'updateVertical(dt);'.length;
let slow=1,bursts=[];
const c={updatePotatoTraversal:()=>{},Math,performance,console,player:{},keys:{},yaw:0,cameraMode:'third',started:true,paused:false,won:false,room:null,arenaState:{stage:'fight',motionTime:0},arenaCreatures:[],arenaMeatDrops:[],stuckArrows:[],cobwebs:[],WALK_SPEED:4.2,
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),norm:v=>{const n=Math.hypot(...v)||1;return v.map(x=>x/n)},guestWorld:()=>false,cobwebSpeed:()=>slow,burst:(...args)=>bursts.push(args),jumpDust:()=>{},wouldOverlapEnemy:()=>false,webArea:()=> 'arena',smoothTurn:(a,b)=>b,updateHitKnockback:()=>{},swimSpeed:()=>3.2};
vm.createContext(c);vm.runInContext(core+collision+movement+dash+';function frame(dt){'+html.slice(start,end)+'};globalThis.api={arena,arenaObstacles,ARENA_ACTOR_RADIUS,arenaSolidAt,arenaVertical,startPlayerDash,frame};',c);const a=c.api;
c.updateVertical=dt=>a.arenaVertical(c.player,dt);
function reset(extra={}){c.keys={};c.yaw=0;slow=1;c.player={area:a.arena,x:300,y:4,z:-25,angle:0,vx:0,vz:0,vy:5,grounded:false,pvpStun:0,dash:0,dashCD:0,bowCD:0,sprint:false,shield:false,swimming:false,jumpBuffer:0,cameraLift:4,...extra};}
// The actual update loop gives full horizontal impulse on the first airborne frame.
reset();c.keys={w:true,dash:true};a.frame(.02);assert.equal(c.player.vz,-15);assert(Math.abs(c.player.z+25.3)<1e-8);assert(c.player.y>4);assert.equal(c.player.vy,4.6);assert.equal(c.player.dashCD,.3);
assert(!a.startPlayerDash(),'shared cooldown stops immediate repeat');assert.equal(bursts.at(-1)[1],4.3,'air burst is emitted at the player height');
// Releasing movement during a dash keeps the captured direction and does not brake it.
c.keys={};a.frame(.02);assert.equal(c.player.vz,-15);assert(Math.abs(c.player.z+25.6)<1e-8);
// No movement input still dashes forward in the camera direction, in either view.
for(const mode of ['first','third']){reset({vy:-3});c.cameraMode=mode;c.yaw=Math.PI/2;assert(a.startPlayerDash());assert.equal(c.player.vy,-3);assert.equal(c.player.vx,-15);a.frame(.02);assert(Math.abs(c.player.x-299.7)<1e-8);assert(c.player.vy< -3);}
// Diagonal air dashes have the same speed, and landing does not bypass the cooldown.
reset();c.keys={w:true,d:true};assert(a.startPlayerDash());assert(Math.abs(Math.hypot(c.player.vx,c.player.vz)-15)<1e-8);c.player.grounded=true;assert(!a.startPlayerDash());
for(const extra of [{swimming:true},{shield:true},{climbing:{}},{pvpStun:.5},{dashCD:.2}]){reset(extra);assert(!a.startPlayerDash(),'respects '+Object.keys(extra));}
// Dashes continue to use real arena collision and cobweb slowing.
const wall=a.arenaObstacles.find(b=>b.kind==='wall');reset({x:wall.x,y:0,z:wall.z-wall.d-a.ARENA_ACTOR_RADIUS-.1,vy:0,grounded:true});c.yaw=Math.PI;assert(a.startPlayerDash());for(let i=0;i<8;i++)a.frame(.02);assert(!a.arenaSolidAt(c.player.x,c.player.y,c.player.z));assert(c.player.z<wall.z-wall.d-a.ARENA_ACTOR_RADIUS+.001);
reset();slow=.25;c.keys={w:true,dash:true};a.frame(.02);assert(Math.abs(c.player.z+25.075)<1e-8,'web still removes 75 percent of dash movement');
// The real cooldown expires in the air, permitting another dash before landing.
reset({y:20,vy:0});c.keys={w:true,dash:true};const before=bursts.length;
for(let i=0;i<17;i++)a.frame(.02);
assert(bursts.length>=before+2,'second dash starts after 0.3 seconds');assert(!c.player.grounded);assert(c.player.y<20,'repeated dashes do not reset vertical fall');
console.log('PASS: immediate full-speed air dash in the real movement loop, captured direction, no-input camera dash in both views, unchanged vertical momentum, shared cooldown, walls and web slowing.');

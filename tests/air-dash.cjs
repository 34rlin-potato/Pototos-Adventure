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
// The current shared controls never invoke the old instant dash, including in midair.
for(const mode of ['first','third']){reset();c.cameraMode=mode;c.keys={w:true,dash:true};assert(!a.startPlayerDash());a.frame(.02);assert(Math.abs(c.player.vz)<7.6);assert.equal(c.player.dashCD,0);assert.equal(bursts.length,0);assert(c.player.vy<5,'vertical momentum continues');}
reset();c.keys={w:true};a.frame(.02);const walking=Math.abs(c.player.vz);reset({sprint:true});c.keys={w:true,singleSprint:true};a.frame(.02);assert(Math.abs(c.player.vz)>walking,'sprint drives the real movement loop');assert(Math.abs(c.player.vz)<7.6,'sprint accelerates rather than instantly dashing');
const wall=a.arenaObstacles.find(b=>b.kind==='wall');reset({x:wall.x,y:0,z:wall.z-wall.d-a.ARENA_ACTOR_RADIUS-.1,vy:0,grounded:true,sprint:true});c.yaw=Math.PI;c.keys={w:true};for(let i=0;i<12;i++)a.frame(.02);assert(!a.arenaSolidAt(c.player.x,c.player.y,c.player.z));assert(c.player.z<wall.z-wall.d-a.ARENA_ACTOR_RADIUS+.001);
reset({sprint:true});c.keys={w:true};a.frame(.02);const dry=Math.abs(c.player.z+25);reset({sprint:true});slow=.25;c.keys={w:true};a.frame(.02);assert(Math.abs(Math.abs(c.player.z+25)/dry-.25)<1e-8,'web still slows shared sprint');
console.log('PASS: shared sprint in the real arena movement loop, gradual acceleration, no legacy air dashes, preserved vertical momentum, solid walls and web slowing.');

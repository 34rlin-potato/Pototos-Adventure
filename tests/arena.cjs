const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),{performance}=require('perf_hooks');
const html=fs.readFileSync(require('path').join(__dirname,'../dist/index.html'),'utf8'),core=html.slice(html.indexOf('const arena={'),html.indexOf("const canvas=document.querySelector('#game')"));
const arrows=html.slice(html.indexOf('const stuckArrows=[];'),html.indexOf('function arrowStep('));
const placement=html.slice(html.indexOf('function clearWebPlacement('),html.indexOf('function cobwebAim()'));
const ctx={Math,performance,console,COBWEB_RADIUS:1.05,COBWEB_PLACE_RANGE:6,keys:{},player:{},room:null,arenaState:{motionTime:0},time:0,cobwebs:[],arenaCreatures:[],arenaMeatDrops:[],guestWorld:()=>false,cobwebSpeed:()=>1,burst:()=>{},jumpDust:()=>{},won:false,norm:v=>{const d=Math.hypot(...v)||1;return v.map(n=>n/d)},webArea:()=> 'arena',collides:()=>false,supportHeight:()=>0};vm.createContext(ctx);
vm.runInContext(core+arrows+placement+`;globalThis.api={arena,arenaObstacles,arenaLadders,arenaJumpPads,arenaTerrainHeight,arenaVertical,arenaBotRouteMove,planArenaBotRoute,buildArenaNavigation,arenaSolidAt,arenaWebTarget,clearWebPlacement,arenaWebSurface,arenaArrowImpact,updateArenaMotion,stuckArrows};`,ctx);const a=ctx.api;
assert.equal(a.arenaLadders.length,4);assert(a.arenaObstacles.length>=45&&a.arenaObstacles.length<=55,'arena has substantially less cover');assert.equal(a.arenaObstacles.filter(x=>x.motion).length,3);
let max=0,asym=0;for(let x=269;x<332;x+=2)for(let z=-30;z<32;z+=2){const h=a.arenaTerrainHeight(x,z);max=Math.max(max,h);asym+=Math.abs(h-a.arenaTerrainHeight(600-x,-z));assert(Number.isFinite(h)&&h>=0);}assert(max>1.5);assert(asym>10);assert.equal(a.arenaTerrainHeight(300,-39),0);
for(const l of a.arenaLadders){const b={area:a.arena,x:l.x,z:l.z,y:a.arenaTerrainHeight(l.x,l.z),grounded:true,navLadder:l};for(let t=0;t<250&&b.y<l.top;t++)a.arenaVertical(b,.02);assert.equal(b.y,l.top);assert.equal(b.climbing,null);}
const pad=a.arenaJumpPads[0];assert.equal(a.arenaWebSurface(pad.x,a.arenaTerrainHeight(pad.x,pad.z),pad.z),null);
const wall=a.arenaObstacles[0];const actor={area:a.arena,x:wall.x,y:0,z:wall.z-3.6};const eye=[wall.x,1,wall.z-3.6];ctx.player=actor;
let web=a.arenaWebTarget(eye,[0,0,1],6);assert(web,'wall accepts web');assert(a.clearWebPlacement(web.x,web.y,web.z,actor));
const ladder=a.arenaLadders[0];ctx.player={area:a.arena,x:ladder.x,y:1,z:ladder.z-3};web=a.arenaWebTarget([ladder.x,2,ladder.z-3],[0,0,1],6);assert(web,'ladder accepts web');assert(a.clearWebPlacement(web.x,web.y,web.z,ctx.player));
assert(a.arenaArrowImpact([wall.x,1,wall.z-3],[wall.x,1,wall.z+3]),'fast arrow blocked by wall');assert(a.arenaArrowImpact([300,3,-30],[300,-1,-30]),'arrow hits ground');
const moving=a.arenaObstacles.find(b=>b.motion);ctx.player={area:a.arena,x:moving.x,z:moving.z,y:moving.top,grounded:true};const old=moving.x;ctx.cobwebs=[{area:'arena',anchor:moving.id,x:moving.x,y:moving.top,z:moving.z}];a.updateArenaMotion(.03);assert(Math.abs(ctx.player.x-moving.x)<.001);assert(Math.abs(ctx.cobwebs[0].x-moving.x)<.001);assert.notEqual(moving.x,old);
const graph=a.buildArenaNavigation();console.log('nodes',graph.length,'edges',graph.reduce((n,a)=>n+a.edges.length,0));
function simulate(goal){
 const b={area:a.arena,x:300,z:-31,y:0,vy:0,vx:0,vz:0,grounded:true,pvpStun:0,jumpBuffer:0,sensed:goal};ctx.player=goal;
 const route=a.planArenaBotRoute(b,goal);assert(route.length,'route to '+JSON.stringify(goal));
 for(let t=0;t<120*50;t++){
   const dir=a.arenaBotRouteMove(b,.02);if(dir){b.vx+=(dir[0]*5.8-b.vx)*(1-Math.exp(-14*.02));b.vz+=(dir[1]*5.8-b.vz)*(1-Math.exp(-14*.02));}
   else{const dx=goal.x-b.x,dz=goal.z-b.z,d=Math.hypot(dx,dz)||1;b.vx=dx/d*5.2;b.vz=dz/d*5.2;}
   if(!b.climbing){if(!a.arenaSolidAt(b.x+b.vx*.02,b.y,b.z))b.x+=b.vx*.02;if(!a.arenaSolidAt(b.x,b.y,b.z+b.vz*.02))b.z+=b.vz*.02;}
   a.arenaVertical(b,.02);
   if(Math.hypot(b.x-goal.x,b.z-goal.z)<1.2&&Math.abs(b.y-goal.y)<.4){console.log('Reached',goal,'in',t*.02,'seconds');return;}
 }
 console.log('STUCK',b.x,b.y,b.z,b.navPath?.slice(0,3).map(x=>({kind:x.kind,n:x.node})));assert.fail('bot did not reach platform');
}
for(const l of a.arenaLadders)simulate({x:l.box.x,y:l.top,z:l.box.z});
const steps=a.arenaObstacles.filter(b=>b.route==='west').sort((a,b)=>a.top-b.top);simulate({x:steps[4].x,y:steps[4].top,z:steps[4].z});
console.log('PASS: asymmetric layout, 4 ladders, moving platform carry and webs, varied terrain, wall/ladder webs, pad protection, arrow impact, bot platform routes and movement.');

// Both clients reconstruct the same layout and platform phase.
const other={...ctx,player:{},room:null,arenaState:{motionTime:0},cobwebs:[]};vm.createContext(other);
vm.runInContext(core+arrows+`;globalThis.api={arenaObstacles,updateArenaMotion};`,other);
ctx.arenaState.motionTime=10;other.arenaState.motionTime=10;
a.updateArenaMotion(.02);other.api.updateArenaMotion(.02);
for(let i=0;i<a.arenaObstacles.length;i++){assert.equal(a.arenaObstacles[i].x,other.api.arenaObstacles[i].x);assert.equal(a.arenaObstacles[i].z,other.api.arenaObstacles[i].z);}
// Charged arrows use a real ballistic solution and consume exactly one arrow.
const release=html.slice(html.indexOf('function releaseBow(button){'),html.indexOf('const stuckArrows=[];'));
function shot(power){
 const c={recordPotatoShot:()=>{},arenaMode:()=>false,arenaFighting:()=>true,player:{x:300,y:0,z:-30,shield:false,bowDraw:{slot:0,id:'bow',button:0}},inventory:[{id:'bow'}],selectedSlot:0,started:true,paused:false,won:false,itemCount:()=>10,itemKind:id=>id,ITEMS:{bow:{speed:41,damage:1}},bowPower:()=>power,aimTarget:()=>[300,2,-6],yaw:Math.PI,ARROW_GRAVITY:8,arrows:[],nextProjectileId:0,norm:ctx.norm,Math,removeItem:()=>{c.used=(c.used||0)+1;return true}};
 vm.createContext(c);vm.runInContext(html.slice(html.indexOf('function projectileMomentum('),html.indexOf('function holdingCobweb('))+release+';releaseBow(0);',c);assert.equal(c.used,1);return c.arrows[0];
}
const full=shot(1),weak=shot(.1);assert(Math.hypot(full.vx,full.vy,full.vz)>Math.hypot(weak.vx,weak.vy,weak.vz)*2);
const flight=(-6-full.z)/full.vz;assert(Math.abs(full.y+full.vy*flight-4*flight*flight-2)<1e-6);
for(const m of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
console.log('PASS: synchronized moving platforms, charged arrow trajectory / ammunition, full inline-script syntax.');

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8'),slice=(a,b)=>html.slice(html.indexOf(a),html.indexOf(b,html.indexOf(a)));
let defeats=0;
const c={launcherCave:{},stepSkyFlight:()=>false,inLauncherInterior:()=>false,frontierSkyNear:()=>[],skyRockSolid:()=>false,skyTopHeight:p=>p.y,skyContains:()=>true,expeditionBoxes:()=>[],expeditionAt:()=>null,expeditionInteraction:()=>false,expeditionPrompt:()=>'',mountainBoxes:()=>[],Math,performance,console,player:{},room:null,won:false,keys:{},arena:{},well:{radius:2},villageBuildings:[],trees:[],WORLD_EDGE:160,SEA_LEVEL:.12,FLOAT_DEPTH:.61,COBWEB_RADIUS:1.05,ARENA_ACTOR_HEIGHT:1.55,cobwebs:[],
 surfaceHeight:()=>2.1,terrainHeight:()=>2.1,rockHeight:()=>2.1,platformSurface:()=>-Infinity,houseAt:()=>null,wellDistance:()=>Infinity,inOcean:()=>false,inPond:()=>false,potatoMantleStep:()=>false,currentRoomArea:()=> 'world',jumpDust:()=>{},discover:()=>{},updateHUD:()=>{},burst:()=>{},toast:()=>{},deferMaceFallDamage:()=>false,arenaMode:()=>false,finish:()=>defeats++,
 clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),smoothEdge:(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}};
c.terrainHeight=(x,z)=>c.rockHeight(x,z);
vm.createContext(c);
// Load the real cave coordinates and exterior/entrance rules, instead of hiding caves in the fixture.
vm.runInContext(slice('const waterfallCave=','const moonGrove=')+slice('function walkCaveAt(','function visibleCave(')+slice('// Optional exploration content','function drawVillageFriend(')+slice('function supportHeight(','function swimSpeed(')+slice('function cobwebSpeed(','function giveCobweb(')+slice('function cobwebStepScale(','function arenaVertical(')+slice('function fallDamageForDrop(','function pearlActor(')+slice('function updateVerticalPhysics(','function inPond(')+`;for(const cave of walkCaves){cave.entry=[cave.cx,cave.cz-13];cave.entryHeight=surfaceHeight(cave.cx,cave.cz-13);}globalThis.api={SKY_ISLANDS,SKY_STONES,waterfallCave,explorationBoxes,explorationFloor,explorationSolid,explorationVerticalContact,supportHeight,walkCaveAt,exteriorHeight,updateVertical,resetExploration};`,c);
const a=c.api;a.resetExploration();
function player(p,extra={}){c.player={...p,area:null,caveLayer:null,grounded:true,swimming:false,vy:0,vx:0,vz:0,landing:0,jumpBuffer:0,cameraLift:p.y,fallPeak:p.y,hp:20,maxHP:20,...extra};return c.player;}
// Reproduce the reported location: the third island lies over the Veilfall cave footprint.
const third=a.SKY_ISLANDS[2];assert.equal(a.walkCaveAt(third.x,third.z),a.waterfallCave);player(third);assert.equal(a.supportHeight(third.x,third.z),third.y,'third island support must not be replaced by the cave exterior');
const platforms=[...a.SKY_ISLANDS,...a.SKY_STONES];
for(const p of platforms){
 for(const dt of [1/144,1/60,.035]){
  // Stand still, including both upper islands above the real cave footprint.
  player(p);for(let frame=0;frame<120;frame++)a.updateVertical(dt);assert(Math.abs(c.player.y-p.y)<1e-8,'standing on platform '+JSON.stringify(p));assert(c.player.grounded);
  // Land from above at high downward speed; crossing a slab in a single frame must still land.
  const defeatsBefore=defeats;player({...p,y:p.y+.15},{grounded:false,vy:-60,fallPeak:p.y+.15});for(let frame=0;frame<80&&!c.player.grounded;frame++)a.updateVertical(dt);assert(c.player.grounded);assert.equal(c.player.y,p.y,'fast landing '+p.x+','+p.z);assert(!a.explorationSolid(c.player.x,c.player.y,c.player.z));assert.equal(c.player.hp,0,'fast impact is lethal even just above a platform');assert.equal(defeats,defeatsBefore+1,'fast landing ends the round once');
 }
 // The landing footprint must match the body radius used for side collisions.
 for(const [dx,dz] of [[p.w+.32,0],[-p.w-.32,0],[0,p.d+.32],[0,-p.d-.32]]){
  const x=p.x+dx,z=p.z+dz;if(a.explorationSolid(x,p.y,z))continue;player({x,y:p.y+.05,z},{grounded:false,vy:-6});a.updateVertical(.035);assert.equal(c.player.y,p.y,'edge landing '+p.x+','+p.z+' offset '+dx+','+dz);assert(c.player.grounded);assert(!a.explorationSolid(x,c.player.y,z),'edge standing collision '+JSON.stringify({p,x,y:c.player.y,z}));
 }
}
// Falling beside a platform still falls; the terrain beneath it never warps you upward.
player({x:third.x,y:2.1,z:third.z});assert.equal(a.supportHeight(third.x,third.z),a.exteriorHeight(third.x,third.z));
player({x:third.x+third.w+.5,y:third.y+.05,z:third.z},{grounded:false,vy:-6});a.updateVertical(.035);assert(c.player.y<third.y&&!c.player.grounded);
// Cave interior rules remain in force below the sky islands.
player({x:third.x,y:-6.4,z:third.z},{caveLayer:a.waterfallCave});const oldRock=c.rockHeight;c.rockHeight=()=>-6.4;assert.equal(a.supportHeight(third.x,third.z),-6.4);c.rockHeight=oldRock;
// A head approaching from below is stopped, including a body-width edge overlap.
for(const offset of [third.w*.8,third.w+.32]){player({x:third.x+offset,y:third.y-2.45,z:third.z},{grounded:false,vy:7.5});a.updateVertical(.035);assert(c.player.y+1.55<=third.y-.84+.001,'solid underside at offset '+offset);assert.equal(c.player.vy,0);}
console.log('PASS: real Veilfall footprint reproduces third-island regression; all 19 sky surfaces hold standing players, fast falls and body-width edge landings at 144/60/29 FPS; undersides, nearby misses, cave interiors and ground beneath remain correct.');
if(require.main!==module)module.exports={context:c,api:a,html};

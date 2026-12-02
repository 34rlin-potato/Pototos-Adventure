const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const nodes=new Map();
function node(id){if(!nodes.has(id)){const classes=new Set(['hidden']);nodes.set(id,{style:{},textContent:'',disabled:false,attrs:{},classList:{add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)},setAttribute(k,v){this.attrs[k]=v},focus(){this.focused=true}});}return nodes.get(id);}
let bodies=[],glints=[],menu=false,rematches=0,events=[];
const c={potatoXP:()=>{},handleSquadEnding:()=>false,recordPotatoResult:()=>{},Math,performance,endingScene:null,player:{},inventory:[],selectedSlot:0,room:null,arenaState:{round:1,stage:'fight'},started:true,paused:false,won:false,cameraMode:'first',cameraNearHero:true,inventoryOpen:false,journalOpen:false,activeShop:null,sleep:null,conversationLook:true,
 clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),smoothEdge:(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t)},
 document:{querySelector:node,pointerLockElement:null,exitPointerLock:()=>{}},canvas:{},clearInput:()=>{c.player.vx=c.player.vz=0},arenaMode:()=>c.room?.mode==='arena',supportHeight:()=>0,cameraCollisionBoxes:()=>[],clipCameraSegment:(_,eye)=>eye,
 hero:(p,gear)=>bodies.push({pose:p.defeatPose,scale:p.defeatScale,gear}),draw:(...args)=>glints.push(args),sphere:'sphere',showTitleMenu:()=>{menu=true;c.started=false},
 resetArenaPlayer:()=>{c.api.clearEnding();rematches++;c.won=false},lockGame:()=>{},tryArenaRematch:()=>{},roomEvent:(...args)=>events.push(args)};
vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const ENDING_TIMING='),html.indexOf('function updateWorldCombat('))+';globalThis.api={finish,beginEnding,clearEnding,updateEnding,drawEndingActors,endingCameraPose,returnFromEnding};',c);const a=c.api;
function reset(win=false,air=false,online=false){
 a.clearEnding();nodes.clear();bodies=[];glints=[];events=[];c.started=true;c.won=false;c.paused=true;c.cameraMode='first';c.inventoryOpen=true;c.selectedSlot=6;
 c.inventory=Array(41).fill(null);c.inventory[6]={id:'mace',count:1};c.player={x:300,y:air?9:0,z:0,vy:air?-8:0,vx:5,vz:4,grounded:!air,angle:0,hp:win?5:0,maxHP:5,walkPhase:0,area:{},caveLayer:null};
 const ai={x:302,y:air?9:0,z:0,angle:Math.PI,vy:0,hp:0,maxHP:5,grounded:!air,kit:Array(41).fill(null)};ai.kit[0]={id:'sword',count:1};
 c.room=win||online?{mode:'arena',seat:'host',bot:!online,ai,peer:ai,latestPose:ai,gear:ai.kit}:null;c.arenaState={round:1,stage:win||online?'finished':'fight'};
 a.finish(win);
}
reset(false);assert(c.won);assert(!c.paused);assert.equal(c.cameraMode,'third');assert(c.player.endingHidden);assert(node('#end').classList.contains('hidden'));assert.equal(node('#endingFade').style.opacity,'0');assert(node('#restart').disabled);
for(let i=0;i<8;i++)a.updateEnding(.1);a.drawEndingActors();assert.equal(bodies.at(-1).pose,1);assert.equal(bodies.at(-1).scale,1);assert(node('#end').classList.contains('hidden'),'result waits for animation');
for(let i=0;i<5;i++)a.updateEnding(.1);a.drawEndingActors();assert(c.endingScene.vanish>0);assert(bodies.at(-1).scale<1);assert(glints.length>0);
for(let i=0;i<5;i++)a.updateEnding(.1);assert.equal(c.endingScene.phase,'fade');assert(Number(node('#endingFade').style.opacity)>0);assert(node('#end').classList.contains('hidden'));
for(let i=0;i<9;i++)a.updateEnding(.1);assert.equal(c.endingScene.phase,'result');assert.equal(node('#endingFade').style.opacity,'1');assert(!node('#end').classList.contains('hidden'));assert.equal(node('#endtitle').textContent,'You Lose');assert(!node('#restart').disabled);assert(node('#restart').focused);
const same=c.endingScene;a.finish(true);assert.equal(c.endingScene,same,'duplicate result cannot restart the ending');
a.clearEnding();assert.equal(c.endingScene,null);assert.equal(c.cameraMode,'first');assert(!c.player.endingHidden);assert(node('#endingFade').classList.contains('hidden'));assert(!node('#gameHud').classList.contains('hidden'));
reset(true,true);assert(!c.player.endingHidden);assert(c.room.ai.endingHidden);assert.equal(c.endingScene.equipment[0].id,'sword');c.room.ai.kit[0].id='bow';assert.equal(c.endingScene.equipment[0].id,'sword','ending preserves equipment snapshot');
for(let i=0;i<10;i++)a.updateEnding(.1);assert(c.endingScene.actor.y<9);assert.equal(c.endingScene.vanish,0,'airborne body lands before disappearing');
for(let i=0;i<50;i++)a.updateEnding(.1);assert.equal(c.endingScene.phase,'result');assert.equal(node('#endtitle').textContent,'You Win!');
const pose=a.endingCameraPose();assert([...pose.eye,...pose.target].every(Number.isFinite));assert(Math.hypot(...pose.eye.map((v,i)=>v-pose.target[i]))>4);
// Real rematch handler keeps the result visible while the online peer decides.
vm.runInContext(html.slice(html.indexOf("document.querySelector('#endMenu').onclick="),html.indexOf('function ensureBoss(')),c);
const restart=node('#restart').onclick;
reset(true,false,true);for(let i=0;i<30;i++)a.updateEnding(.1);restart();assert(c.arenaState.hostReady);assert.equal(c.endingScene.phase,'result');assert(!node('#end').classList.contains('hidden'));assert.equal(node('#restart').textContent,'Waiting for opponent…');assert(node('#restart').disabled);
// Practice rematch clears the movie and restores the saved first-person preference.
reset(true);for(let i=0;i<30;i++)a.updateEnding(.1);restart();assert.equal(rematches,1);assert.equal(c.endingScene,null);assert.equal(c.cameraMode,'first');
reset(false);a.returnFromEnding();assert(menu);assert.equal(c.endingScene,null);assert(node('#start').focused);
reset(false,true);a.updateEnding(3);assert.equal(c.endingScene.phase,'result','ending uses real elapsed time even after a slow frame');
reset(true);a.clearEnding();c.won=false;c.room.mode='adventure';a.finish(true);assert.equal(c.endingScene.actor,null,'co-op quest victory never knocks down the teammate');
assert(html.includes('updateEnding(elapsed);'),'movie clock runs even with won=true');assert(html.includes('drawEndingActors();'),'render loop draws the defeated body');
console.log('PASS: fall, landing, disappearance, sparkle and black-fade order; delayed win/loss menu; first-person cutaway and restore; duplicate guards, equipment snapshot, online waiting, rematch and title-menu cleanup.');

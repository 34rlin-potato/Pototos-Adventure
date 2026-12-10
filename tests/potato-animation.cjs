const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const code=html.slice(html.indexOf('const potatoVisualStates='),html.indexOf('const gable='));
let now=1,draws=[];
const p={x:0,y:0,z:0,angle:0,walkBlend:0,walkPhase:0,grounded:true,vy:0,vx:0,vz:0,hp:5,maxHP:5,inv:0,swing:0,shieldPose:0,landing:0,pvpStun:0,dash:0,parryAnimation:0,epoch:1};
const c={worldTime:0,Math,WeakMap,performance:{now:()=>now*1000},clamp:(v,a,b)=>Math.max(a,Math.min(b,v)),time:1,paused:false,player:p,room:null,boss:null,enemies:[],sleep:null,gems:[],inventory:[],selectedSlot:0,armorNames:['helmet','chest','legs','boots'],ITEMS:{helmet:{armor:36},chest:{armor:37},legs:{armor:38},boots:{armor:39}},itemKind:id=>id,OFFHAND:40,currentRoomArea:()=> 'world',webArea:()=> 'world',arenaFighting:()=>false,combatPartner:()=>null,inVillage:()=>false,biomeAt:()=>null,froststone:{},inPond:()=>false,inOcean:()=>false,SEA_LEVEL:0,FLOAT_DEPTH:.8,underwaterView:false,HERO_SURFACE:16,brown:[.66,.43,.23],sphere:'sphere',cube:'cube',draw:(...a)=>draws.push(a),smoothEdge:(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},parryMotion:()=>0,bowPower:()=>0};vm.createContext(c);vm.runInContext(html.slice(html.indexOf('const COMBAT='),html.indexOf('function validArrowDamage('))+code+';globalThis.api={hero,potatoPoseTargets,potatoVisualPose};',c);const a=c.api;
const base=a.potatoPoseTargets(p,{});assert(Object.values(base).every(Number.isFinite));assert(base.smile>.5);
// Gliding must not become the wide-eyed falling pose, even during dives and air dashes.
for(const vy of [-50,-8,0,15]){const pose=a.potatoPoseTargets({...p,grounded:false,gliding:true,vy},{});assert.equal(pose.fall,0);assert.equal(pose.jump,0);}
for(const vy of [-50,-8,0,15]){draws=[];a.hero({...p,gliding:true,grounded:false,vy,dash:.2},[],0);const eyes=draws.filter(d=>d[0]==='sphere'&&d[4]===.075&&d[6]===.029);assert.equal(eyes.length,2);for(const eye of eyes)assert(eye[5]<=.101&&eye[5]>0,'round eyes with bounded blink');}
assert(a.potatoPoseTargets({...p,grounded:false,vy:7.5},{}).jump>.9);
assert(a.potatoPoseTargets({...p,grounded:false,vy:-10},{}).fall>.9);
assert.equal(a.potatoPoseTargets({...p,dash:.2},{}).dash,1);
assert(a.potatoPoseTargets({...p,hp:1},{}).smile<base.smile);
assert(a.potatoPoseTargets({...p,swimming:true},{underwater:true}).open>.35);
assert(a.potatoPoseTargets(p,{cozy:true}).happy>0);
assert(a.potatoPoseTargets(p,{curious:true}).curious>0);
a.potatoVisualPose(p,{},now);p.hp=4;now+=.02;assert(a.potatoVisualPose(p,{},now).hurt>0);p.hp=5;now+=.05;assert(a.potatoVisualPose(p,{},now).happy>0);
for(const pose of [{}, {grounded:false,vy:7.5},{grounded:false,vy:-10},{dash:.25},{inv:.5,hp:4},{landing:1},{swimming:true,y:-2},{pvpStun:.8},...[0,1,2].map(climbSlipStyle=>({climbing:true,climbSlip:.17,climbSlipStyle,climbPhase:1.7}))]){
 const actor={...p,...pose};draws=[];now+=.05;a.hero(actor,[],0);
 assert(draws.length>15,'hero stays visible, including while hurt');
 const hands=draws.filter(d=>Array.isArray(d[7])&&d[7].join(',')==='0.82,0.63,0.41');assert.equal(hands.length,2);for(const h of hands){assert.equal(h[0],'sphere');assert.equal(h[4],h[5]);assert.equal(h[5],h[6]);}
 const body=draws.find(d=>d[0]==='sphere'&&d[4]===.55&&d[5]===.73&&d[6]===.43);
 assert(body,'original body dimensions');assert.deepEqual(Array.from(body[7]),[.76,.56,.34]);
 for(const d of draws)for(const v of d.slice(1,7))assert(Number.isFinite(v),'finite rendered geometry');
 assert(draws.some(d=>d[0]==='cube'&&d[4]===.5&&d[5]===.075&&d[6]===.43),'belt preserved');
}
// Hand, sword guard and shield grip stay aligned through the new poses.
const equipment=[];equipment[0]={id:'sword'};equipment[40]={id:'shield'};
for(const pose of [{grounded:false,vy:7},{grounded:false,vy:-9},{dash:.2},{shieldPose:1},{swing:.3,attackType:'sweep'},{swing:.12,attackType:'jab',sprintStrike:true}]){
 draws=[];a.hero({...p,...pose},equipment,0);
 const hand=draws.find(d=>d[0]==='sphere'&&d[4]===.16&&d[5]===.16&&d[6]===.16);
 const guard=draws.find(d=>d[0]==='cube'&&d[4]===.23&&d[5]===.08&&d[6]===.06);
 assert(Math.abs(Math.hypot(...hand.slice(1,4).map((v,i)=>v-guard[i+1]))-.17)<1e-6);
 const shieldHand=draws.find(d=>d[0]==='sphere'&&d[4]===.15&&d[5]===.15&&d[6]===.15);
 const grip=draws.find(d=>d[0]==='cube'&&d[4]===.18&&d[5]===.055&&d[6]===.04);
 assert(Math.abs(Math.hypot(...shieldHand.slice(1,4).map((v,i)=>v-grip[i+1]))-.08)<1e-6);
}
// A running strike has its own body lean and sword-hand motion.
draws=[];a.hero({...p,swing:.08,attackType:'jab',sprintStrike:false},equipment,0);const normalStrike=JSON.stringify(draws);
draws=[];a.hero({...p,swing:.12,attackType:'jab',sprintStrike:true},equipment,0);assert.notEqual(JSON.stringify(draws),normalStrike,'sprint strike is a distinct animation');
// The held mace has its own head, shaft and heavy swing, without changing the potato body.
const maceGear=[];maceGear[0]={id:'mace'};
draws=[];a.hero({...p,swing:.19,attackType:'mace'},maceGear,0);
assert(draws.some(d=>d[0]==='cube'&&d[4]===.24&&d[5]===.16&&d[6]===.19),'mace head is visible');
for(const d of draws)for(const value of d.slice(1,7))assert(Number.isFinite(value));
// Remote bot poses are replaced, but their expression blend must survive that replacement.
c.room={peer:{...p,epoch:2}};a.potatoVisualPose(c.room.peer,{},now);c.room.peer={...p,hp:3,epoch:2};now+=.05;assert(a.potatoVisualPose(c.room.peer,{},now).hurt>0);
// The room relay preserves optional visual fields and the egg appearance.
const server=fs.readFileSync(require('node:path').join(__dirname,'../server/rooms.mjs'),'utf8');const valid=server.slice(server.indexOf('function validPose('),server.indexOf('function validCandidates('));
const relay={};vm.createContext(relay);vm.runInContext(valid+';globalThis.validPose=validPose;',relay);
const clean=relay.validPose({x:0,y:0,z:0,angle:0,walkPhase:0,walkBlend:0,shieldPose:0,swing:0,vx:0,vy:0,vz:0,inv:.5,landing:.8,climbing:true,weapon:'spawnEgg',sprintStrike:true});assert(clean);assert.equal(clean.inv,.5);assert.equal(clean.landing,.8);assert(clean.climbing);assert.equal(clean.weapon,'spawnEgg');assert.equal(clean.sprintStrike,true);
console.log('PASS: contextual expressions, jump/fall/dash/hurt/landing poses, smooth remote state, unchanged body/belt/colors, visible hurt reaction, finite render geometry and relay visual fields.');

// Defeat poses rotate and shrink the same connected body, then remove it completely.
for(const scale of [1,.5]){
 draws=[];a.hero({...p,endingActor:true,defeatPose:1,defeatScale:scale,walkBlend:0,swing:0,inv:0},equipment,0);
 const body=draws.find(d=>d[0]==='sphere'&&Math.abs(d[4]-.55*scale)<1e-8&&Math.abs(d[5]-.73*scale)<1e-8);
 assert(body&&body[12]>1.4,'body lies down');assert(body[2]<.6,'body settles toward the floor');
 for(const d of draws)for(const v of d.slice(1,7))assert(Number.isFinite(v));
}
draws=[];a.hero({...p,defeatScale:0},equipment,0);assert.equal(draws.length,0,'defeated body disappears');
draws=[];a.hero({...p,endingHidden:true},equipment,0);assert.equal(draws.length,0,'no duplicate standing body behind the fall');

// Empty hands show a compact fist and an extending punch, with no sword trail.
draws=[];a.hero({...p,swing:0},[],0);const resting=draws.find(d=>d[0]==='sphere'&&d[4]===.16&&d[5]===.16&&d[6]===.16);
draws=[];a.hero({...p,swing:.14,attackType:'punch'},[],0);
const fist=draws.find(d=>d[0]==='sphere'&&d[4]===.16&&d[5]===.16&&d[6]===.16);
assert(fist[3]>resting[3]+.5,'third-person fist extends forward');
assert.equal(draws.filter(d=>Array.isArray(d[7])&&d[7].join(',')==='0.82,0.63,0.41').length,2,'no knuckles, fingers or extra hands');
assert(!draws.some(d=>d[4]===.04&&d[5]===.04&&d[6]===.08),'no blade trail for fists');
for(const d of draws)for(const v of d.slice(1,7))assert(Number.isFinite(v));

for(const gear of [[{id:'bow'}],[]]){draws=[];a.hero({...p,bowDraw:gear.length?{slot:0,id:'bow'}:null,emote:gear.length?null:'wave',emoteUntil:5},gear,0);const hands=draws.filter(d=>Array.isArray(d[7])&&d[7].join(',')==='0.82,0.63,0.41');assert.equal(hands.length,2,'bow drawing and emotes retain exactly two hands');for(const h of hands){assert.equal(h[0],'sphere');assert.equal(h[4],h[5]);assert.equal(h[5],h[6]);}}

// A wall climb is upright; a sloping climb and the pull-up have distinct measured poses.
for(const pitch of [0,.5]){draws=[];a.hero({...p,grounded:false,climbing:true,climbPitch:pitch,walkBlend:0,inv:0,vy:0},[],0);const body=draws.find(d=>d[0]==='sphere'&&d[4]===.55&&d[5]===.73&&d[6]===.43);assert(Math.abs(body[12]-pitch)<1e-8,'body matches the surface pitch');}
draws=[];a.hero({...p,grounded:false,climbing:null,mantle:{t:.5},vy:0,walkBlend:0},equipment,0);assert(!draws.some(d=>d[0]==='cube'&&d[4]===.23&&d[5]===.08),'items remain stored through the pull-up');assert.equal(draws.filter(d=>Array.isArray(d[7])&&d[7].join(',')==='0.82,0.63,0.41').length,2);

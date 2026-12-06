const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const code=html.slice(html.indexOf('const COMBAT='),html.indexOf('function hitEnemy('));
let sent=[],pushes=[];
const p={x:0,y:0,z:0,angle:0,sprint:true,grounded:true,swimming:false,shield:false,pvpStun:0,vx:0,vz:9,attackCD:0,sweepCD:0,inv:0,dash:0,hp:5,maxHP:5};
const c={arena:{},Math,performance,console,player:p,keys:{w:true},started:true,paused:false,won:false,room:{bot:true,eventId:0,epoch:1},inventory:[{id:'sword'}],selectedSlot:0,ITEMS:{sword:{damage:1}},boss:null,enemies:[{x:0,y:0,z:2,hp:5}],
 arenaMode:()=>true,arenaFighting:()=>true,inPond:()=>false,huntWildlife:()=>{},attackPartner:()=>sent.push({sprint:p.sprintStrike}),attackArenaCreatures:()=>{},enemyBase:()=>0,hitEnemy:(e,dx,dz,kb)=>pushes.push(kb),
 move:(a,dx,dz)=>{a.x+=dx;a.z+=dz;},updateHUD:()=>{},tryParry:()=>false,shieldBlocks:()=>false,armoredDamage:n=>n,roomEvent:()=>{},burst:()=>{},arenaSightClear:()=>true,currentRoomArea:()=> 'arena'};
vm.createContext(c);vm.runInContext(code+';globalThis.api={attack,isSprintStrike,applyHitKnockback,updateHitKnockback};',c);const a=c.api;
assert(a.isSprintStrike(p));assert(!a.isSprintStrike({...p,netVX:0,netVZ:0}),'running into a wall is not a sprint strike');assert(!a.isSprintStrike({...p,netVX:0,netVZ:2.3}),'web movement is too slow');assert(!a.isSprintStrike({...p,grounded:false}));assert(!a.isSprintStrike({...p,sprint:false}));
assert(a.attack('jab'));assert(p.sprintStrike);assert.equal(p.swing,.24);assert(Math.abs(pushes[0]-1.2)<1e-9);
p.sprint=false;p.attackCD=0;assert(a.attack('jab'));assert.equal(p.sprintStrike,false);assert.equal(p.swing,.16);assert.equal(pushes[1],.8,'the next normal hit is not buffed');
p.sprint=true;p.attackCD=0;assert(a.attack('backstab'));assert.equal(p.sprintStrike,false,'forward sprint animation does not replace a backstab');
function distance(kind,sprint){const q={x:0,z:0,vy:0};a.applyHitKnockback(q,0,-1,kind,sprint);for(let i=0;i<25;i++)a.updateHitKnockback(q,.02);return q.z;}
for(const kind of ['jab','sweep'])assert(Math.abs(distance(kind,true)/distance(kind,false)-1.5)<1e-9);
for(const kind of ['arrow','returnedArrow'])assert.equal(distance(kind,true),distance(kind,false),'ranged knockback is unchanged');
// An event captures its own flag instead of reading the attacker's later input state.
const send=html.slice(html.indexOf('function sendPlayerHit('),html.indexOf('function attackPartner('));
c.combatPartner=()=>({epoch:2});c.receiveBotHit=hit=>sent.push(hit);vm.runInContext(send+';globalThis.sendHit=sendPlayerHit;',c);
p.sprintStrike=true;p.swing=.24;c.sendHit('jab',p,1);const sprintEvent=sent.at(-1);p.sprintStrike=false;c.sendHit('jab',p,1);assert(sprintEvent.sprintStrike);assert.equal(sent.at(-1).sprintStrike,false);
p.sprintStrike=true;c.sendHit('arrow',p,1,{vx:0,vy:0,vz:10});assert.equal(sent.at(-1).sprintStrike,false);
// The receiving player's real damage handler applies the captured stronger knockback.
const receive=html.slice(html.indexOf('function receivePlayerHit('),html.indexOf('function receivePlayerParry('));
c.player={...p,x:0,y:0,z:2,hp:5,maxHP:5,inv:0,dash:0};c.combatPartner=()=>({x:0,y:0,z:0,epoch:2,weapon:'sword'});vm.runInContext(receive+';globalThis.receiveHit=receivePlayerHit;',c);
c.receiveHit({epoch:1},{id:1,kind:'jab',x:0,y:0,z:0,facing:0,damage:1,vx:0,vy:0,vz:0,area:'arena',targetEpoch:1,epoch:2,sprintStrike:true});
assert.equal(c.player.hp,4);assert.equal(c.player.knockZ,16.5,'PvP receives 50 percent more knockback, with ordinary damage');
console.log('PASS: sprint hit requires real running speed, captures one melee strike, adds 50 percent knockback, leaves damage/arrows unchanged, resets next hit and survives PvP messaging.');

const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../dist/index.html'),'utf8');
const source=html.slice(html.indexOf('function arenaCreatureVisual('),html.indexOf('function arenaMode(){'));
let draws=[];const creatures=[];
const c={HERO_SURFACE:16,Math,arenaCreatures:creatures,time:1.3,arenaMode:()=>true,inView:()=>true,drawHealthBar:()=>{},sphere:'sphere',cube:'cube',clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),smoothEdge:(a,b,n)=>{const t=Math.max(0,Math.min(1,(n-a)/(b-a)));return t*t*(3-2*t)},draw:(...args)=>draws.push(args)};
vm.createContext(c);vm.runInContext(source+';globalThis.api={drawArenaCreatures,arenaCreatureVisual};',c);const a=c.api;
for(const kind of ['rabbit','fox','deer','boar','monster'])for(const state of [{},{walkBlend:1,stride:1},{hit:.2},{windup:.3},{strike:.2},{down:1},{grounded:false,vy:-8},{climbing:true,walkBlend:.5}]){
 const creature={id:'wild-1',kind,hp:2,maxHP:2,owner:'host',x:300,y:0,z:1,angle:.3,grounded:true,...state};creatures.splice(0,creatures.length,creature);draws=[];a.drawArenaCreatures();
 assert(draws.length>15,kind+' rendered');for(const args of draws)for(const v of args.slice(1,7))assert(Number.isFinite(v),kind+' finite geometry');
 if(state.walkBlend===1&&kind!=='monster')assert(a.arenaCreatureVisual(creature).panic>.8);
 if(state.down)assert(a.arenaCreatureVisual(creature).down>.9);
 if(!state.hit&&!state.down)assert(draws.some(d=>Array.isArray(d[7])&&d[7][0]===.96),'eye highlights / expression');
}
const monster={id:'mob-1-1',kind:'monster',hp:5,maxHP:5,owner:'host',x:300,y:0,z:0,angle:0,grounded:true,walkBlend:0,stride:0};
creatures.splice(0,creatures.length,monster);draws=[];a.drawArenaCreatures();const idle=JSON.stringify(draws);
monster.walkBlend=1;monster.stride=1.4;draws=[];a.drawArenaCreatures();assert.notEqual(JSON.stringify(draws),idle,'trot moves body and legs');
monster.windup=.3;draws=[];a.drawArenaCreatures();const brace=JSON.stringify(draws);monster.windup=0;monster.strike=.2;draws=[];a.drawArenaCreatures();assert.notEqual(JSON.stringify(draws),brace,'windup and strike differ');
console.log('PASS: all five creature types render finite blinking / hurt / startled / attack / knockdown / climbing poses, with moving limbs and eye highlights.');

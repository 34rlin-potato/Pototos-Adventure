// Precompute the route graph while building, so starting a match never stalls to pathfind geometry.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const file=path.join(__dirname,'../dist/index.html'),html=fs.readFileSync(file,'utf8');
const marker=/\/\* ARENA_NAV_DATA_START \*\/[\s\S]*?\/\* ARENA_NAV_DATA_END \*\//;
const uncached=html.replace(marker,'const arenaNavData=null;');
const core=uncached.slice(uncached.indexOf('const arena={'),uncached.indexOf("const canvas=document.querySelector('#game')"));
const ctx={console,Math,COBWEB_RADIUS:1.05,cobwebSpeed:()=>1};vm.createContext(ctx);
vm.runInContext(core+';globalThis.result=buildArenaNavigation();globalThis.ladders=arenaLadders;',ctx);
const round=n=>Math.round(n*1e6)/1e6,kinds=['walk','jump','pad','ladder'];
const data=ctx.result.map(n=>[round(n.x),round(n.y),round(n.z),n.surface,n.edges.map(e=>[e.to,kinds.indexOf(e.kind),round(e.cost),round(e.flight||0),e.ladder?ctx.ladders.indexOf(e.ladder):-1])]);
fs.writeFileSync(file,html.replace(marker,'/* ARENA_NAV_DATA_START */const arenaNavData='+JSON.stringify(data)+';/* ARENA_NAV_DATA_END */'));
console.log('Precomputed '+data.length+' navigation nodes.');

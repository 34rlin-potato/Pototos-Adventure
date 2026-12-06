const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.yaw=0;c.mesh=(v,n,i,colors)=>({v,n,i,colors});c.canopyMesh=c.sphere;
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul('))+';globalThis.models=sceneryModels;globalThis.kitCache=cottagePartCache;',c);
for(const name of ['roof','gable','lid']){const m=c.models[name];assert(m.v.every(Number.isFinite));assert(m.n.every(Number.isFinite));assert(m.i.every(i=>i>=0&&i<m.v.length/3));assert(m.i.length>=12);}
const overlap=(b,x,y,z)=>Math.abs(x-b.x)<b.w+.35&&Math.abs(z-b.z)<b.d+.35&&y<b.top-.045&&y+1.55>b.bottom+.035;
for(let i=0;i<24;i++){
 const h={x:i*20,z:0,w:2.8+(i%4)*.4,d:2.3+(i%3)*.3,h:2.5+(i%4)*.3,wall:[.74,.68,.56],roof:[.32,.41,.38],seed:i},parts=c.cottageParts(h.w,h.d,h.h,h.wall,h.roof,i),boxes=c.cottageCollisionParts(h,0);
 assert(parts.some(p=>p.part==='window'&&p.mat===9));assert(parts.some(p=>p.part==='roof'&&p.mat===20));assert(parts.some(p=>p.part==='chimney-cap'));assert(parts.some(p=>p.part==='brace'&&p.from&&p.to));assert(parts.filter(p=>p.part==='corner-post').length===4);
 for(let z=h.d+1;z>=-h.d+1;z-=.2)assert(!boxes.some(b=>overlap(b,h.x,.26,z)),'open door and interior corridor');
 assert(boxes.some(b=>overlap(b,h.x+h.w-.14,.26,0)),'visible side wall is solid');
 const roof=parts.find(p=>p.part==='roof'),roofBoxes=a.naturalShapeBoxes(roof);assert(roofBoxes.some(b=>b.bottom>h.h+.5),'roof collider follows shell instead of filling attic');
 const cut=c.cottageCollisionParts(h,0,true);assert(!cut.some(b=>b.kind==='cottage-roof'),'interior camera matches roof cutaway');
}
let draws=[];c.draw=(model,...args)=>{assert(model,'valid shared model');assert(args.slice(0,6).every(Number.isFinite));draws.push({model,args});};
Object.assign(c.player,{x:0,z:6});c.drawCottageShell({x:0,z:0,w:3.3,d:2.5,h:2.8,wall:[.8,.7,.6],roof:[.4,.4,.35]},0,false);assert(draws.length>40);
for(const opened of [false,true]){draws=[];c.drawTreasureChest(0,0,0,opened);assert(draws.filter(d=>d.model===c.models.lid).length===3);assert(draws.every(d=>d.args.slice(0,6).every(Number.isFinite)));if(opened)assert(draws.find(d=>d.model===c.models.lid).args[11]<0,'lid pivots on hinge');}
const camp=a.expeditionSites.find(p=>p.type==='camp'),g=a.expeditionGeometry(camp),tent=g.shapes.find(s=>s.mesh==='roof'&&s.mat===19),floor=c.surfaceHeight(camp.x,camp.z);assert(tent);assert(!a.explorationSolid(tent.x,floor+.26,tent.z),'canvas tent has usable interior');assert(a.explorationSolid(tent.x,floor+1.65,tent.z),'canvas roof remains solid above the entry');
const castle=a.expeditionSites.find(p=>p.type==='castle'),ruins=a.expeditionSites.find(p=>p.type==='ruins'),cave=a.expeditionSites.find(p=>p.type==='cave');assert(a.expeditionGeometry(castle).shapes.some(s=>s.part==='window'));assert(a.expeditionGeometry(ruins).shapes.some(s=>s.mesh==='arch'));assert(a.expeditionGeometry(cave).shapes.some(s=>s.mesh==='cavern'));
// Varying tower height keeps the cone, cornices and body attached at their shared boundaries.
for(const site of [...a.expeditionSites.filter(p=>p.type==='castle'),...a.frontierSky.filter(p=>p.theme==='fortress'||p.theme==='storm')].filter((p,i)=>i%7===0)){const g=a.expeditionGeometry(site),floor=site.vast?site.y:c.surfaceHeight(site.x,site.z);for(const cap of g.shapes.filter(s=>s.mesh==='cone')){const body=g.shapes.find(s=>s.mesh==='cylinder'&&Math.hypot(s.x-cap.x,s.z-cap.z)<.001&&s.y-s.h<floor+.01&&s.y+s.h>floor+4);assert(body);assert(Math.abs(body.y+body.h-(cap.y-cap.h))<1e-7,'tower cap touches actual tower top');}}
for(let i=0;i<130;i++)c.cottageParts(3,2.5,2.8,[.74,.68,.56],[.32,.41,.38],i);assert(c.kitCache.size<=96);
assert(html.includes('-52+side*1.2,657.1,7'));assert(html.includes('drawCottageShell(b,y,inside)'));assert(html.includes('drawCottageShell({...h,h:3.15},floor,inside)'));assert(html.includes('drawTreasureChest(c.x,c.y,c.z,opened)'));
console.log('PASS: shared old/new cottage models, recessed windows, fitted braces, shingled shell roofs, open entrances, physical walls and roof cutaways, usable canvas tents, enriched keeps / ruins / caves, correctly hinged chest lids and bounded architecture cache.');

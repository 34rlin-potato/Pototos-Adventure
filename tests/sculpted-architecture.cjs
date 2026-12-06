const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.yaw=0;c.mesh=(v,n,i,colors)=>({v,n,i,colors});c.canopyMesh=c.sphere;
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul('))+';globalThis.models=sceneryModels;',c);
// These are new silhouettes, even when all surfaces have one plain color.
for(const name of ['swept','canvas','pillar','rock','spire','bay','cavern']){const m=c.models[name];assert(m.v.every(Number.isFinite));assert(m.n.every(Number.isFinite));assert(m.i.every(i=>i>=0&&i<m.v.length/3&&i<65536));}
function atX(model,x){const y=[];for(let i=0;i<model.v.length;i+=3)if(Math.abs(model.v[i]-x)<1e-7)y.push(model.v[i+1]);return Math.max(...y);}
assert(atX(c.models.swept,.5)>.55,'broad curved roof is not an A-frame plane');
assert(atX(c.models.canvas,.5)<.36,'cloth droops between ridge and ground');
assert(c.models.bay.v.some((v,i)=>i%3===2&&v===1),'window projects beyond its wall plane');
const h={x:0,z:0,w:3.3,d:2.5,h:2.8,wall:[.74,.68,.56],roof:[.32,.41,.38]},parts=c.cottageParts(h.w,h.d,h.h,h.wall,h.roof,3),roof=parts.find(s=>s.part==='roof'),gable=parts.find(s=>s.part==='gable');
assert.equal(roof.profile,'swept');assert(roof.w>h.w+.6);assert(parts.some(s=>s.mesh==='bay'));assert(parts.some(s=>s.part==='porch-roof'));assert.equal(parts.filter(s=>s.part==='porch-post').length,2);
// The curved end wall meets the actual underside instead of leaving a triangular gap.
const m=c.scenerySweptGable(gable.sweepRatio,gable.gableLift||0);for(let i=0;i<m.v.length;i+=3){const x=m.v[i]*gable.w,y=gable.y-gable.h+m.v[i+1]*gable.h*2,roofUnder=roof.y-roof.h+(Math.pow(1-Math.abs(x/roof.w),.78)-.075)*roof.h*2;assert(y<=roofUnder+.015,'gable stays below curved shell');}
for(const b of a.naturalShapeBoxes(roof)){const x=b.x-roof.x,u=x/roof.w,y=roof.y-roof.h+Math.pow(1-Math.abs(u),.78)*roof.h*2;assert(Math.abs(b.top-y)<1e-8,'roof contact follows curved profile');}
// Projecting windows keep facing out after all quarter turns and anisotropic site scaling.
for(const turn of [0,1,2,3]){
 const p={id:'bay-test-'+turn,x:0,z:0,y:700,vast:true,theme:'village',seed:123,layout:41,turn,sx:1.5,sz:.9,rise:1.7},g=a.expeditionGeometry(p),bay=g.shapes.find(s=>s.mesh==='bay');assert(bay);
 let call;c.draw=(...args)=>call=args;c.drawNaturalShape(bay);const angle=call[8],normal=[Math.sin(angle),Math.cos(angle)],front=a.expeditionLocal(p,0,1),dot=normal[0]*front.x+normal[1]*front.z;assert(dot>0,'bay points out of the front wall');
 assert(g.shapes.filter(s=>s.part==='porch-post').every(s=>s.h*2<=2.4*1.24+.001),'door porches do not stretch with tall scenery');
}
for(const p of a.expeditionSites.filter(p=>p.type==='cave')){
 const g=a.expeditionGeometry(p),floor=c.surfaceHeight(p.x,p.z),rocks=g.shapes.filter(s=>s.mesh==='rock');assert(g.shapes.some(s=>s.mesh==='cavern'),'cave has one continuous hollow shell');assert(rocks.length>=6,'loose rocks settle against cavern walls');assert(!g.shapes.some(s=>s.mesh==='stone'&&s.w>6&&s.d>9&&s.h<1),'no flat box ceiling');
 assert(!a.explorationSolid(p.x,floor,p.z),'cave remains walkable');for(const s of rocks){const boxes=a.naturalShapeBoxes(s);assert.equal(boxes.length,24);assert(boxes.every(b=>b.round&&b.top>b.bottom));assert(boxes.some(b=>b.w<s.w*.8),'rock contact tapers with its silhouette');}
}
for(const p of a.expeditionSites.filter(p=>p.type==='ruins'))assert(a.expeditionGeometry(p).shapes.some(s=>s.mesh==='pillar'),'ruins have necked, chipped stone columns');
for(const p of a.frontierSky.filter(p=>p.theme==='fortress'))assert(a.expeditionGeometry(p).shapes.some(s=>s.mesh==='cone'&&s.profile==='bell'),'tower roofs have curved spires');
console.log('PASS: curved roof / gable fits, overhangs, supported porches, projecting windows in four orientations, sagging canvas, sculpted pillars / spires and walkable rock-shell caves with matching tapered contact.');

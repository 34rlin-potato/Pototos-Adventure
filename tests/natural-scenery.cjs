const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.mesh=(v,n,i,colors)=>({v,n,i,colors});
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul('))+';globalThis.models=sceneryModels;',c);
function checkMesh(m){
 assert.equal(m.v.length,m.n.length);assert.equal(m.v.length%3,0);assert.equal(m.i.length%3,0);
 assert(m.v.every(Number.isFinite)&&m.n.every(Number.isFinite));assert(m.i.every(i=>Number.isInteger(i)&&i>=0&&i<m.v.length/3&&i<65536));
 if(m.colors){assert.equal(m.colors.length,m.v.length);assert(m.colors.every(v=>Number.isFinite(v)&&v>=0&&v<=1));}
 for(let i=0;i<m.n.length;i+=3)assert(Math.abs(Math.hypot(...m.n.slice(i,i+3))-1)<1e-6);
 for(let j=0;j<m.i.length;j+=3){const p=m.i.slice(j,j+3).map(i=>m.v.slice(i*3,i*3+3)),n=m.n.slice(m.i[j]*3,m.i[j]*3+3),u=p[1].map((v,i)=>v-p[0][i]),v=p[2].map((x,i)=>x-p[0][i]);assert((u[1]*v[2]-u[2]*v[1])*n[0]+(u[2]*v[0]-u[0]*v[2])*n[1]+(u[0]*v[1]-u[1]*v[0])*n[2]>=-1e-7,'front faces follow outward normals');}
}
for(const m of Object.values(c.models))checkMesh(m);
assert(c.models.stone.v.some(v=>Math.abs(v)>.8&&Math.abs(v)<.95),'stone has beveled edges');
assert(c.models.cylinder.v.some(v=>Math.abs(v)>.3&&Math.abs(v)<.8),'round tower sides');
assert(c.models.arch.v.every((v,i)=>i%3!==1||v>=-1e-8),'arch leaves space below its spring line');
let relief=false,grassTriangles=0;
for(const p of a.frontierSky.filter((p,i)=>i%38===0)){
 const m=a.naturalIslandMeshes(p);checkMesh(m.top);checkMesh(m.cliff);grassTriangles+=m.top.i.length/3;
 assert(Math.min(...m.cliff.v.filter((v,i)=>i%3===1))<-a.skyRockDepth(p)+.1,'continuous cliff reaches tapered bottom');
 const top=m.top.v;for(let i=0;i<top.length;i+=3){assert(Math.abs(top[i+1]+p.y-a.skyTopHeight(p,top[i]+p.x,top[i+2]+p.z)-.012)<1e-6,JSON.stringify({island:p.id,x:top[i],z:top[i+2],mesh:top[i+1]+p.y,physics:a.skyTopHeight(p,top[i]+p.x,top[i+2]+p.z)}));relief ||=top[i+1]>.1;}
 for(const t of a.expeditionDeck(p).filter((t,i)=>i%17===0&&a.skyContains(p,t.x,t.z))){const y=a.skyTopHeight(p,t.x,t.z);assert(a.explorationFloor(t.x,t.z,y+.02)>=y-.001,JSON.stringify({island:p.id,x:t.x,z:t.z,y,floor:a.explorationFloor(t.x,t.z,y+.02),cache:c.explorationBoxCache?.key}));assert(!a.skyRockSolid(p,t.x,y,t.z),'grass is clear');}
 const shapes=a.expeditionGeometry(p).shapes;assert(shapes.some(s=>['roof','cone','arch','cylinder','canopy','stone'].includes(s.mesh)));
}
assert(relief,'islands have rolling grassy relief');assert(grassTriangles<100000,'nearby cap detail remains bounded');
const roof={x:0,y:2,z:0,w:4,h:2,d:3,mesh:'roof'},slices=a.naturalShapeBoxes(roof);assert.equal(slices.length,16);assert(slices[0].top<slices[7].top,'roof collision follows slope');
const arch=a.naturalShapeBoxes({...roof,mesh:'arch'});assert(arch[7].bottom>2,'arch collision keeps doorway clear');
const conical=a.naturalShapeBoxes({...roof,mesh:'cone'});assert(conical[11].w<conical[0].w&&conical.every(b=>b.round),'spire collision tapers');
assert(html.includes('drawNaturalIsland(p,eye)'));assert(html.includes('drawDistantLandscape(e);'));
console.log('PASS: beveled stone, round towers, open arches, pitched-roof collision, continuous grass and tapered island meshes, valid outward geometry, matching physical relief and bounded detail.');

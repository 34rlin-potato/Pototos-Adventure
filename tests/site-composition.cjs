const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.mesh=(v,n,i,colors)=>({v,n,i,colors});c.canopyMesh=c.sphere;
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul(')),c);
const overlap=(b,q,y,pad=.34)=>Math.abs(q.x-b.x)<b.w+pad&&Math.abs(q.z-b.z)<b.d+pad&&y<b.top-.045&&y+1.55>b.bottom+.035;
// Each doorway has an actual route into the shared court, without a market table or wall in it.
for(const p of [...a.expeditionSites,...a.frontierSky,a.launchIsland]){
 const g=a.expeditionGeometry(p),floor=p.vast?p.y:c.surfaceHeight(p.x,p.z);
 for(const sh of g.shapes.filter(s=>s.part==='wall'||s.part==='window'&&s.mesh!=='bay'))assert(Math.abs(Math.sin(sh.angle||0))<1e-8,'axis-swapped walls and windows are not rotated twice');
 for(const route of g.plan.paths.filter(p=>p.door))for(let j=1;j<route.points.length;j++){
  const from=route.points[j-1],to=route.points[j],steps=Math.ceil(Math.hypot(from[0]-to[0],from[1]-to[1])/.3);
  for(let i=0;i<=steps;i++){const t=i/steps,q=a.expeditionLocal(p,from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t);const hit=g.boxes.find(b=>overlap(b,q,floor+.26));assert(!hit,JSON.stringify({site:p.id,route:route.points,q,hit}));}
 }
 if(p.type==='camp')for(const t of g.plan.tents){
  const door=a.expeditionLocal(p,t.x+(t.turn===3?1:-1)*3.1,t.z),q=a.expeditionLocal(p,t.x,t.z);
  assert(!g.boxes.some(b=>overlap(b,door,floor+.26)),'tent opens toward its fire court');assert(!g.boxes.some(b=>overlap(b,q,floor+.26)),'usable tent floor');
 }
 if(p.type==='castle'){
  // Stairs have filled risers extending to the ground, rather than suspended treads.
  const stairs=g.shapes.filter(s=>s.mesh==='stone'&&Math.abs(s.h/.08-Math.round(s.h/.08))<1e-8&&s.h>.3&&Math.abs((p.turn%2?s.d:s.w)-.26*p.sx)<.001);
  assert(stairs.length>10);assert(stairs.every(s=>Math.abs(s.y-s.h-floor)<1e-6));
 }
}
// Terrain blending ends smoothly even where the old square boundary used to cut it off.
for(const p of a.expeditionSites)for(let i=0;i<32;i++){
 const angle=i*Math.PI/16,dir=[Math.cos(angle),Math.sin(angle)],r=p.r*1.36,x=p.x+dir[0]*r,z=p.z+dir[1]*r;
 const at=a.expeditionSurface(x,z,c.rawSurfaceHeight(x,z)),near=a.expeditionSurface(x-dir[0]*.01,z-dir[1]*.01,c.rawSurfaceHeight(x-dir[0]*.01,z-dir[1]*.01));assert(Math.abs(at-near)<.03,JSON.stringify({message:'no settlement-edge height seam',site:p.id,angle,at,near}));
}
// Real path vertices sit on the same surface as player feet, including uneven sky terrain.
for(const p of [...a.expeditionSites.slice(0,7),...a.frontierSky.filter((p,i)=>i%80===0),a.launchIsland]){
 const m=c.compositionPathMesh(p);assert(m.v.length>30);assert(m.i.every(i=>i>=0&&i<m.v.length/3&&i<65536));
 for(let i=0;i<m.v.length;i+=3){const x=m.v[i],y=m.v[i+1],z=m.v[i+2],ground=p.vast?a.skyTopHeight(p,x,z):c.surfaceHeight(x,z);assert(Math.abs(y-ground-.028)<1e-6,'path follows ground');}
 assert.equal(c.compositionPathMesh(p),m,'path mesh is cached');
}
// Original village routes go around houses and the well, with all seven front doors connected.
vm.runInContext(html.slice(html.indexOf('const village='),html.indexOf('const meadow=')),c);
vm.runInContext(html.slice(html.indexOf('const FRIEND_HOMES='),html.indexOf('];',html.indexOf('const FRIEND_HOMES='))+2),c);
const routes=c.villageConnectionRoutes();assert.equal(routes.length,7);
for(const points of routes)for(let j=1;j<points.length;j++)for(let i=0;i<=4;i++){
 const t=i/4,x=points[j-1][0]*(1-t)+points[j][0]*t,z=points[j-1][1]*(1-t)+points[j][1]*t;
 assert(!vm.runInContext('villageBuildings.concat(FRIEND_HOMES)',c).some(h=>Math.abs(x-h.x)<h.w+.4&&Math.abs(z-h.z)<h.d+.4),'route avoids existing house bodies');
 assert(Math.hypot(x-109,z+99)>2.8,'route goes around well');
}
console.log('PASS: coherent door-to-court routes, inward tent entrances, grounded castle risers, smooth settlement edges, terrain-fitted cached paths and seven original village door connections around the well.');

const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
c.software=true;c.yaw=0;c.mesh=(v,n,i)=>({v,n,i});c.canopyMesh=c.sphere;
vm.runInContext(html.slice(html.indexOf('// Original procedural scenery meshes:'),html.indexOf('function mul('))+html.slice(html.indexOf('// Scenery exclusion uses whole-object radii'),html.indexOf('// Persistent, cosmetic-only progression.'))+';globalThis.models=sceneryModels;',c);
// A tree center can be outside a house while the crown intersects its wall or windows.
const mill={x:108,z:-119,w:2.2,d:2.1,h:5.2,mill:true};c.villageBuildings=[mill];c.FRIEND_HOMES=[];
assert(c.structureSceneryBlocked(mill.x+mill.w+1.8,mill.z,2),'whole canopy is rejected outside wall');
assert(!c.structureSceneryBlocked(mill.x+mill.w+8,mill.z,.5),'open scenery remains available');
assert(c.structureSceneryBlocked(mill.x,mill.z+mill.d+2.0,.7),'door swing and approach stay clear');
// Physical scenery pruning also rebuilds the rock collision index.
c.trees=[{x:mill.x+3,z:mill.z,s:1},{x:mill.x+20,z:mill.z,s:1}];c.rocks=[{x:mill.x+3,z:mill.z,s:2},{x:mill.x+20,z:mill.z,s:1}];c.rockCells=new Map();c.ROCK_CELL_SIZE=8;
c.pruneStructureScenery();assert.equal(c.trees.length,1);assert.equal(c.rocks.length,1);assert([...c.rockCells.values()].flat().every(r=>r===c.rocks[0]));
// Use the real sail mesh, full cottage parts and fully open door envelope for clearance.
vm.runInContext(html.slice(html.indexOf('const sailMesh=(()=>'),html.indexOf('function treeVisibleFrom('))+';globalThis.sails=sailMesh;',c);
const m=c.windmillAssembly(mill),floor=c.surfaceHeight(mill.x,mill.z),parts=c.cottageParts(mill.w,mill.d,mill.h,[.7,.6,.5],[.4,.3,.2]);
const farthest=Math.max(...parts.map(p=>mill.z+p.z+p.d)),openDoor=mill.z+mill.d+.14+1.76;
assert(m.z-m.halfDepth>Math.max(farthest,openDoor)+m.margin,'rotor plane lies beyond every roof / porch / open-door part');
for(let angle=0;angle<Math.PI*2;angle+=Math.PI/180)for(let i=0;i<c.sails.v.length;i+=3){const x=c.sails.v[i],y=c.sails.v[i+1],z=c.sails.v[i+2],wx=m.x+x*Math.cos(angle)-y*Math.sin(angle),wy=m.y+x*Math.sin(angle)+y*Math.cos(angle),wz=m.z+z;
 assert(Math.hypot(wx-m.x,wy-m.y)<=m.radius);assert(wy>floor+2.1+.25,'blade tips remain above the doorway');assert(wz>farthest+m.margin);}
// Every actual streamed house uses one joined shell and an aligned matching door.
for(const site of [...a.expeditionSites,...a.frontierSky]){
 const g=a.expeditionGeometry(site),shells=g.shapes.filter(s=>s.mesh==='houseShell');for(const shell of shells){assert(shell.scaleX>0&&shell.scaleZ>0);assert(g.doors.some(d=>Math.hypot(d.x-shell.x,d.z-shell.z)<Math.max(shell.shapeW*shell.scaleX,shell.shapeD*shell.scaleZ)+2.5));}
}
console.log('PASS: full canopy / boulder and doorway exclusion, matching collision-index pruning, real windmill geometry through 360 degrees clears the roof / porch / fully open door, and aligned streamed house shells.');

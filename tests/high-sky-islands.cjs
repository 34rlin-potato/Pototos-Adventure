const vm=require('node:vm'),assert=require('node:assert/strict');
const {api:a,context:c,html}=require('./expedition-variety.cjs');
const slice=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
c.won=false;c.software=true;c.mesh=(v,n,i,colors)=>({v,n,i,colors});
vm.runInContext(slice('// Original procedural scenery meshes:','function mul(')+slice('function beginSkyFlight(','function nearestFrontierIsland()'),c);
c.frontierSkyNear=(x,z,r=150)=>[...a.frontierSky,...a.skyFragments,a.launchIsland].filter(p=>Math.abs(p.x-x)<r+p.w&&Math.abs(p.z-z)<r+p.d);
const legacy=JSON.parse(html.match(/const SKY_ISLANDS=(\[[^;]+\]);/)[1].replace(/(\w+):/g,'"$1":'));
assert([...a.frontierSky,...a.skyFragments,a.launchIsland,...legacy].every(p=>p.y>600),'every island family is high in the sky');
assert(a.skyFragments.length>500,'hundreds of tiny floating stones');
assert(a.skyFragments.filter(p=>p.w*2<=4.6&&p.d*2<=4.6).length>a.skyFragments.length*.7,'most fragments stay about three potatoes wide, with varied larger islets');assert(Math.min(...a.skyFragments.map(p=>p.w*2))<1,'tiny single-potato stones');
const giants=a.frontierSky.filter(p=>p.giant);assert(giants.length>=10);assert(Math.max(...giants.map(p=>p.w*2))>450,'enormous explorable islands');
assert(Math.max(...a.frontierSky.map(p=>p.y))-Math.min(...a.frontierSky.map(p=>p.y))>400,'separate upper and lower sky elevations');
for(const p of [...giants,...a.skyFragments.filter((p,i)=>i%41===0),a.launchIsland]){
 assert.equal(a.skyVisibility(p,[p.x,2,p.z]),p.fragment?'hidden':'silhouette');assert.equal(a.skyVisibility(p,[p.x,p.y+3,p.z]),'detail');
 const m=a.naturalIslandMeshes(p);for(const model of Object.values(m)){assert(model.v.every(Number.isFinite));assert(model.i.every(i=>i>=0&&i<65536&&i<model.v.length/3));}
 for(const t of a.expeditionDeck(p).filter((t,i)=>i%31===0&&a.skyContains(p,t.x,t.z))){const y=a.skyTopHeight(p,t.x,t.z);assert(a.explorationFloor(t.x,t.z,y+.01)>=y-1e-6,'standing support across large and tiny islands');}
 const coast=a.skyCoast(p);assert(coast.length>=24);assert(coast.some(q=>Math.abs(q[0])>.1&&Math.abs(q[1])>.1),'curved coastline vertices');
 if(p.giant)assert(a.expeditionGeometry(p).shapes.length>100,'giant islands contain distributed woods and architecture');
}
// Renderer triangles and foot support use the same plane, including points between vertices.
const giant=giants[0],cap=a.naturalIslandMeshes(giant).top;
for(let j=0;j<cap.i.length;j+=141){const ids=cap.i.slice(j,j+3);if(ids.length!==3)continue;const q=[0,0,0];for(const i of ids)for(let k=0;k<3;k++)q[k]+=cap.v[i*3+k]/3;assert(Math.abs(a.skyTopHeight(giant,giant.x+q[0],giant.z+q[2])-(giant.y+q[1]-.012))<.003,'triangle interior matches physical surface');}
// Tiny stones draw their coastline without hundreds of unnamed landmark labels.
c.atlasLayer='sky';c.mapSymbol=()=>{};const labels=[],ctx={canvas:{width:640},beginPath(){},moveTo(){},lineTo(){},stroke(){}};a.expeditionMapMarks(ctx,(x,z)=>[320+x/5,320+z/5],false,4,labels);assert(labels.length>500&&labels.every(p=>typeof p.label==='string'&&p.label.length>0));
// An upward-moving body meets the visible tapered cliff underside before reaching its cap.
const undersideX=a.launchIsland.x+a.launchIsland.w*.65,undersideZ=a.launchIsland.z,bottom=c.skyRockBottomAt(a.launchIsland,undersideX,undersideZ);assert(Number.isFinite(bottom));Object.assign(c.player,{x:undersideX,z:undersideZ,y:bottom-1.8,vy:10,area:null,caveLayer:null,swimming:false});const previous=c.player.y;c.player.y+=.5;c.explorationVerticalContact(previous);assert(c.player.y+1.55<=bottom+.001);assert.equal(c.player.vy,0);
// The stronger launcher clears actual island geometry and lands on its intended pad.
Object.assign(c.player,{x:192,z:-192,y:4,hp:20,area:null,caveLayer:null});assert(c.beginSkyFlight(a.launchIsland));
for(let i=0;i<1600;i++){c.stepSkyFlight(.02);assert(!a.explorationSolid(c.player.x,c.player.y,c.player.z),JSON.stringify({x:c.player.x,y:c.player.y,z:c.player.z,rocks:c.frontierSkyNear(c.player.x,c.player.z,90).filter(p=>a.skyRockSolid(p,c.player.x,c.player.y,c.player.z)).map(p=>p.id),boxes:a.explorationBoxes(c.player.x,c.player.z,c.player.y).filter(b=>Math.abs(c.player.x-b.x)<b.w+.35&&Math.abs(c.player.z-b.z)<b.d+.35&&c.player.y<b.top-.25&&c.player.y+1.55>b.bottom).map(b=>b.kind)}));if(c.player.grounded)break;}
assert.equal(c.player.y,a.launchIsland.y);assert(c.player.grounded);assert.equal(c.player.hp,20);
assert(c.beginSkyFlight(giant));for(let i=0;i<2000&&!c.player.grounded;i++)c.stepSkyFlight(.02);assert.equal(c.player.y,giant.y);assert(c.player.grounded);
console.log(`PASS: all sky families above 600 units, ${giants.length} giant islands, ${a.skyFragments.length} three-potato fragments, faint ground silhouettes, curved coastlines, bounded mesh indices, continuous triangle support and working high-altitude launcher / currents.`);

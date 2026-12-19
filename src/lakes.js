// Deterministic inland water: one signed shoreline drives terrain, water meshes, maps and swimming.
const HYDROLOGY_REV=1,worldLakes=[],lakeFeatures=[],lakeGrid=new Map(),lakeMeshes=new Map();
function lakeOval(x,z,w,d){return (Math.hypot(x/w,z/d)-1)*Math.min(w,d);}
function lakeSegmentDistance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);}
function lakeDistance(l,x,z){
 const co=Math.cos(l.turn||0),si=Math.sin(l.turn||0),dx=x-l.x,dz=z-l.z,u=dx*co-dz*si,v=dx*si+dz*co,a=Math.atan2(v/l.d,u/l.w),scale=Math.min(l.w,l.d);
 let d=(Math.hypot(u/l.w,v/l.d)-1-.055*Math.sin(a*3+l.seed)-.035*Math.cos(a*5-l.seed))*scale;
 if(l.shape==='ring'){d=Math.max(d,-lakeOval(u,v,l.w*.52,l.d*.57));d=Math.max(d,3.8-villagePathDistance(x,z));if(x>l.x+15)d=Math.max(d,3.2-Math.abs(z-l.z));}
 if(l.shape==='crescent')d=Math.max(d,-lakeOval(u-l.w*.43,v-l.d*.09,l.w*.85,l.d*.83));
 if(l.shape==='twin')d=Math.min(lakeOval(u+l.w*.42,v+l.d*.19,l.w*.59,l.d*.69),lakeOval(u-l.w*.38,v-l.d*.12,l.w*.62,l.d*.86),lakeSegmentDistance(u,v,[-l.w*.42,-l.d*.19],[l.w*.38,l.d*.12])-scale*.25);
 if(l.shape==='winding'){const points=l.points;d=Infinity;for(let i=1;i<points.length;i++)d=Math.min(d,lakeSegmentDistance(u,v,points[i-1],points[i])-scale*(.14+.035*Math.sin(i+l.seed)));}
 if(l.shape==='stream')d=lakeSegmentDistance(u,v,[0,-l.d],[0,l.d])-l.w;
 return d;
}
function addLakeFeature(l){if(l.shape==='winding')l.points=[[-.85,-.48],[-.48,-.78],[-.04,-.4],[.5,-.62],[.85,-.1],[.52,.52],[-.12,.64],[-.68,.26]].map(([x,z])=>[x*l.w,z*l.d]);l.reach=Math.hypot(l.w,l.d)+7;lakeFeatures.push(l);for(let x=Math.floor((l.x-l.reach)/128);x<=Math.floor((l.x+l.reach)/128);x++)for(let z=Math.floor((l.z-l.reach)/128);z<=Math.floor((l.z+l.reach)/128);z++){const key=x+','+z;if(!lakeGrid.has(key))lakeGrid.set(key,[]);lakeGrid.get(key).push(l);}}
function addWorldLake(l){l.id='lake-'+worldLakes.length;l.seed=l.seed??worldLakes.length*1.713;worldLakes.push(l);addLakeFeature(l);if(l.fall){const f=l.fall;f.x=l.x;f.z=l.z-l.d*.73;f.level=l.level+f.height;f.sourceZ=f.z-9;addLakeFeature({id:l.id+'-spring',name:l.name,shape:'oval',x:f.x,z:f.sourceZ-4,w:f.width*1.9,d:6.5,level:f.level,depth:1.6,seed:l.seed,upper:true,parent:l});addLakeFeature({id:l.id+'-stream',name:l.name,shape:'stream',x:f.x,z:f.z-4.7,w:f.width*.38,d:4.8,level:f.level,depth:1.4,seed:l.seed,upper:true,parent:l});}}
function initializeWorldLakes(){
 addWorldLake({name:'Acorn Embrace Lake',shape:'ring',x:109,z:-104,w:61,d:48,level:1.25,depth:4.8});
 addWorldLake({name:'Fernveil Falls Lake',shape:'oval',x:-62,z:-68,w:22,d:14,level:1.1,depth:3.8,fall:{height:12,width:4.5}});
 let state=0x51ea913;const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296),shapes=['oval','crescent','oval','winding','twin'],names=['Moonhook','Reedmere','Silver Bend','Starwell','Willowglass','Blue Hollow','Mistflower','Lilyhaven'];
 for(let attempt=0;worldLakes.length<30&&attempt<5000;attempt++){
  const x=-1440+random()*2880,z=-1450+random()*1320,kind=worldLakes.length,small=kind%5===0||attempt>650,w=small?7+random()*9:28+random()*83,d=small?5+random()*8:19+random()*57,fall=kind%5===2?{height:10+random()*13,width:4+random()*4}:null,reach=Math.hypot(w,d)+(fall?38:10);
  if(Math.hypot(x,z)<210||Math.hypot(x-192,z+160)<reach+57||Math.hypot(x+116,z+107)<reach+17||worldLakes.some(l=>Math.hypot(x-l.x,z-l.z)<reach+Math.hypot(l.w,l.d)+20)||expeditionSites.some(p=>Math.hypot(x-p.x,z-p.z)<reach+p.r*1.5)||gems.some(g=>Math.hypot(x-g.x,z-g.z)<reach+12))continue;
  addWorldLake({name:names[kind%names.length]+' '+(small?'Pool':fall?'Falls Lake':'Lake'),shape:fall?'oval':shapes[kind%shapes.length],x,z,w,d,turn:fall?0:random()*Math.PI,level:.8+random()*2.1,depth:small?1.8+random():3+random()*5,fall,seed:random()*10});
 }
}
initializeWorldLakes();
function lakesNear(x,z){return lakeGrid.get(Math.floor(x/128)+','+Math.floor(z/128))||[];}
function lakeWaterAt(x,z,y){let best=null;for(const l of lakesNear(x,z)){if(Math.abs(x-l.x)>l.reach||Math.abs(z-l.z)>l.reach||lakeDistance(l,x,z)>-.1||Number.isFinite(y)&&(y>l.level+1.6||y<l.level-l.depth-5))continue;if(!best||l.level>best.level)best=l;}return best;}
function worldWaterAt(x,z,y){const l=lakeWaterAt(x,z,y);if(l)return l;if(inOcean(x,z))return {level:SEA_LEVEL,depth:10,ocean:true};if(inPond(x,z))return {level:POND_LEVEL,depth:1,pond:true};return null;}
function lakeTerrainHeight(x,z,base){
 const near=lakesNear(x,z);let h=base;
 for(const l of near){if(!l.fall)continue;const f=l.fall,edge=lakeOval(x-f.x,z-(f.z-8),f.width*2.3+8,22),weight=(1-smoothEdge(-5,7,edge))*(1-smoothEdge(f.z-.45,f.z+.25,z));if(weight)h=h*(1-weight)+Math.max(h,f.level+.8)*weight;}
 for(const l of near){const d=lakeDistance(l,x,z);if(d>5||l.upper&&z>l.parent.fall.z+.16)continue;const w=1-smoothEdge(0,5,d),bed=l.level+.04-l.depth*smoothEdge(0,Math.min(6,Math.min(l.w,l.d)*.4),-d);h=h*(1-w)+bed*w;}
 return h;
}
function lakeBlocksScenery(x,z,pad=0){return lakesNear(x,z).some(l=>lakeDistance(l,x,z)<pad+1.8||l.fall&&Math.hypot(x-l.fall.x,z-l.fall.sourceZ)<18+pad);}
function makeLakeMesh(l){
 const points=[],normals=[],indices=[],step=Math.max(1,Math.max(l.w,l.d)/52),r=l.reach;
 const face=poly=>{if(poly.length<3)return;const start=points.length/3;for(const p of poly){points.push(p[0],l.level+.016,p[1]);normals.push(0,1,0);}for(let i=1;i<poly.length-1;i++)indices.push(start,start+i+1,start+i);};
 for(let x=l.x-r;x<l.x+r;x+=step)for(let z=l.z-r;z<l.z+r;z+=step){const a=[x,z],b=[x+step,z],c=[x+step,z+step],d=[x,z+step];for(const tri of [[a,b,c],[a,c,d]]){let poly=[];for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],da=lakeDistance(l,...a),db=lakeDistance(l,...b);if(da<=0)poly.push(a);if((da<0)!==(db<0)){let lo=0,hi=1;for(let j=0;j<8;j++){const t=(lo+hi)/2,d=lakeDistance(l,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);if((d<=0)===(da<=0))lo=t;else hi=t;}const t=(lo+hi)/2;poly.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}face(poly);}}
 return mesh(points,normals,indices);
}
function cachedLakeMesh(l){if(lakeMeshes.has(l.id)){const m=lakeMeshes.get(l.id);lakeMeshes.delete(l.id);lakeMeshes.set(l.id,m);return m;}const m=makeLakeMesh(l);lakeMeshes.set(l.id,m);if(lakeMeshes.size>12){const key=lakeMeshes.keys().next().value,old=lakeMeshes.get(key);if(!software)for(const buffer of [old.a,old.b,old.c,old.tint])if(buffer)gl.deleteBuffer(buffer);lakeMeshes.delete(key);boundMesh=null;}return m;}
function drawInlandLakes(eye){
 if(player.area||player.caveLayer)return;
 for(const l of lakeFeatures){if(Math.hypot(l.x-eye[0],l.z-eye[2])>l.reach+(software?55:150)||Math.abs(eye[1]-l.level)>180||!inView(l.x,l.level,l.z,l.reach))continue;draw(cachedLakeMesh(l),0,0,0,1,1,1,l.upper?[.18,.49,.52]:[.16,.43,.47],0,0,6);}
 for(const l of worldLakes){if(Math.hypot(l.x-eye[0],l.z-eye[2])>l.reach+55||Math.abs(eye[1]-l.level)>65)continue;
  if(l.fall){const f=l.fall;if(Math.hypot(f.x-eye[0],f.z-eye[2])<100){const key=l.id+'-fall';if(!l.fallMesh){const p=[],n=[],ix=[];for(let i=0;i<=24;i++){const t=i/24,w=f.width*(.50+.10*Math.sin(t*5)),z=f.z+.20+Math.sin(t*Math.PI)*.36;p.push(f.x-w,f.level-t*f.height,z,f.x+w,f.level-t*f.height,z);n.push(0,0,1,0,0,1);if(i<24){const a=i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}l.fallMesh??=mesh(p,n,ix);}
   draw(l.fallMesh,0,0,0,1,1,1,[.44,.78,.86],0,0,6);
   for(let i=0;i<(software?6:16);i++){const t=(time*.7+i*.137)%1,x=f.x+Math.sin(i*2.4)*f.width*.40,z=f.z+.28+Math.sin(t*Math.PI)*.4;draw(sphere,x,f.level-t*f.height,z,.07,.24+.22*t,.06,[.78,.94,.98],0,0,8);}
   for(let i=0;i<5;i++){const pulse=(time*.6+i*.21)%1;draw(rippleRing,f.x+Math.sin(i*3)*f.width*.5,l.level+.045,f.z+.6, .3+pulse*1.8,1,.2+pulse*1.1,[.68,.88,.89]);draw(sphere,f.x+Math.sin(time+i*2)*f.width*.5,l.level+.15+Math.sin(time*1.5+i)*.1,f.z+.6,.5,.12,.35,[.77,.91,.91]);}
  }}
  for(let i=0;i<16;i++){const a=i*2.399+l.seed,x=l.x+Math.cos(a)*l.w,z=l.z+Math.sin(a)*l.d;if(Math.hypot(x-eye[0],z-eye[2])>55)continue;const d=lakeDistance(l,x,z);if(d<.3||d>3.7)continue;const y=surfaceHeight(x,z);for(let j=0;j<3;j++)draw(sceneryModels.cylinder,x+Math.sin(j*2)*.15,y+.4+j*.06,z+Math.cos(j*2)*.15,.025,.42+j*.06,.025,[.36,.49,.25],0,0,4);if(i%3===0)draw(sceneryModels.stone,x+.6,y+.13,z,.42,.25,.35,[.46,.53,.48],a,0,3);}
 }
}
function drawLakeMap(ctx,pos,scale,local=false){
 if(local||atlasLayer==='sky')return;
 const rows=local?lakeFeatures.filter(l=>Math.hypot(l.x-player.x,l.z-player.z)<l.reach+60):lakeFeatures;
 for(const l of rows){if(l.upper)continue;const step=Math.max(local?1.3:3,1.4/scale),r=l.reach;ctx.fillStyle='#53b3cc';for(let x=l.x-r;x<l.x+r;x+=step)for(let z=l.z-r;z<l.z+r;z+=step)if(lakeDistance(l,x+step/2,z+step/2)<0){const [a,b]=pos(x,z),[c,d]=pos(x+step,z+step);ctx.fillRect(Math.min(a,c),Math.min(b,d),Math.abs(c-a)+.3,Math.abs(d-b)+.3);}}
}
function migrateLakeSave(s){
 if(s.hydrology===HYDROLOGY_REV)return;const p=s.player;if(p&&!p.area&&!p.cave&&p.y<100&&lakesNear(p.x,p.z).some(l=>lakeDistance(l,p.x,p.z)<7||l.fall&&Math.hypot(p.x-l.fall.x,p.z-l.fall.sourceZ)<40)){const water=lakeWaterAt(p.x,p.z,p.y),floor=surfaceHeight(p.x,p.z);if(water&&p.y<water.level+1.2){p.y=Math.max(floor,water.level-FLOAT_DEPTH);p.swimming=floor<water.level-FLOAT_DEPTH;p.grounded=!p.swimming;p.vy=p.vx=p.vz=0;p.fallPeak=p.y;s.climb=s.mantle=null;}else if(p.y<floor){p.y=floor;p.vy=0;p.grounded=true;p.fallPeak=floor;s.climb=s.mantle=null;}}
 for(const row of [...(s.itemDrops||[]),...(s.survival?.loot||[]).map(r=>r[1])]){if(!row||row.area||row.cave||row.y>100||!lakeBlocksScenery(row.x,row.z))continue;row.y=surfaceHeight(row.x,row.z)+.16;}
 s.hydrology=HYDROLOGY_REV;
}

function lakeTerrainTint(x,z,color){for(const l of lakesNear(x,z)){const d=lakeDistance(l,x,z);if(d<4&&d>-2){const weight=(1-smoothEdge(0,4,Math.abs(d)))*.7;return color.map((v,i)=>v*(1-weight)+[.60,.59,.40][i]*weight);}}return color;}

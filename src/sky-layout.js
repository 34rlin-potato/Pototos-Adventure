// Deterministic scenery upgrade. Keep original destination IDs and retain the old layout for save migration.
const SKY_LAYOUT_REV=2,skyLayoutOldBridges=[];
function skyOutline(p){const n=p.fragment?24:80,phase=(p.seed||47)*.001;return Array.from({length:n},(_,i)=>{const a=i*Math.PI*2/n,axes=Math.min(Math.abs(Math.sin(a)),Math.abs(Math.cos(a))),r=p.legacy?1:Math.max(.91+.07*Math.sin(a*3+phase)+.055*Math.cos(a*5-phase)+.025*Math.sin(a*9+phase),1.02-.5*axes);return [Math.cos(a)*p.w*r,Math.sin(a)*p.d*r];});}
function skyEdgeDistance(p,dx,dz){const outline=p.outline||(p.outline=skyOutline(p)),a=(Math.atan2(dz/p.d,dx/p.w)+Math.PI*2)%(Math.PI*2),i=Math.floor(a/(Math.PI*2)*outline.length),u=outline[i],v=outline[(i+1)%outline.length],ex=v[0]-u[0],ez=v[1]-u[1],den=dx*ez-dz*ex;return Math.abs(den)>1e-8?(u[0]*ez-u[1]*ex)/den:0;}
function skyFootprintContains(p,x,z,pad=0){const dx=x-p.x,dz=z-p.z,r=Math.hypot(dx,dz);return r<1e-8||r<=skyEdgeDistance(p,dx/r,dz/r)+pad;}
function bridgeContains(s,x,z,pad=0){const co=Math.cos(s.angle||0),si=Math.sin(s.angle||0),dx=x-s.x,dz=z-s.z;return Math.abs(dx*co-dz*si)<s.halfWidth+pad&&Math.abs(dx*si+dz*co)<s.halfLength+pad;}
function bridgeBox(x,y,z,halfWidth,halfLength,angle,height,kind){const co=Math.cos(angle),si=Math.sin(angle);return {x,z,w:Math.abs(co)*halfWidth+Math.abs(si)*halfLength,d:Math.abs(si)*halfWidth+Math.abs(co)*halfLength,bottom:y-height,top:y,kind,bridgeFrame:{angle,halfWidth,halfLength}};}
function upgradeSkyArchipelago(){
 for(const b of skyBridges)skyLayoutOldBridges.push({island:b.a.id,segments:b.segments.map(s=>({...s}))});
 const full=[launchIsland,...frontierSky],all=[...full,...skyFragments];for(const p of all)p.previousSky={id:p.id,x:p.x,y:p.y,z:p.z,w:p.w,d:p.d,seed:p.seed,fragment:p.fragment,legacy:p.legacy};
 const giants=frontierSky.filter(p=>p.giant),mega=[[-780,-780,650,570],[780,780,570,650],[780,-780,600,550],[-780,780,540,620]],placed={large:[],giant:[]};
 const fit=(p,group)=>{const random=frontierRandom(p.seed^0x29b561),pad=18,valid=()=>placed[group].every(q=>Math.abs(p.x-q.x)>1.1*(p.w+q.w)+pad||Math.abs(p.z-q.z)>1.1*(p.d+q.d)+pad);p.x=Math.max(-1570+p.w*1.1,Math.min(1570-p.w*1.1,p.x));p.z=Math.max(-1570+p.d*1.1,Math.min(1570-p.d*1.1,p.z));for(let tries=0;!valid()&&tries<1200;tries++){p.x=(-1+2*random())*(1570-p.w*1.1);p.z=(-1+2*random())*(1570-p.d*1.1);}placed[group].push(p);};
 for(const [i,p] of frontierSky.entries()){
  if(p.crystal)continue;
  if(p.giant){const j=giants.indexOf(p);if(j<mega.length){[p.x,p.z,p.w,p.d]=mega[j];p.y=1430+(j%2)*30;p.mega=true;}else{p.w=Math.max(p.w,170+p.seed%155);p.d=Math.max(p.d,135+(p.seed>>>7)%140);p.y=1170+p.seed%20;fit(p,'giant');}}
  else if(i%19===13){p.w=Math.max(p.w,85+p.seed%95);p.d=Math.max(p.d,64+(p.seed>>>7)%95);p.y=950+p.seed%24;p.large=true;fit(p,'large');}
 }
 for(const p of skyFragments){const random=frontierRandom(p.seed^0x4719a),small=random()<.78;p.w=small?.36+random()*1.9:3.2+random()*8;p.d=small?.34+random()*1.9:p.w*(.6+random()*.5);const parent=full.find(q=>q.id===p.parent),old=parent?.previousSky;if(!parent||!old)continue;const a=Math.atan2(p.z-old.z,p.x-old.x),base=Math.max(parent.w,parent.d)*1.12+6;let found=false;
  for(let tries=0;tries<24;tries++){const angle=a+tries*2.399,reach=base+random()*14;p.x=parent.x+Math.cos(angle)*reach;p.z=parent.z+Math.sin(angle)*reach;p.y=parent.y+(p.previousSky.y-old.y);if(Math.abs(p.x)>1570||Math.abs(p.z)>1570)continue;if(full.some(q=>q!==parent&&p.y>q.y-Math.min(135,15+Math.max(q.w,q.d)*.52)-4&&p.y<q.y+5&&skyFootprintContains(q,p.x,p.z,Math.max(p.w,p.d)+3)))continue;found=true;break;}
  if(!found){p.x=p.previousSky.x;p.z=p.previousSky.z;p.y=800;}
 }
 frontierSkyIndex.clear();for(const p of [...frontierSky,...skyFragments])for(let x=Math.round((p.x-p.w*1.12)/128);x<=Math.round((p.x+p.w*1.12)/128);x++)for(let z=Math.round((p.z-p.d*1.12)/128);z<=Math.round((p.z+p.d*1.12)/128);z++){const key=x+','+z;if(!frontierSkyIndex.has(key))frontierSkyIndex.set(key,[]);frontierSkyIndex.get(key).push(p);}
 skyBridges.length=0;skyBridgeGrid.clear();buildStraightSkyBridges(full);
}
function skyBridgeArrivalClear(p,x,z){let dx=x-p.x,dz=z-p.z;for(let i=0;i<(p.turn||0);i++)[dx,dz]=[dz,-dx];return Math.max(Math.abs(dx/(p.sx||1)),Math.abs(dz/(p.sz||1)))>22;}
function buildStraightSkyBridges(islands){
 const used=new Map();for(const p of islands){if((used.get(p.id)||0)>=2)continue;
  const choices=islands.filter(q=>q!==p&&(used.get(q.id)||0)<2&&!skyBridges.some(b=>b.a===q&&b.b===p)).map(q=>{const length=Math.hypot(q.x-p.x,q.z-p.z),dx=(q.x-p.x)/length,dz=(q.z-p.z)/length,from=skyEdgeDistance(p,dx,dz),to=skyEdgeDistance(q,-dx,-dz),gap=length-from-to;return {q,dx,dz,from,to,gap};}).filter(v=>v.gap>8&&v.gap<200&&Math.abs(v.q.y-p.y)<16&&Math.abs(v.q.y-p.y)/(v.gap+.5)<.065&&skyBridgeArrivalClear(p,p.x+v.dx*(v.from-.25),p.z+v.dz*(v.from-.25))&&skyBridgeArrivalClear(v.q,v.q.x-v.dx*(v.to-.25),v.q.z-v.dz*(v.to-.25))).sort((a,b)=>a.gap-b.gap);
  for(const v of choices.slice(0,6)){const {q,dx,dz,from,to}=v,points=[[p.x+dx*(from-.25),p.z+dz*(from-.25)],[q.x-dx*(to-.25),q.z-dz*(to-.25)]],length=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]),n=Math.max(2,Math.ceil(Math.max(length/1.4,Math.abs(q.y-p.y)/.10))),angle=Math.atan2(dx,dz),segments=[];
   for(let i=0;i<n;i++){const t=(i+.5)/n,halfLength=length/n/2+.04,halfWidth=1.7,co=Math.cos(angle),si=Math.sin(angle);segments.push({x:points[0][0]+dx*length*t,z:points[0][1]+dz*length*t,y:p.y+(q.y-p.y)*t,angle,halfLength,halfWidth,w:Math.abs(co)*halfWidth+Math.abs(si)*halfLength,d:Math.abs(si)*halfWidth+Math.abs(co)*halfLength,rail:i>2&&i<n-3});}
   if(segments.some(s=>islands.some(r=>r!==p&&r!==q&&Math.abs(r.y-s.y)<Math.min(135,15+Math.max(r.w,r.d)*.52)+5&&r.y>=s.y-4&&skyFootprintContains(r,s.x,s.z,4))))continue;
   if(segments.some(s=>(skyBridgeGrid.get(Math.floor(s.x/64)+','+Math.floor(s.z/64))||[]).some(b=>b.segments.some(t=>Math.hypot(t.x-s.x,t.z-s.z)<4.6&&Math.abs(t.y-s.y)<3))))continue;
   const b={id:'bridge-'+skyBridges.length,a:p,b:q,points,segments,y:(p.y+q.y)/2,x:(points[0][0]+points[1][0])/2,z:(points[0][1]+points[1][1])/2};skyBridges.push(b);used.set(p.id,(used.get(p.id)||0)+1);used.set(q.id,(used.get(q.id)||0)+1);
   for(const s of segments)for(let x=Math.floor((s.x-s.w-3)/64);x<=Math.floor((s.x+s.w+3)/64);x++)for(let z=Math.floor((s.z-s.d-3)/64);z<=Math.floor((s.z+s.d+3)/64);z++){const key=x+','+z;if(!skyBridgeGrid.has(key))skyBridgeGrid.set(key,[]);if(!skyBridgeGrid.get(key).includes(b))skyBridgeGrid.get(key).push(b);}break;
  }
 }
}
function migrateSkyLayoutSave(s){
 if(s.skyLayout===SKY_LAYOUT_REV)return;const islands=[launchIsland,...frontierSky,...skyFragments],move=(point)=>{if(!point||point.area&&point.area!=='world'||point.cave||!Number.isFinite(point.y)||point.y<600)return false;
  const p=islands.filter(p=>{const old=p.previousSky;return old&&Math.abs(point.x-old.x)<old.w*1.12+2&&Math.abs(point.z-old.z)<old.d*1.12+2&&point.y>old.y-160&&point.y<old.y+12&&skyFootprintContains(old,point.x,point.z,1);}).sort((a,b)=>Math.abs(point.y-a.previousSky.y)-Math.abs(point.y-b.previousSky.y))[0];
  if(p){const old=p.previousSky;point.x+=p.x-old.x;point.z+=p.z-old.z;point.y+=p.y-old.y;if(!skyFootprintContains(p,point.x,point.z,.1)){point.x=p.x;point.z=p.z;point.y=p.y+.16;}return true;}
  const bridge=skyLayoutOldBridges.find(b=>b.segments.some(t=>Math.abs(point.y-t.y)<1.2&&Math.abs(point.x-t.x)<t.w+.35&&Math.abs(point.z-t.z)<t.d+.35));if(bridge){const target=islands.find(p=>p.id===bridge.island);point.x=target.x;point.z=target.z;point.y=target.y+.04;return true;}return false;
 };
 let relocated=move(s.player);for(const item of s.itemDrops||[])move(item);for(const web of [...s.webs||[],...s.webDrops||[]])move(web);for(const [,loot] of s.survival?.loot||[])move(loot);
 for(const enemy of s.enemies||[]){const site=enemy.id>=1000&&enemy.id<1000000?expeditionSiteByEnemyId(enemy.id):null;if(!site?.vast||!site.previousSky)continue;const old=site.previousSky;for(const [x,z] of [['x','z'],['homeX','homeZ']]){if(Number.isFinite(enemy[x]))enemy[x]+=site.x-old.x;if(Number.isFinite(enemy[z]))enemy[z]+=site.z-old.z;}if(Number.isFinite(enemy.y))enemy.y+=site.y-old.y;if(Number.isFinite(enemy.homeY))enemy.homeY+=site.y-old.y;}
 if(s.flight){const target=islands.find(p=>p.id===s.flight.target);if(target){Object.assign(s.player,{x:target.x,y:target.y,z:target.z});relocated=true;}s.flight=null;}
 if(relocated){s.climb=null;s.mantle=null;s.player.vx=s.player.vy=s.player.vz=0;s.player.fallPeak=s.player.y;s.player.grounded=true;s.player.gliding=false;s.skyRelocated=true;}
 s.skyLayout=SKY_LAYOUT_REV;
}

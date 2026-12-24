// Single Potato travelers and rescue state. Shops retain their existing residents and routines.
var civilianDefs=[],civilianById=new Map(),civilianStates=new Map(),civilianTrenches=new Map(),civilianTrenchGrid=new Map(),civilianRevive=null,civilianClock=0,civilianJobs=new Map();
function civilianEnabled(){return !room&&!arenaMode();}
function civilianHash(text){let n=2166136261;for(const c of String(text))n=Math.imul(n^c.charCodeAt(0),16777619);return n>>>0;}
function civilianHomePose(d,index){
 if(d.site?.civilization)return civilizationResidentHome(d.site,index);
 const x=d.x+(index===1?-5:5),z=d.z+7;return {x,z,y:d.sky?skyTopHeight(d.site,x,z):surfaceHeight(x,z),angle:0,walkBlend:0,walkPhase:0};
}
function initializeCivilianWorld(){
 civilianDefs=[];civilianById.clear();civilianTrenchGrid.clear();
 const sites=[{id:'acorn-crossing',x:village.x,z:-104,acorn:true},...expeditionSites.filter(p=>p.type==='village'),...CIVILIZATIONS.flatMap(c=>c.settlements.filter(p=>p.vast))],seen=new Set();
 for(const p of sites){if(seen.has(p.id)||civilianDefs.length>=96)continue;seen.add(p.id);const c=civilizationOf(p),d={id:String(p.id),site:p.acorn?null:p,x:p.x,z:p.z,sky:Boolean(p.vast),rx:p.acorn?30:Math.max(32,p.r*1.45||32,27*(p.sx||1)),rz:p.acorn?25:Math.max(30,p.r*1.4||30,25*(p.sz||1)),seed:civilianHash(p.id),color:c?.color||[.48,.65,.41],kind:c?.id||'forest',name:p.cultureName||p.name||'Acorn Crossing'};
  civilianDefs.push(d);civilianById.set(d.id,d);
  if(!d.sky)for(let x=Math.floor((d.x-d.rx-7)/128);x<=Math.floor((d.x+d.rx+7)/128);x++)for(let z=Math.floor((d.z-d.rz-7)/128);z<=Math.floor((d.z+d.rz+7)/128);z++){const key=x+','+z;if(!civilianTrenchGrid.has(key))civilianTrenchGrid.set(key,[]);civilianTrenchGrid.get(key).push(d);}
 }
 resetCivilianWorld();
}
function freshCivilian(d,index){const h=civilianHomePose(d,index),seed=civilianHash(d.id+':'+index),guard=seed%3===0;return {id:d.id+':'+index,home:d.id,index,x:h.x,y:h.y,z:h.z,angle:h.angle||0,hp:guard?6:4,maxHP:guard?6:4,damage:guard?1.5:1,role:guard?'Wayfarer guard':'Traveling villager',phase:'home',depart:worldTime+20+seed%65,path:[],waypoint:0,returning:false,blocked:0,stride:0,swing:0,cd:0,tell:0,inv:0,hit:0,downAt:0,recoverAt:0,knockouts:0,rewarded:0,nextReward:0,pending:null,build:0,buildClock:0};}
function resetCivilianWorld(){
 if(!civilianDefs?.length)return;civilianRevive=null;civilianClock=0;civilianJobs.clear();civilianStates.clear();civilianTrenches.clear();
 for(const d of civilianDefs){civilianTrenches.set(d.id,4095^585);for(const i of [1,2]){const s=freshCivilian(d,i);s.depart-=worldTime;civilianStates.set(s.id,s);}}
 invalidateCivilianTerrain();
}
function invalidateCivilianTerrain(d=null){
 const near=key=>{if(!d)return true;const [x,z]=String(key).split(',').map(Number);return Math.abs(x-d.x)<d.rx+40&&Math.abs(z-d.z)<d.rz+40;};
 for(const cache of [landscape,detailedPlantTiles,distantLandscape])for(const [key,value] of cache)if(near(key)){
  const meshes=value?.v?[value]:Object.values(value||{}).filter(m=>m?.v);if(!software)for(const m of meshes)for(const k of ['a','b','c','tint'])if(m[k])gl.deleteBuffer(m[k]);cache.delete(key);
 }
 boundMesh=null;if(typeof atlasTerrainKey!=='undefined')atlasTerrainKey='';if(typeof miniTerrainOrigin!=='undefined')miniTerrainOrigin=null;
}
function civilianTrenchProbe(x,z){
 if(!civilianTrenchGrid?.size)return null;
 for(const d of civilianTrenchGrid.get(Math.floor(x/128)+','+Math.floor(z/128))||[]){
  const u=x-d.x,v=z-d.z,a=Math.atan2(v/d.rz,u/d.rx),edge=(Math.hypot(u/d.rx,v/d.rz)-1-.018*Math.sin(a*3+d.seed%9))*Math.min(d.rx,d.rz);
  if(Math.abs(edge)>3.1)continue;
  // Wide, level northern/southern and eastern crossings, plus the original village road.
  if(Math.abs(u)<2.8||u>0&&Math.abs(v)<2.8||d.id==='acorn-crossing'&&villagePathDistance(x,z)<3.3)continue;
  if(walkCaveAt(x,z)||houseAt(x,z)||[...villageBuildings,...FRIEND_HOMES].some(h=>Math.abs(x-h.x)<h.w+1.3&&Math.abs(z-h.z)<h.d+2.6)||gems.some(g=>Math.hypot(x-g.x,z-g.z)<5)||sideQuests.some(q=>Math.hypot(x-q.x,z-q.z)<4))continue;
  const section=Math.floor(((a+Math.PI*2)%(Math.PI*2))/(Math.PI*2)*12),mask=room?4095:civilianTrenches.get(d.id)??4095;
  if(!(mask&(1<<section)))continue;
  const depth=1.6*(1-smoothEdge(.35,3.1,Math.abs(edge)));return {d,depth,edge,section};
 }return null;
}
function civilianTrenchHeight(x,z,base){const p=civilianTrenchProbe(x,z);if(!p||base<.5||typeof lakeWaterAt==='function'&&lakeWaterAt(x,z,base))return base;return base-p.depth;}
function civilianTrenchFineTile(x,z){return civilianTrenchGrid?.size&&[...civilianTrenchGrid.get(Math.floor((x+4)/128)+','+Math.floor((z+4)/128))||[]].some(d=>Math.abs(Math.hypot((x+4-d.x)/d.rx,(z+4-d.z)/d.rz)-1)*Math.min(d.rx,d.rz)<10);}
function civilianVillageSafe(x,z){return civilianDefs?.some(d=>!d.sky&&Math.hypot((x-d.x)/d.rx,(z-d.z)/d.rz)<.82);}
function civilianGround(s,x,z){
 const d=civilianById.get(s.home);if(d?.sky){if(!skyContains(d.site,x,z,-.6))return null;return skyTopHeight(d.site,x,z);}
 if(Math.abs(x)>WORLD_EDGE-3||Math.abs(z)>WORLD_EDGE-3||walkCaveAt(x,z)||wellDistance(x,z)<well.radius+1)return null;
 const y=surfaceHeight(x,z),water=typeof worldWaterAt==='function'?worldWaterAt(x,z,y):null;if(water&&y<water.level+.12||inOcean(x,z))return null;
 return Math.max(y,typeof naturalSmallRockSupport==='function'?naturalSmallRockSupport(x,z,{...s,y:y+.5}):y);
}
function civilianClear(s,x,z,y){if(!Number.isFinite(y))return false;const actor={...s,x,z,y:y+.03,area:null,caveLayer:null};return [[0,0],[.2,0],[-.2,0],[0,.2],[0,-.2]].every(([dx,dz])=>!collides(x+dx,z+dz,actor));}
function civilianSegmentClear(s,a,b){const length=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(length/.65));let y=a.y;
 for(let i=1;i<=n;i++){const t=i/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,h=civilianGround(s,x,z);if(!civilianClear(s,x,z,h)||Math.abs(h-y)>.7)return false;y=h;}return true;
}
function* civilianRouteSearch(s,target){
 const step=4,start={x:s.x,y:s.y,z:s.z},tx=Math.round(target.x/step),tz=Math.round(target.z/step),sx=Math.round(s.x/step),sz=Math.round(s.z/step),key=(x,z)=>x+','+z,open=[{x:sx,z:sz,g:0,f:0}],nodes=new Map(),closed=new Set();nodes.set(key(sx,sz),{x:sx,z:sz,g:0,y:s.y,parent:null});let finish=null;
 for(let count=0;open.length&&count<1800;count++){
  yield;
  let at=0;for(let i=1;i<open.length;i++)if(open[i].f<open[at].f)at=i;const q=open.splice(at,1)[0],k=key(q.x,q.z);if(closed.has(k))continue;closed.add(k);const n=nodes.get(k);
  if(Math.hypot(q.x-tx,q.z-tz)<1.5){finish=k;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const nx=q.x+dx,nz=q.z+dz,nk=key(nx,nz);if(closed.has(nk)||Math.hypot(nx-sx,nz-sz)>70)continue;const x=nx*step,z=nz*step,y=civilianGround(s,x,z);if(!civilianClear(s,x,z,y)||Math.abs(y-n.y)>2.6||!civilianSegmentClear(s,{x:q.x*step,y:n.y,z:q.z*step},{x,y,z}))continue;
   const g=n.g+Math.hypot(dx,dz)+Math.abs(y-n.y)*.2+(civilianTrenchProbe(x,z)?3:0);if(nodes.has(nk)&&nodes.get(nk).g<=g)continue;
   nodes.set(nk,{x:nx,z:nz,y,g,parent:k});open.push({x:nx,z:nz,g,f:g+Math.hypot(nx-tx,nz-tz)});
  }
 }
 if(!finish)return [];const path=[];for(let k=finish;k;k=nodes.get(k).parent){const n=nodes.get(k);path.push({x:n.x*step,y:n.y,z:n.z*step});}path.reverse();path[0]=start;const goal={x:target.x,z:target.z,y:civilianGround(s,target.x,target.z)};if(civilianClear(s,goal.x,goal.z,goal.y)&&civilianSegmentClear(s,path[path.length-1],goal))path.push(goal);if(path.length>128)return [];if(path[1]&&!civilianSegmentClear(s,start,path[1]))return [];return path.slice(0,128);
}
// The synchronous wrapper is useful for offline validation; gameplay advances eight nodes per tick.
function civilianRoute(s,target){const search=civilianRouteSearch(s,target);let r;do{r=search.next();}while(!r.done);return r.value;}
function civilianQueueRoute(s,target,mode='travel',attempt=0){
 if(civilianJobs.size>=12&&!civilianJobs.has(s.id)){s.depart=worldTime+4;return false;}
 civilianJobs.set(s.id,{search:civilianRouteSearch({...s},target),target,mode,attempt});s.phase='planning';s.walkBlend=0;return true;
}
function civilianQueueTrip(s,attempt=0){const d=civilianById.get(s.home),seed=civilianHash(s.id+':'+Math.floor(worldTime/480)),a=(seed%628)/100+attempt*1.7,r=d.sky?Math.min(d.site.w,d.site.d)*.54:60+(seed+attempt*31)%105;return civilianQueueRoute(s,{x:d.x+Math.cos(a)*r,z:d.z+Math.sin(a)*r},'travel',attempt);}
function stepCivilianJobs(){
 const startedAt=Date.now(),ids=[...civilianJobs.keys()].filter(id=>{const s=civilianStates.get(id);return s&&Math.hypot(s.x-player.x,s.z-player.z)<160;});
 for(let n=0;n<8&&ids.length;n++){if(n&&Date.now()-startedAt>=3)break;const id=ids[n%ids.length],job=civilianJobs.get(id);if(!job)continue;const s=civilianStates.get(id),result=job.search.next();if(!result.done)continue;civilianJobs.delete(id);
  if(result.value.length>2){s.path=result.value;s.waypoint=1;s.phase=job.mode;s.returning=job.mode==='return';s.blocked=0;}
  else if(job.mode==='travel'&&job.attempt<3)civilianQueueTrip(s,job.attempt+1);else{s.phase='planning';s.depart=worldTime+15;s.planMode=job.mode==='return'?'return':'travel';}
 }
}
function civilianPlanTrip(s){
 const d=civilianById.get(s.home),seed=civilianHash(s.id+':'+Math.floor(worldTime/480));let path=[];
 for(let attempt=0;attempt<4&&!path.length;attempt++){const a=(seed%628)/100+attempt*1.7,r=d.sky?Math.min(d.site.w,d.site.d)*.54:60+(seed+attempt*31)%105,x=d.x+Math.cos(a)*r,z=d.z+Math.sin(a)*r;path=civilianRoute(s,{x,z});}
 if(path.length<3){s.depart=worldTime+35;s.phase='home';return false;}s.path=path;s.waypoint=1;s.phase='travel';s.returning=false;s.blocked=0;return true;
}
function civilianMove(s,dx,dz,enemy=false){
 const length=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(length/.14));let moved=0;
 for(let i=0;i<steps;i++){const x=s.x+dx/steps,z=s.z+dz/steps,y=enemy?surfaceHeight(x,z):civilianGround(s,x,z);if(!civilianClear(s,x,z,y)||Math.abs(y-s.y)>.30||enemy&&(civilianTrenchProbe(x,z)?.depth>.5||civilianVillageSafe(x,z)))break;s.x=x;s.z=z;s.y=y;moved+=length/steps;}
 s.stride=(s.stride||0)+moved*5;s.walkBlend=moved>.001?.75:0;return moved;
}
function civilianWalkToward(s,target,speed,dt,enemy=false){const dx=target.x-s.x,dz=target.z-s.z,d=Math.hypot(dx,dz);if(d<.2){s.walkBlend=0;return d;}
 const a=Math.atan2(dx,dz);s.angle=smoothTurn(s.angle||0,a,dt*2);let moved=civilianMove(s,dx/d*Math.min(d,speed*dt),dz/d*Math.min(d,speed*dt),enemy);
 if(moved<speed*dt*.15)for(const offset of [.65,-.65,1.2,-1.2]){const x=Math.sin(a+offset)*speed*dt,z=Math.cos(a+offset)*speed*dt;if(civilianMove(s,x,z,enemy)>.01){moved=.1;break;}}
 s.blocked=moved>.01?0:(s.blocked||0)+dt;return d;
}
function civilianCanFight(e,s,range=2.1){return e.hp>0&&s.hp>0&&Math.abs(enemyBase(e)-s.y)<1.8&&Math.hypot(e.x-s.x,e.z-s.z)<range&&meleeSightClear({...e,y:enemyBase(e)},s);}
function civilianKnockout(s,e){
 if(s.phase==='fainted')return;civilianJobs.delete(s.id);s.hp=0;s.phase='fainted';s.downAt=worldTime;s.recoverAt=worldTime+95;s.knockouts++;s.swing=s.tell=0;s.walkBlend=0;
 e.villagerVictoryUntil=worldTime+3.2;e.villagerTarget=null;e.windup=e.charge=0;
 burst(s.x,s.y+.7,s.z,[.96,.82,.56]);if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();
}
function civilianHit(s,e,amount){if(s.inv>0||s.hp<=0)return;s.hp=Math.max(0,s.hp-amount);s.hit=.35;s.inv=.5;if(!s.hp)civilianKnockout(s,e);}
function civilianDamageEnemy(s,e){
 if(e.hp<=0)return;e.hp=Math.max(0,e.hp-s.damage);e.hit=.18;e.windup=e.charge=0;
 burst(e.x,enemyBase(e)+.7,e.z,[.96,.76,.50]);
 if(e.hp<=0){if(e.id>=1000&&!e.fieldBoss){expeditionState.defeated.add(e.id);expeditionEnemyMemory.delete(e.id);}dropEnemySword(e);s.cd=1.1;s.tell=0;if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();}
}
function civilianEnemyStep(e,dt){
 if(!civilianEnabled()||e.guardian||e.fieldBoss||e.id===SHRINE_BOSS_ID)return false;
 if(e.villagerVictoryUntil>worldTime){if(e.hit>0||Math.hypot(player.x-e.x,player.z-e.z)<4){e.villagerVictoryUntil=0;return false;}e.angle+=(dt*3.8);e.stride=(e.stride||0)+dt*9;return true;}
 const candidates=[...civilianStates.values()].filter(s=>s.hp>0&&s.phase!=='home'&&Math.abs(s.y-enemyBase(e))<2.3&&Math.hypot(s.x-e.x,s.z-e.z)<13&&!civilianVillageSafe(s.x,s.z));
 candidates.sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z));const s=candidates[0];if(!s){e.villagerTarget=null;return false;}
 const distance=Math.hypot(e.x-s.x,e.z-s.z),playerDistance=Math.hypot(player.x-e.x,player.z-e.z);if(playerDistance<distance*.8&&Math.abs(player.y-enemyBase(e))<3){e.villagerTarget=null;return false;}
 if(e.villagerTarget!==s.id){e.villagerTarget=s.id;e.windup=e.charge=0;e.special=null;}if(e.hit>0){e.windup=0;return true;}
 const combat=enemyCombatSpec(e);e.attackMotion=Math.max(0,(e.attackMotion||0)-dt);e.angle=smoothTurn(e.angle||0,Math.atan2(s.x-e.x,s.z-e.z),dt*2);e.y=enemyBase(e);
 if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(!e.windup){e.cd=combat.gap;e.attackMotion=.38;if(civilianCanFight(e,s))civilianHit(s,e,combat.damage);}return true;}
 if(civilianCanFight(e,s)){if(e.cd<=0)e.windup=combat.tell;return true;}
 if(Math.hypot(e.x-e.homeX,e.z-e.homeZ)<65)civilianWalkToward(e,s,2.2*combat.pace,dt,true);return true;
}
function civilianBuildTarget(s){const d=civilianById.get(s.home);if(d.sky)return null;const mask=civilianTrenches.get(d.id)??4095;for(let i=0;i<12;i++)if(!(mask&(1<<i))){const a=(i+.5)/12*Math.PI*2;return {x:d.x+Math.cos(a)*(d.rx+4.5),z:d.z+Math.sin(a)*(d.rz+4.5),section:i};}return null;}
function updateCivilian(s,dt){
 s.cd=Math.max(0,s.cd-dt);s.inv=Math.max(0,s.inv-dt);s.hit=Math.max(0,s.hit-dt);s.swing=Math.max(0,s.swing-dt);
 if(s.phase==='fainted'){s.walkBlend=0;if(worldTime>=s.recoverAt){s.hp=s.maxHP*.5;s.phase='return';s.returning=true;s.path=s.path.slice(0,s.waypoint+1).reverse();s.waypoint=1;s.inv=8;}return;}
 const e=enemies.filter(e=>e.hp>0&&!e.fieldBoss&&!e.guardian&&e.id!==SHRINE_BOSS_ID&&Math.abs(enemyBase(e)-s.y)<2.3&&Math.hypot(e.x-s.x,e.z-s.z)<15&&meleeSightClear({...e,y:enemyBase(e)},s)).sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z))[0];
 if(e&&s.phase!=='home'){
  civilianJobs.delete(s.id);if(s.phase==='planning')s.phase='travel';
  const spec=enemyCombatSpec(e),distance=Math.hypot(e.x-s.x,e.z-s.z);s.angle=smoothTurn(s.angle,Math.atan2(e.x-s.x,e.z-s.z),dt*2);s.fear=spec.level>=5;
  if(s.tell>0){s.tell=Math.max(0,s.tell-dt);s.swing=.16;if(!s.tell&&civilianCanFight(e,s))civilianDamageEnemy(s,e);return;}
  if(distance<1.9){if(s.cd<=0){s.tell=.35;s.cd=1.1;}s.walkBlend=0;return;}
  if(s.fear&&distance<6){civilianWalkToward(s,{x:s.x+(s.x-e.x),z:s.z+(s.z-e.z)},1.8,dt);return;}
  if(distance<10){civilianWalkToward(s,e,2.0,dt);return;}
 }
 s.fear=false;
 if(s.phase==='planning'){if(!civilianJobs.has(s.id)&&worldTime>=s.depart){if(s.planMode==='return')civilianQueueRoute(s,civilianHomePose(civilianById.get(s.home),s.index),'return');else civilianQueueTrip(s);}return;}
 if(s.phase==='home'){
  const d=civilianById.get(s.home),home=civilianHomePose(d,s.index);Object.assign(s,{x:home.x,y:home.y,z:home.z,angle:home.angle||0,walkBlend:home.walkBlend||0,stride:home.walkPhase||0});
  if(worldTime<s.depart)return;
  const build=s.index===1?civilianBuildTarget(s):null;if(build){s.build=build.section;s.buildClock=0;if(civilianQueueRoute(s,build,'building'))return;}
  civilianQueueTrip(s);return;
 }
 if(s.phase==='building'&&s.waypoint>=s.path.length){
  s.walkBlend=0;s.buildClock+=dt;s.swing=.16;s.attackType='punch';
  if(Math.floor(s.buildClock*2)!==Math.floor((s.buildClock-dt)*2))for(let i=0;i<3;i++)particles.push({x:s.x,y:s.y+.1,z:s.z,vx:(i-1)*.25,vy:.5,vz:.15,life:.45,duration:.45,size:.045,floor:s.y,c:[.48,.36,.24]});
  if(s.buildClock>=6){const d=civilianById.get(s.home);civilianTrenches.set(d.id,(civilianTrenches.get(d.id)||0)|(1<<s.build));invalidateCivilianTerrain(d);s.phase='travel';civilianQueueTrip(s);if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();}return;
 }
 const target=s.path[s.waypoint];if(!target){if(!s.returning&&s.path.length>1){s.path.reverse();s.waypoint=1;s.returning=true;s.phase='return';}else{const home=civilianHomePose(civilianById.get(s.home),s.index);if(Math.hypot(s.x-home.x,s.z-home.z)<.3){s.phase='home';s.depart=worldTime+65+(civilianHash(s.id)%60);}else civilianQueueRoute(s,home,'return');}return;}
 if(civilianWalkToward(s,target,2.2,dt)<.24)s.waypoint++;
 if(s.blocked>2.5){const goal=s.path[s.path.length-1];s.blocked=0;civilianQueueRoute(s,goal,s.phase);}
}
function updateCivilianWorld(dt){
 if(!civilianEnabled()||!started||paused||won)return;civilianClock+=dt;if(civilianClock<.05)return;const tick=Math.min(.1,civilianClock);civilianClock=0;stepCivilianJobs();
 const nearby=[...civilianStates.values()].filter(s=>Math.hypot(s.x-player.x,s.z-player.z)<125&&Math.abs(s.y-player.y)<45).slice(0,16);for(const s of nearby)updateCivilian(s,tick);
 if(civilianRevive){const s=civilianStates.get(civilianRevive.id),p=civilianRevive;if(!s||s.phase!=='fainted'||Math.hypot(player.x-s.x,player.z-s.z)>2.7||Math.hypot(player.x-p.x,player.z-p.z)>.85||player.hp<p.hp||player.hp<=0){civilianRevive=null;return;}p.left-=tick;if(p.left<=0){civilianRevive=null;reviveCivilian(s);}}
}
function civilianManaged(p,index){return civilianEnabled()&&index>0&&civilianStates?.has(String(p.id)+':'+index);}
function civilianResidentPose(p,index){if(!civilianManaged(p,index))return null;return civilianPose(civilianStates.get(String(p.id)+':'+index));}
function civilianPose(s){const d=civilianById.get(s.home);return {...s,angle:s.angle||0,area:null,grounded:true,swimming:false,walkPhase:s.stride||0,walkBlend:s.walkBlend||0,swing:s.swing||0,attackType:s.phase==='building'?'punch':'jab',shield:false,shieldPose:0,shieldDisabled:0,parryPose:0,vy:0,vx:0,vz:0,landing:0,dash:0,defeatPose:s.phase==='fainted'?smoothEdge(0,.7,worldTime-s.downAt):0,civilBody:d.color,civilKind:d.kind};}
function civilianActors(x=player.x,z=player.z,range=100){return civilianEnabled()?[...civilianStates.values()].filter(s=>s.hp>0&&Math.abs(s.x-x)<range&&Math.abs(s.z-z)<range).map(civilianPose):[];}
function nearestFaintedCivilian(){return civilianEnabled()&&!player.area&&!player.caveLayer?[...civilianStates.values()].filter(s=>(s.phase==='fainted'||s.pending)&&Math.hypot(s.x-player.x,s.z-player.z)<2.5&&Math.abs(s.y-player.y)<1.8).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z))[0]:null;}
function civilianPrompt(){const s=nearestFaintedCivilian();if(!s)return '';if(civilianRevive?.id===s.id)return 'Helping villager… '+Math.max(0,Math.ceil(civilianRevive.left*10)/10)+'s';return s.phase==='fainted'?'G · Help fallen villager':'G · Collect rescue food';}
function helpCivilian(){const s=nearestFaintedCivilian();if(!s)return false;if(s.pending&&s.phase!=='fainted'){claimCivilianReward(s);return true;}if(!civilianRevive)civilianRevive={id:s.id,left:1.5,x:player.x,z:player.z,hp:player.hp};return true;}
function reviveCivilian(s){
 if(s.phase!=='fainted')return false;s.hp=s.maxHP;s.inv=10;s.phase=s.returning?'return':'travel';s.depart=worldTime+80;s.walkBlend=0;
 if(s.rewarded<s.knockouts&&!s.pending){const ids=['potato','egg','staminaDrink'],id=ids[(civilianHash(s.id)+s.knockouts)%3];s.pending={id,count:id==='staminaDrink'?1:2};s.rewarded=s.knockouts;s.nextReward=worldTime+240;claimCivilianReward(s);}
 burst(s.x,s.y+.8,s.z,[.62,.92,.70]);toast('Villager revived');if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();return true;
}
function claimCivilianReward(s){
 if(!s.pending)return false;const reward=stack(s.pending.id,s.pending.count);storeStack(reward);s.pending=reward.count?{id:reward.id,count:reward.count}:null;inventoryHistory.length=0;refreshInventory();
 if(s.pending)toast('Make room for rescue food');else{toast('Thank you! Rescue food received');if(typeof audioPickup==='function')audioPickup();}if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();return !s.pending;
}
function drawCivilianWorld(eye){
 if(!civilianEnabled()||player.area||player.caveLayer)return;
 for(const s of civilianStates.values()){
  if(Math.hypot(s.x-eye[0],s.z-eye[2])>(software?35:65)||Math.abs(s.y-eye[1])>45)continue;const d=civilianById.get(s.home),p=civilianPose(s),gear=[];gear[0]=s.phase==='building'?null:stack('sword');hero(p,gear,0,d.color);
  if(s.hp>0){const a=s.angle,co=Math.cos(a),si=Math.sin(a);draw(cube,s.x-si*.38,s.y+1.02,s.z-co*.38,.23,.26,.12,[.40,.31,.21],a,0,2);
   if(s.walkBlend>0)for(const k of [-1,0,1])draw(cube,s.x+Math.sin(a)*(.9-Math.abs(k)*.14)+Math.cos(a)*k*.12,s.y+.025,s.z+Math.cos(a)*(.9-Math.abs(k)*.14)-Math.sin(a)*k*.12,.06,.018,.13,[.96,.84,.51],a,0,8);
   if(s.phase==='building'){const dig=Math.sin(worldTime*7)*.16;draw(cube,s.x+co*.5,s.y+.65-dig,s.z-si*.5,.04,.32,.04,[.53,.36,.20],a,0,2);draw(cube,s.x+co*.5,s.y+.27-dig,s.z-si*.5,.13,.14,.035,[.58,.64,.62],a,0,7);}
  }else{const a=worldTime*1.7;for(let i=0;i<3;i++)draw(sphere,s.x+Math.sin(a+i*2.1)*.4,s.y+.65,s.z+Math.cos(a+i*2.1)*.4,.045,.045,.045,[.99,.85,.48],0,0,8);}
  if(s.phase==='fainted'||s.hit>0)drawHealthBar(s.x,s.y+2,s.z,Math.max(.05,s.hp),s.maxHP,eye,.75);
 }
 // Finished crossings receive small timber thresholds and lantern posts, outside the house envelopes.
 for(const d of civilianDefs)if(!d.sky&&Math.hypot(d.x-eye[0],d.z-eye[2])<100)for(const side of [-1,1]){const x=d.x,z=d.z+side*d.rz,y=surfaceHeight(x,z);draw(cube,x,y+.035,z,2.2,.035,3.0,[.54,.41,.27],0,0,2);for(const k of [-1,1]){draw(cube,x+k*2.4,y+.6,z,.05,.6,.05,[.44,.32,.21],0,0,2);draw(sphere,x+k*2.4,y+1.23,z,.10,.13,.10,[.98,.81,.44],0,0,8);}}
}
function civilianMapMarks(mark){if(!civilianEnabled())return;for(const s of civilianStates.values())if(Math.abs(s.y-player.y)<100)mark(s.x,s.z,s.phase==='fainted'?'Help villager':'Traveler',s.phase==='fainted'?'#ef9d7c':'#78c9a8',3);}
function captureCivilianWorld(){return {version:1,trenches:[...civilianTrenches],travelers:[...civilianStates.values()].map(s=>({...s,path:s.path.map(p=>({...p}))}))};}
function validateCivilianSave(input){
 if(input==null)return null;if(!input||input.version!==1||!Array.isArray(input.trenches)||!Array.isArray(input.travelers)||input.trenches.length>96||input.travelers.length>192)throw Error('This world has invalid villager data.');
 const ids=new Set(),rows=[];for(const row of input.travelers){const d=civilianById.get(row.home);if(!d||![1,2].includes(row.index)||row.id!==d.id+':'+row.index||ids.has(row.id)||!['home','planning','travel','return','building','fainted'].includes(row.phase))throw Error('This world has invalid villager data.');ids.add(row.id);
  for(const key of ['x','y','z','angle','hp','maxHP','damage','depart','waypoint','blocked','stride','swing','cd','tell','inv','hit','downAt','recoverAt','knockouts','rewarded','nextReward','build','buildClock'])if(!Number.isFinite(row[key]))throw Error('This world has invalid villager data.');
  if(Math.abs(row.x)>1800||Math.abs(row.z)>1800||row.y< -200||row.y>1800||row.hp<0||row.hp>row.maxHP||row.maxHP>6||row.damage>1.5||row.knockouts<0||row.rewarded>row.knockouts||!Number.isInteger(row.knockouts)||!Number.isInteger(row.rewarded)||!Array.isArray(row.path)||row.path.length>128||row.path.some(p=>!p||![p.x,p.y,p.z].every(Number.isFinite)||Math.abs(p.x)>1800||Math.abs(p.z)>1800)||!Number.isInteger(row.waypoint)||row.waypoint<0||row.waypoint>128||!Number.isInteger(row.build)||row.build<0||row.build>11||row.pending&&(!['potato','egg','staminaDrink'].includes(row.pending.id)||!Number.isInteger(row.pending.count)||row.pending.count<1||row.pending.count>2))throw Error('This world has invalid villager data.');
  const fresh=freshCivilian(d,row.index);if(row.maxHP!==fresh.maxHP||row.damage!==fresh.damage||row.rewarded<0||row.waypoint>row.path.length||row.path.some(p=>p.y< -200||p.y>1800)||(row.phase==='fainted')!==(row.hp===0))throw Error('This world has invalid villager data.');
  const clean={...fresh};for(const k of Object.keys(clean))if(k!=='path'&&k!=='pending'&&Object.hasOwn(row,k)&&typeof row[k]===typeof clean[k])clean[k]=row[k];clean.path=row.path.map(p=>({x:p.x,y:p.y,z:p.z}));clean.returning=row.returning===true;clean.pending=row.pending?{id:row.pending.id,count:row.pending.count}:null;rows.push(clean);
 }
 const seen=new Set();for(const r of input.trenches)if(!Array.isArray(r)||r.length!==2||!civilianById.has(r[0])||seen.has(r[0])||!Number.isInteger(r[1])||r[1]<0||r[1]>4095)throw Error('This world has invalid villager data.');else seen.add(r[0]);
 return {version:1,trenches:input.trenches.map(r=>r.slice()),travelers:rows};
}
function restoreCivilianWorld(data){civilianRevive=null;civilianJobs.clear();for(const d of civilianDefs){civilianTrenches.set(d.id,4095^585);for(const i of [1,2]){const s=freshCivilian(d,i);civilianStates.set(s.id,s);}}if(data){for(const [id,mask] of data.trenches)civilianTrenches.set(id,mask);for(const s of data.travelers)civilianStates.set(s.id,s);}invalidateCivilianTerrain();}

function civilianTrenchCorridor(x,z,radius=.5){return civilianTrenchGrid?.size&&(civilianTrenchGrid.get(Math.floor(x/128)+','+Math.floor(z/128))||[]).some(d=>Math.abs(Math.hypot((x-d.x)/d.rx,(z-d.z)/d.rz)-1)*Math.min(d.rx,d.rz)<3.6+radius);}

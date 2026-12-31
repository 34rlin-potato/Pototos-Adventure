// Invisible axis-aligned boxes. Shape queries are shared by movement and projectiles.
function entityBox(e,kind='actor'){
 let x=e.px??e.x,z=e.pz??e.z,y=e.y,w=.35,h=1.55,d=.35;
 if(kind==='enemy'){w=e===boss?1.4:e.variant?.width??.65;d=w;h=e===boss?3.2:e.variant?.height??1.55;y=Number.isFinite(e.y)?e.y:enemyBase(e);}
 else if(kind==='wildlife'){y=wildlifeHeight(e,x,z)-.24;w=e.kind==='Deer'?.48:e.kind==='Bird'?.22:.32;d=w;h=e.kind==='Deer'?1.25:e.kind==='Bird'?.45:.65;}
 else if(kind==='npc'){w=d=.4;h=1.95;}
 else if(kind==='item'){w=d=.22;h=.44;y=(y??0)-.22;}
 else if(kind==='arrow'){w=d=.06;h=.12;y-=.06;}
 else if(['pearl','wind','shot'].includes(kind)){w=d=kind==='shot'?.20:kind==='wind'?.13:.15;h=w*2;y-=w;}
 y??=typeof enemyBase==='function'?enemyBase(e):0;
 if(![x,y,z,w,h,d].every(Number.isFinite))return null;
 return {min:[x-w,y,z-d],max:[x+w,y+h,z+d]};
}
function boxOverlap(a,b){return a&&b&&a.min.every((v,i)=>v<b.max[i]-1e-6&&a.max[i]>b.min[i]+1e-6);}
// A swept box is a segment against a target box expanded by the moving half extents.
function sweepEntityBox(from,to,half,box,motion=[0,0,0]){
 if(!box||![...from,...to,...half,...motion].every(Number.isFinite))return null;
 let enter=0,leave=1;
 for(let i=0;i<3;i++){
  const delta=to[i]-from[i]-motion[i],lo=box.min[i]-half[i],hi=box.max[i]+half[i];
  if(Math.abs(delta)<1e-10){if(from[i]<lo||from[i]>hi)return null;continue;}
  let a=(lo-from[i])/delta,b=(hi-from[i])/delta;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);leave=Math.min(leave,b);if(enter>leave)return null;
 }
 return enter<=1&&leave>=0?enter:null;
}
function projectileHitsEntity(p,e,kind='actor',projectileKind='arrow'){
 const b=entityBox(e,kind),half=projectileKind==='arrow'?[.06,.06,.06]:projectileKind==='wind'?[.13,.13,.13]:projectileKind==='shot'?[.20,.20,.20]:[.15,.15,.15];
 return sweepEntityBox(p.previous||[p.x,p.y,p.z],[p.x,p.y,p.z],half,b)!==null;
}
function entityZone(e){
 if(e.area==='__arena')return 'arena';
 if(typeof e.area==='string')return e.area;
 return webArea(e);
}
function entityRecords(actor,includeProjectiles=true,includeNPCs=true){
 const rows=[],seen=new Set(),zone=webArea(actor),add=(e,kind='actor',owner=null)=>{if(typeof playtestGhost==='function'&&playtestGhost(e))return;if(!e||seen.has(e)||e.hp<=0||e.alive===false||e.defeated||e.claimed||e.respawnAt||e.endingHidden)return;if(entityZone(e)!==zone)return;seen.add(e);rows.push({entity:e,kind,owner,box:entityBox(e,kind)});};
 add(player);if(room?.bot)add(room.ai);else add(combatPartner());
 if(zone==='arena'){for(const e of arenaCreatures)add(e);for(const e of room?.arenaSquadActors||[])add(e);}
 else if(zone==='world'){
  for(const e of enemies)if(!e.fieldBoss||fieldBossVisible(e))add(e,'enemy');if(boss?.active)add(boss,'enemy');
  for(const e of wildlife)add(e,'wildlife');
  if(includeNPCs){if(typeof civilianActors==='function')for(const e of civilianActors())add(e,'npc');for(const q of sideQuests)add({...q,y:terrainHeight(q.x,q.z)},'npc');
  add({...villageFolk,y:surfaceHeight(villageFolk.x,villageFolk.z)},'npc');
  for(const h of FRIEND_HOMES)add(residentPose(h),'npc');
  for(const p of expeditionNearby(actor.x,actor.z,60))if(civilizationOf(p)||expeditionSafe(p)){
   if(civilizationOf(p))for(let i=0;i<3;i++){if(typeof civilianManaged==='function'&&civilianManaged(p,i))continue;add(civilizationResident(p,i),'npc');}else add(expeditionNPC(p),'npc');
  }
  }
  for(const e of survivalLoot.values())add(e,'item');
 }
 for(const e of [...meatDrops,...arenaMeatDrops])add({...e,y:e.y??rockHeight(e.x,e.z)},'item');
 for(const e of playerItemDrops.values())if(dropZone(e)===zone){const b=entityBox(e,'item');rows.push({entity:e,kind:'item',owner:player,box:b});}
 for(const e of room?.remoteItemDrops||[])if(dropZone(e)===zone)rows.push({entity:e,kind:'item',box:entityBox(e,'item')});
 if(includeProjectiles){
  for(const [list,kind,owner] of [[arrows,'arrow',player],[pearls,'pearl',player],[windCharges,'wind',player],[enemyShots,'shot',null],[boss?.projectiles||[],'shot',boss],[room?.remoteArrows||[],'arrow',room?.ai||room?.peer],[room?.remotePearls||[],'pearl',room?.ai||room?.peer],[room?.remoteWindCharges||[],'wind',room?.peer]])for(const e of list)add(e,kind,e.bot?room?.ai:owner);
 }
 return rows.filter(r=>r.box);
}
function traceEntityProjectile(p,from,to,actor,kind='pearl',dt=0,records=null){
 const half=kind==='wind'?[.13,.13,.13]:kind==='arrow'?[.06,.06,.06]:[.15,.15,.15];let best=null;
 for(const r of records||entityRecords(actor)){
  if(r.entity===actor||r.entity===p)continue;
  // Ignore only the shooter's body at launch, never unrelated close-by entities.
  const t=sweepEntityBox(from,to,half,r.box,[(r.entity.vx||0)*dt,(r.entity.vy||0)*dt,(r.entity.vz||0)*dt]);
  if(t!==null&&(!best||t<best.t))best={...r,t,point:from.map((v,i)=>v+(to[i]-v)*t)};
 }
 return best;
}
function traceProjectileScene(from,to,half,boxes,actor){
 let best=null;
 for(const b of boxes){const t=sweepEntityBox(from,to,half,{min:[b.x-b.w,b.bottom,b.z-b.d],max:[b.x+b.w,b.top,b.z+b.d]});if(t!==null&&(!best||t<best.t))best={t,point:from.map((v,i)=>v+(to[i]-v)*t),kind:'solid'};}
 const length=Math.hypot(...to.map((v,i)=>v-from[i])),steps=Math.max(1,Math.ceil(length/.10));
 for(let i=0;i<=steps;i++){const t=i/steps;if(best&&t>=best.t)break;const point=from.map((v,j)=>v+(to[j]-v)*t),floor=pearlSurface(point[0],point[2],actor,point[1]+half[1]);if(point[1]-half[1]<=floor){best={t,point:[point[0],floor,point[2]],kind:'solid'};break;}}
 return best;
}
function pearlEntityDestination(hit,actor,p){
 const target=hit.entity,body=['actor','enemy','npc','wildlife'].includes(hit.kind),x=target.px??target.x,z=target.pz??target.z,y=body?hit.box.min[1]:target.y;
 if(![x,y,z].every(Number.isFinite))return null;
 const gap=(hit.box.max[0]-hit.box.min[0])*.5+.40;
 for(const radius of [0,gap,gap+.45,Math.max(gap,1.5)])for(let i=0;i<(radius?12:1);i++){
  const angle=Math.atan2(-p.vx,-p.vz)+i*Math.PI/6,px=x+Math.sin(angle)*radius,pz=z+Math.cos(angle)*radius,floor=pearlSurface(px,pz,actor,y+.1),py=Math.max(y,floor),candidate={...actor,x:px,y:py,z:pz};
  if(!Number.isFinite(py)||py-y>1||collides(px,pz,{...candidate,y:py+.025}))continue;
  const box=entityBox(candidate);if(entityRecords(actor,false).some(r=>r.entity!==actor&&['actor','enemy','npc','wildlife'].includes(r.kind)&&boxOverlap(box,r.box)))continue;
  return {x:px,y:py,z:pz,grounded:Math.abs(py-floor)<.06};
 }
 return null;
}
function entityMovementBlocked(actor,x,z){
 // Small nearby actor set only: no loot scans or scene generation in the movement loop.
 const kind=actor.variant||actor===boss?'enemy':'actor',next=entityBox({...actor,x,z},kind),old=entityBox(actor,kind),zone=webArea(actor);
 const targets=zone==='arena'?[player,room?.bot?room.ai:combatPartner(),...arenaCreatures,...(room?.arenaSquadActors||[])]:[player,combatPartner(),...enemies,...(boss?.active?[boss]:[])];
 if(typeof civilianActors==='function')targets.push(...civilianActors(actor.x,actor.z,5));
 return targets.some(e=>e&&e!==actor&&!(typeof playtestGhost==='function'&&playtestGhost(e))&&e.hp>0&&!e.respawnAt&&e.alive!==false&&entityZone(e)===zone&&(!e.fieldBoss||fieldBossVisible(e))&&Math.abs(x-e.x)<4&&Math.abs(z-e.z)<4&&(()=>{const b=entityBox(e,e.variant||e===boss?'enemy':'actor');return boxOverlap(next,b)&&(!boxOverlap(old,b)||Math.hypot(x-e.x,z-e.z)<Math.hypot(actor.x-e.x,actor.z-e.z)-1e-6);})());
}
function arrowEntityCollision(arrow,boxes=null){
 const records=entityRecords(player,true,false).filter(r=>r.entity!==player&&r.kind!=='npc'&&!(r.entity.kind==='monster'&&r.entity.owner===room?.seat)&&!(room?.bot&&arenaExpansion?.format==='teams'&&r.entity.team==='host'));
 const hit=traceEntityProjectile(arrow,arrow.previous||[arrow.x,arrow.y,arrow.z],[arrow.x,arrow.y,arrow.z],player,'arrow',0,records);
 const solid=traceProjectileScene(arrow.previous||[arrow.x,arrow.y,arrow.z],[arrow.x,arrow.y,arrow.z],[.06,.06,.06],boxes||cameraCollisionBoxes(),player);
 if(solid&&(!hit||solid.t<=hit.t)){stickArrow(arrow,solid.point);return true;}if(!hit)return false;
 const e=hit.entity;[arrow.x,arrow.y,arrow.z]=hit.point;projectilePairContact(arrow,'arrow',hit);
 if(rangedActorEnemy(hit))hitEnemy(e,arrow.vx,arrow.vz,.65,arrow.damage,false,arrow);
 else if(hit.kind==='wildlife')dropWildlifeMeat(e,e.px??e.x,arrow.y,e.pz??e.z);
 else if(e===combatPartner()||e===room?.ai){sendPlayerHit(arrow.pvpReturnId==null?'arrow':'returnedArrow',arrow,arrow.damage,arrow,arrow.pvpReturnId);if(!room?.bot)recordPotatoHit(arrow);}
 else if(arenaCreatures.includes(e)){
  if(guestWorld())roomEvent('arenaCreatureHit',e.id,'arrow',arrow.damage,{x:arrow.x,y:arrow.y,z:arrow.z,vx:arrow.vx,vz:arrow.vz},room.epoch,arenaState.round);else hurtArenaCreature(e,'arrow',arrow.damage||1,{x:e.x-arrow.vx,y:arrow.y,z:e.z-arrow.vz},room?.seat);
 }else if(room?.arenaSquadActors?.includes(e))hurtSquadActor(e,player,arrow.damage,'arrow',arrow);
 return true;
}
function rangedActorEnemy(hit){return hit.kind==='enemy';}

function projectilePairContact(source,kind,hit){
 if(hit?.kind!=='pearl')return;
 const pearl=hit.entity,index=pearls.indexOf(pearl);if(index<0)return;pearls.splice(index,1);
 const actor=pearl.bot?room?.ai:player;if(!actor)return;
 const point={...source,x:hit.point[0],y:hit.point[1],z:hit.point[2]};
 pearlLanding(pearl,{entity:point,kind,box:entityBox(point,kind)});
}

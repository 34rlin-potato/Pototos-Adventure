// Optional territorial bosses. IDs and progress are separate from ordinary enemy defeat bitmasks.
const FIELD_BOSS_VERSION=1,FIELD_BOSS_ID=2000000,FIELD_BOSS_PHASE={sleep:0,hidden:1,waking:2,active:3,defeated:4};
const fieldBossDefs=[],fieldBossState=new Map(),fieldBossArenaCache=new Map();let fieldBossLoadClock=0;
const FIELD_BOSS_CATALOG=[
 ['Fernveil Shellkeeper','Waterfall Overlook','turtle','falls',18,1,[.39,.68,.64],[.75,.94,.83],['slam','volley','charge'],[-28,-68]],
 ['Mossheart Elder','Hollow Root Grove','antler','roots',22,0,[.49,.60,.31],[.83,.90,.53],['sweep','slam','ring'],[-420,-360]],
 ['Ivoryback','Fossil Amphitheater','shell','fossil',26,0,[.72,.66,.49],[.94,.87,.67],['slam','charge','ring'],[-960,-690]],
 ['Sundial Sentinel','Buried Sun Court','golem','sundial',28,1,[.82,.60,.32],[1,.83,.44],['volley','sweep','slam'],[-1040,-270]],
 ['Frostbell','Crystal Crown Hollow','bell','ice',30,0,[.57,.76,.83],[.86,.96,1],['ring','slam','volley'],[1050,-940]],
 ['Embercap Monarch','Fallen Star Crater','mushroom','crater',32,1,[.78,.46,.39],[1,.75,.55],['volley','charge','slam'],[620,-430]],
 ['Aster the Bellwarden','Broken Sky Cathedral','bell','cathedral',34,0,[.67,.62,.79],[.94,.83,.99],['sweep','ring','slam'],'fortress'],
 ['Orbit Guardian','Shattered Orrery','golem','orrery',36,1,[.48,.66,.80],[.78,.94,1],['volley','ring','charge'],'observatory'],
 ['Moonroot Dreamer','Crescent Monolith Garden','antler','crescent',32,0,[.48,.66,.57],[.85,.93,.66],['slam','sweep','volley'],'ruins'],
 ['Coppercloud Smith','Cloud Forge','golem','forge',38,0,[.68,.49,.34],[1,.77,.45],['sweep','slam','charge'],'workshop'],
 ['Nimbus Crown','Storm Conductor Spires','mushroom','storm',42,1,[.51,.56,.76],[.77,.88,1],['ring','charge','volley'],'storm'],
 ['Galeplume','Wind-Harp Colonnade','shell','harp',40,1,[.63,.75,.70],[.98,.91,.63],['charge','volley','sweep'],'aviary']
];
function fieldBossGroundSafe(x,z){
 if(Math.abs(x)>1490||Math.abs(z)>1490||Math.hypot(x,z)<62||inVillage(x,z)||Math.hypot(x-launcherCave.cx,z-launcherCave.cz)<85||walkCaveAt(x,z)||Math.hypot(x-lookout.x,z-lookout.z)<33)return false;
 if(expeditionSitesNear(x,z,30).some(p=>Math.hypot(x-p.x,z-p.z)<p.r*1.4+25)||gems.some(g=>Math.hypot(x-g.x,z-g.z)<30)||fieldBossDefs.some(d=>!d.site&&Math.hypot(x-d.x,z-d.z)<95))return false;
 for(let i=0;i<13;i++){const a=i*2.399,r=i?19:0,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;if(inOcean(px,pz)||lakeBlocksScenery(px,pz,1)||walkCaveAt(px,pz)||houseAt(px,pz))return false;}return true;
}
function fieldBossSkySafe(p,x,z){
 const g=expeditionGeometry(p);if(!skyContains(p,x,z,-23)||Math.hypot(x-p.x,z-p.z)<36)return false;
 if(g.shapes.some(s=>Math.abs(x-s.x)<s.w+19&&Math.abs(z-s.z)<s.d+19))return false;
 if(expeditionBridgesNear(x,z).some(b=>b.segments.some(s=>Math.hypot(x-s.x,z-s.z)<23)))return false;
 for(let i=0;i<12;i++)if(!skyContains(p,x+Math.sin(i*.5236)*22,z+Math.cos(i*.5236)*22))return false;return true;
}
function initializeFieldBosses(){
 if(fieldBossDefs.length)return;
 for(const [i,row] of FIELD_BOSS_CATALOG.entries()){
  const [name,place,shape,landmark,hp,appear,color,accent,patterns,anchor]=row,d={id:FIELD_BOSS_ID+i,name,place,shape,landmark,hp,appear:Boolean(appear),color,accent,patterns,index:i,radius:22,coins:30+i*4};let found=false;
  if(Array.isArray(anchor)){for(let n=0;n<1200;n++){const a=n*2.399+i*.73,r=n?8+Math.sqrt(n)*7:0,x=anchor[0]+Math.sin(a)*r,z=anchor[1]+Math.cos(a)*r;if(!fieldBossGroundSafe(x,z))continue;Object.assign(d,{x,z});found=true;break;}}
  else {const candidates=frontierSky.filter(p=>p.giant&&p.theme===anchor);for(const p of candidates){for(let n=0;n<420;n++){const a=n*2.399+i*.7,r=.35+(n%9)*.055,x=p.x+Math.sin(a)*p.w*r,z=p.z+Math.cos(a)*p.d*r;if(!fieldBossSkySafe(p,x,z))continue;Object.assign(d,{x,z,site:p});found=true;break;}if(found)break;}}
  if(!found)throw Error('No safe territory for '+name);fieldBossDefs.push(d);
 }
 resetFieldBosses();if(typeof explorationBoxCache!=='undefined')explorationBoxCache=null;
}
function fieldBossDefinition(id){return fieldBossDefs[id-FIELD_BOSS_ID]?.id===id?fieldBossDefs[id-FIELD_BOSS_ID]:null;}
function fieldBossFloor(d,x=d.x,z=d.z){if(x===d.x&&z===d.z&&Number.isFinite(d.floor))return d.floor;const y=d.site?skyTopHeight(d.site,x,z):surfaceHeight(x,z);if(x===d.x&&z===d.z)d.floor=y;return y;}
function freshFieldBossState(d){return {hp:d.hp,phase:d.appear?1:0,seen:false};}
function resetFieldBosses(){fieldBossState.clear();for(const d of fieldBossDefs)fieldBossState.set(d.id,freshFieldBossState(d));fieldBossLoadClock=0;for(let i=enemies.length-1;i>=0;i--)if(enemies[i].fieldBoss)enemies.splice(i,1);}
function ensureFieldBoss(id){const d=fieldBossDefinition(id);if(!d)return null;const found=enemies.find(e=>e.id===id);if(found)return found;const s=fieldBossState.get(id)||freshFieldBossState(d);fieldBossState.set(id,s);const e={id,fieldBoss:d,x:d.x,z:d.z,y:fieldBossFloor(d),homeX:d.x,homeZ:d.z,homeY:fieldBossFloor(d),hp:s.hp,maxHP:d.hp,phase:s.phase,wake:0,planned:0,pattern:0,angle:Math.PI,windup:0,cd:1,recovery:0,charge:0,hit:0,stride:0,down:0,attackMotion:0,gearPrepared:true,level:Math.min(8,4+Math.floor(d.index/3)),swordId:d.index<3?'steelSword':d.index<7?'goldSword':'refinedSword',region:d.place,grounded:true,area:null,caveLayer:null,variant:{name:d.name,width:1.12,height:2.8,hp:d.hp,color:d.color,accent:d.accent}};enemies.push(e);return e;}
function fieldBossVisible(e){return !e.fieldBoss||e.phase!==1&&!(e.phase===4&&time-(e.deadAt??-10)>1.1);}
function fieldBossSceneryBlocked(x,z,r=.5){return fieldBossDefs.some(d=>!d.site&&Math.hypot(x-d.x,z-d.z)<19+r);}
function fieldBossMove(e,dx,dz){const d=e.fieldBoss,x=e.x+dx,z=e.z+dz;if(Math.hypot(x-d.x,z-d.z)>d.radius-2||d.site&&!skyContains(d.site,x,z,-2)||!d.site&&lakeBlocksScenery(x,z,.5))return false;const y=fieldBossFloor(d,x,z);if(Math.abs(y-e.y)>.78||collides(x,z,{...e,y}))return false;const old=[e.x,e.z];move(e,dx,dz);e.y=fieldBossFloor(d,e.x,e.z);e.stride+=Math.hypot(e.x-old[0],e.z-old[1])*3;return Math.hypot(e.x-old[0],e.z-old[1])>.001;}
function wakeFieldBoss(e){if(e.phase>1)return;e.phase=2;e.wake=1.35;e.windup=e.charge=0;fieldBossState.get(e.id).seen=true;discover(e.fieldBoss.name,e.fieldBoss.place);burst(e.x,e.y+1,e.z,e.fieldBoss.accent);}
function updateFieldBosses(dt){
 if(arenaMode())return;if(!guestWorld()){fieldBossLoadClock-=dt;if(fieldBossLoadClock<=0){fieldBossLoadClock=.5;const points=worldPlayers().filter(p=>!p.area||p.area==='world');for(const d of fieldBossDefs){const s=fieldBossState.get(d.id),near=points.some(p=>Math.hypot(p.x-d.x,p.z-d.z)<135&&Math.abs(p.y-fieldBossFloor(d))<110);if(near&&s.phase!==4)ensureFieldBoss(d.id);else if(!near){const e=enemies.find(e=>e.id===d.id);if(e){s.hp=e.hp;s.phase=e.hp<=0?4:d.appear?1:0;enemies.splice(enemies.indexOf(e),1);}}}}}
 refreshFieldBossHUD();
}
function updateFieldBoss(e,dt){
 const d=e.fieldBoss,s=fieldBossState.get(e.id);s.hp=e.hp;s.phase=e.phase;e.attackMotion=Math.max(0,e.attackMotion-dt);e.recovery=Math.max(0,e.recovery-dt);
 const targets=worldPlayers().filter(p=>(!p.area||p.area==='world')&&!p.caveLayer&&p.hp!==0&&Math.abs(p.y-e.y)<4.8&&Math.hypot(p.x-d.x,p.z-d.z)<d.radius+12),target=targets.sort((a,b)=>Math.hypot(a.x-e.x,a.z-e.z)-Math.hypot(b.x-e.x,b.z-e.z))[0];
 const distance=target?Math.hypot(target.x-e.x,target.z-e.z):Infinity;
 if(e.phase<=1){if(target&&distance<11&&meleeSightClear(e,target))wakeFieldBoss(e);return;}
 if(e.phase===2){e.wake=Math.max(0,e.wake-dt);if(!e.wake){e.phase=3;e.cd=1;}return;}
 if(!target){e.windup=e.charge=0;const r=Math.hypot(d.x-e.x,d.z-e.z);if(r>.3)fieldBossMove(e,(d.x-e.x)/r*2*dt,(d.z-e.z)/r*2*dt);else e.phase=d.appear?1:0;return;}
 const angle=Math.atan2(target.x-e.x,target.z-e.z);if(!e.windup&&!e.charge)e.angle=smoothTurn(e.angle,angle,dt*3);
 if(e.hit>0||e.recovery>0)return;
 if(e.charge>0){e.charge=Math.max(0,e.charge-dt);const travel=9*dt,steps=Math.max(1,Math.ceil(travel/.1));for(let i=0;i<steps;i++)if(!fieldBossMove(e,Math.sin(e.angle)*travel/steps,Math.cos(e.angle)*travel/steps)){e.charge=0;break;}for(const t of targets)if(Math.hypot(t.x-e.x,t.z-e.z)<1.95&&Math.abs(t.y-e.y)<2.8&&meleeSightClear(e,t)){hitWorldPlayer(t,d.index<4?1:1.5,e.x-t.x,e.z-t.z,e);e.charge=0;}if(!e.charge){e.recovery=.95;e.cd=1;}return;}
 if(e.windup>0){e.windup=Math.max(0,e.windup-dt);if(!e.windup){executeFieldBossAttack(e,target,targets);e.cd=e.hp<d.hp*.5?1.1:1.65;if(!e.charge)e.recovery=.7;e.attackMotion=.5;}return;}
 if(e.cd>0)return;
 const kind=d.patterns[e.pattern%d.patterns.length],reach=kind==='sweep'?3.4:kind==='slam'?4.6:7;
 if(distance>reach){fieldBossMove(e,Math.sin(angle)*2.4*dt,Math.cos(angle)*2.4*dt);return;}
 e.pattern=(e.pattern+1)%d.patterns.length;e.planned=['sweep','slam','volley','charge','ring'].indexOf(kind);e.windup=(kind==='charge'?1.15:kind==='volley'?.95:1.1)*(e.hp<d.hp*.5?.82:1);e.tell=e.windup;e.aimX=target.x;e.aimZ=target.z;e.angle=angle;
}
function executeFieldBossAttack(e,target,targets){
 const kind=['sweep','slam','volley','charge','ring'][e.planned],d=e.fieldBoss;
 if(kind==='charge'){e.charge=.85;e.recovery=0;return;}
 if(kind==='volley'||kind==='ring'){const count=kind==='ring'?10:3,base=Math.atan2((e.aimX??target.x)-e.x,(e.aimZ??target.z)-e.z);for(let i=0;i<count;i++){const a=kind==='ring'?i*Math.PI*2/count:base+(i-1)*.21,y=e.y+(kind==='ring'?.48:1.6),range=Math.max(1,Math.hypot(target.x-e.x,target.z-e.z)),vy=kind==='ring'?0:clamp((target.y+.8-y)/range*8,-4,4);enemyShots.push({id:++nextProjectileId,enemy:e,x:e.x+Math.sin(a)*1.35,y,z:e.z+Math.cos(a)*1.35,vx:Math.sin(a)*8,vy,vz:Math.cos(a)*8,life:3.4,color:d.accent});}return;}
 for(const t of targets){const dx=t.x-e.x,dz=t.z-e.z,r=Math.hypot(dx,dz),facing=dx*Math.sin(e.angle)+dz*Math.cos(e.angle);if(r>(kind==='slam'?5.2:3.9)||kind==='sweep'&&facing<r*.25||kind==='slam'&&t.y>e.y+1.15)continue;if(meleeSightClear(e,t))hitWorldPlayer(t,d.index<4?1:kind==='slam'?2:1.5,-dx,-dz,e);}
 burst(e.x,e.y+.15,e.z,d.accent);
}
function fieldBossHit(e){if(e.phase<=1)wakeFieldBoss(e);const s=fieldBossState.get(e.id);s.hp=e.hp;if(e.hp<=0){e.phase=s.phase=4;s.seen=true;e.deadAt=time;e.windup=e.charge=0;discover(e.fieldBoss.name,'Boss defeated');if(typeof scheduleSingleWorldSave==='function')scheduleSingleWorldSave();}else s.phase=e.phase;}
function fieldBossMeleeVector(e,dx,dz){const r=Math.hypot(dx,dz),scale=e.fieldBoss?Math.max(0,r-.85)/Math.max(.001,r):1;return [dx*scale,dz*scale];}
function fieldBossArenaParts(d){
 if(fieldBossArenaCache.has(d.id))return fieldBossArenaCache.get(d.id);const parts=[],color=d.color,stone=[.58,.62,.56],gold=[.86,.69,.39],local=(mesh,x,z,y,w,h,depth,tint=stone,angle=0,solid=true)=>parts.push({mesh,x:d.x+x,z:d.z+z,y:fieldBossFloor(d,d.x+x,d.z+z)+y,w,h,d:depth,color:tint,angle,solid,mat:mesh==='timber'?2:mesh==='canopy'?4:3});
 const columns=(n,r,mesh='cylinder',tint=stone)=>{for(let i=0;i<n;i++){const a=(i+.5)/n*Math.PI*1.45-Math.PI*.72;local(mesh,Math.sin(a)*r,-Math.cos(a)*r,2.4+(i%3)*.4,.65,2.4+(i%3)*.4,.65,tint);}};
 switch(d.landmark){
  case 'falls':columns(4,13,'stone');local('arch',0,-14,2.3,6.2,2.3,.65,[.57,.70,.64]);break;
  case 'roots':for(const x of [-9,9]){local('arch',x,-7,3.5,3.3,3.5,.9,[.40,.31,.19]);local('canopy',x,-7,7.8,4.6,2,3.8,[.39,.58,.29],0,false);}local('stone',0,-13,.8,4,.8,2);break;
  case 'fossil':for(let i=0;i<5;i++)local('arch',(i-2)*4,-10-Math.abs(i-2),3+i*.3,1.5,3+i*.3,.5,[.82,.78,.61]);local('rock',-12,1,1.8,2.4,1.8,3.1);break;
  case 'sundial':columns(8,14,'stone',gold);local('cone',0,-13,3,.7,3,.7,gold);local('stone',0,13,.35,5,.35,2.5);break;
  case 'ice':columns(7,14,'cone',[.65,.83,.88]);for(const x of [-10,10])local('arch',x,-5,2.3,2.4,2.3,.5,[.78,.91,.92]);break;
  case 'crater':for(let i=0;i<11;i++){const a=i*2.399;local('rock',Math.sin(a)*14,Math.cos(a)*14,.5+(i%3)*.3,1.8,.7,1.4,[.48,.43,.42]);}local('stone',0,-11,1.4,2.6,1.4,2.4,[.30,.32,.35]);break;
  case 'cathedral':for(const x of [-9,0,9])local('arch',x,-12,4.5,3.4,4.5,.8,[.65,.64,.73]);local('cone',0,-12,8.9,1.4,1.5,1.4,gold,0,false);break;
  case 'orrery':columns(6,14);for(let i=0;i<4;i++){const a=i*Math.PI/2;local('stone',Math.sin(a)*12,Math.cos(a)*12,5.7,.7,.8,.7,d.accent,0,false);}local('arch',0,-13,3,5,3,.6);break;
  case 'crescent':for(let i=0;i<7;i++){const a=-1.3+i*.43;local('stone',Math.sin(a)*14,-Math.cos(a)*14,2+(i%3),.75,2+(i%3),.65,[.57,.65,.60]);}break;
  case 'forge':local('cylinder',-11,-9,2.1,2,2.1,2,[.40,.43,.43]);local('cone',-11,-9,4.7,2.4,.6,2.4,[.35,.39,.39]);local('cylinder',-11,-9,6.6,.7,1.4,.7);local('stone',11,-8,1.4,2,1.4,1.7,[.38,.42,.44]);local('stone',11,-8,2.8,3,.35,1.4,[.48,.51,.52]);break;
  case 'storm':columns(3,14,'cone',[.39,.46,.57]);for(let i=0;i<3;i++){const a=(i+.5)/3*Math.PI*1.45-Math.PI*.72;local('stone',Math.sin(a)*14,-Math.cos(a)*14,7,.4,.7,.4,d.accent,0,false);}break;
  case 'harp':columns(6,14);local('arch',0,-13,4,5,4,.5,gold);for(let x=-3;x<=3;x++)local('timber',x,-13,4,.035,3.2,.035,[.80,.73,.54],0,false);break;
 }
 fieldBossArenaCache.set(d.id,parts);return parts;
}
function fieldBossArenaBoxes(x,z,y){const out=[];for(const d of fieldBossDefs)if(Math.hypot(x-d.x,z-d.z)<115&&Math.abs(y-fieldBossFloor(d))<40)for(const s of fieldBossArenaParts(d))if(s.solid)out.push(...naturalShapeBoxes(s));return out;}
function drawFieldBossTerritories(eye){if(player.area||player.caveLayer)return;for(const d of fieldBossDefs){if(Math.hypot(d.x-eye[0],d.z-eye[2])>(software?65:125))continue;const y=fieldBossFloor(d);if(Math.abs(y-eye[1])>120||!inView(d.x,y+4,d.z,25))continue;for(const s of fieldBossArenaParts(d))drawNaturalShape(s);const a=fieldBossState.get(d.id);if(a?.phase===4)draw(rippleRing,d.x,y+.08,d.z,2.8,1,2.8,[.70,.87,.64]);}}
function drawFieldBoss(e){
 if(!fieldBossVisible(e)||Math.hypot(e.x-visualEye[0],e.z-visualEye[2])>90||Math.abs(e.y-visualEye[1])>100)return;
 const d=e.fieldBoss,waking=e.phase===2?1-e.wake/1.35:e.phase===0?0:1,rest=Math.max(1-smoothEdge(0,1,waking),e.down>0?.85:0),dead=e.hp<=0?clamp((time-(e.deadAt??time))/1.1,0,1):0,scale=1-dead*.95,base=e.y+.09,angle=e.angle||0,co=Math.cos(angle),si=Math.sin(angle),bob=Math.sin(time*(rest?1.5:3)+d.index)*.06;
 const strike=e.attackMotion>0?Math.sin(e.attackMotion/.5*Math.PI)*.7:0,color=e.hit>0?[1,.25,.20]:d.color,part=(mesh,x,y,z,w,h,depth,tint=color,material=0)=>{const yy=y*(1-rest*.62)*(1-dead*.75)+bob;draw(mesh,e.x+(x*co+z*si)*scale,base+yy*scale,e.z+(-x*si+z*co)*scale,w*scale,h*scale*(1-rest*.25),depth*scale,tint,angle,0,material);};
 part(sphere,0,1.2,0,1.13,1.24,.89);part(sphere,0,2.35,.32,.76,.65,.64);for(const side of [-1,1]){part(sphere,side*.72,.24,.02,.40,.25,.48);const punch=strike;part(sphere,side*1.18,1.05,.20+punch,.37,.39,.37);part(sphere,side*.25,2.47,.91,.095,rest>.7?.024:.115,.065,[.11,.16,.17]);part(sphere,side*.48,2.27,.90,.13,.055,.03,[.92,.68,.55]);}part(sphere,0,2.24,.95,.12,.035,.03,[.31,.28,.23]);
 if(['turtle','shell'].includes(d.shape))part(sphere,0,1.45,-.65,1.28,1.20,.43,d.accent,3);
 if(d.shape==='mushroom'){part(sphere,0,3.03,.19,1.36,.44,1.2,d.accent);for(const side of [-1,1])part(sphere,side*.58,3.37,.35,.18,.06,.18,[.94,.94,.81]);}
 if(d.shape==='bell'){part(sphere,0,2.93,.1,.30,.31,.28,d.accent,7);part(sphere,0,1.26,.82,.58,.65,.16,d.accent,7);}
 if(d.shape==='antler')for(const side of [-1,1]){part(cube,side*.57,3.16,.05,.075,.58,.075,[.59,.43,.28],2);part(sphere,side*.72,3.65,.1,.28,.13,.17,d.accent,4);}
 if(d.shape==='golem')for(const side of [-1,1])part(sceneryModels.stone,side*.76,1.6,-.1,.40,.42,.50,d.accent,3);
 const blade=typeof ITEMS!=='undefined'?ITEMS[e.swordId]:null;part(cube,1.18,1.22,.25+strike,.07,.22,.07,[.38,.26,.17],2);part(cube,1.18,1.47,.25+strike,.29,.045,.09,d.accent,7);part(cube,1.18,2.03,.25+strike,.11,.53,.055,blade?.bladeColor||[.83,.87,.90],7);
 if(e.phase===0){for(let i=0;i<3;i++){const t=(time*.35+i*.33)%1;draw(sphere,e.x+.3+i*.2,e.y+1.6+t,e.z,.055,.055,.055,d.accent,0,0,8);}}
 if(e.phase===2){draw(rippleRing,e.x,e.y+.08,e.z,1+waking*2,1,1+waking*2,d.accent,0,0,8);}
 if(e.windup>0){const pulse=1-e.windup/(e.tell||1),kind=['sweep','slam','volley','charge','ring'][e.planned],r=kind==='slam'?5.2:kind==='sweep'?3.9:2.7;draw(rippleRing,e.x,e.y+.08,e.z,r,1,r,[1,.62+.25*pulse,.27],0,0,8);if(kind==='charge')for(let i=1;i<=7;i++)draw(sphere,e.x+Math.sin(e.angle)*i,e.y+.13,e.z+Math.cos(e.angle)*i,.16,.04,.16,[1,.78,.35],0,0,8);}
}
function refreshFieldBossHUD(){const root=document.querySelector('#fieldBossHUD');if(!root)return;const e=!arenaMode()&&!player.area&&!player.caveLayer?enemies.filter(e=>e.fieldBoss&&e.hp>0&&e.phase>=2&&e.phase<=3&&Math.abs(player.y-e.y)<8&&Math.hypot(player.x-e.x,player.z-e.z)<35).sort((a,b)=>Math.hypot(player.x-a.x,player.z-a.z)-Math.hypot(player.x-b.x,player.z-b.z))[0]:null;root.classList.toggle('hidden',!started||won||!e);if(!e)return;document.querySelector('#fieldBossName').textContent=e.fieldBoss.name;document.querySelector('#fieldBossHP').style.width=100*e.hp/e.maxHP+'%';document.querySelector('#fieldBossHint').textContent=e.phase===2?'Awakening':e.windup>0?['Step behind the slash','Jump or leave the ring','Dodge the glowing volley','Move out of the charge path','Jump or dodge the low sparks'][e.planned]:'Watch for the next attack';}
function setupFieldBossUI(){const root=document.createElement('div');root.id='fieldBossHUD';root.className='hidden';root.style.cssText='position:fixed;top:210px;left:50%;transform:translateX(-50%);width:min(340px,65vw);padding:12px 16px;border-radius:14px;background:var(--ui-panel,#17392ee8);color:var(--ui-text,#fff);text-align:center;pointer-events:none;z-index:4';root.innerHTML='<strong id="fieldBossName"></strong><div style="height:9px;background:#354640;border-radius:8px;margin:8px 0;overflow:hidden"><div id="fieldBossHP" style="height:100%;background:#efbd69"></div></div><span id="fieldBossHint" style="font-size:14px"></span>';document.body.append(root);}
function fieldBossSnapshot(){return fieldBossDefs.map(d=>{const s=fieldBossState.get(d.id),e=enemies.find(e=>e.id===d.id);return [d.id,e?.hp??s.hp,e?.phase??s.phase,s.seen?1:0,e?1:0,e?.wake||0,e?.planned||0,e?.pattern||0,e?.tell||0];});}
function receiveFieldBossSnapshot(rows){if(!Array.isArray(rows))return;const valid=rows.filter(r=>Array.isArray(r)&&r.length===9&&r.every(Number.isFinite)&&fieldBossDefinition(r[0])&&r[1]>=0&&r[1]<=fieldBossDefinition(r[0]).hp&&Number.isInteger(r[2])&&r[2]>=0&&r[2]<=4&&[0,1].includes(r[3])&&[0,1].includes(r[4])&&r[5]>=0&&r[5]<=2&&Number.isInteger(r[6])&&r[6]>=0&&r[6]<5&&r[7]>=0&&r[7]<100000&&r[8]>=0&&r[8]<2);for(const [id,hp,phase,seen,loaded,wake,planned,pattern,tell] of valid){const s=fieldBossState.get(id);Object.assign(s,{hp,phase,seen:!!seen});if(loaded){const e=ensureFieldBoss(id);if(hp===0&&e.hp>0)e.deadAt=time;Object.assign(e,{hp,phase,wake,planned,pattern,tell});}else{const i=enemies.findIndex(e=>e.id===id);if(i>=0)enemies.splice(i,1);}}}
function captureFieldBosses(){for(const e of enemies)if(e.fieldBoss){const s=fieldBossState.get(e.id);s.hp=e.hp;s.phase=e.phase;}return fieldBossDefs.map(d=>{const s=fieldBossState.get(d.id);return [d.id,s.hp,s.phase,s.seen];});}
function validateFieldBossSave(rows){if(rows===undefined)return [];if(!Array.isArray(rows)||rows.length>12||new Set(rows.map(r=>r?.[0])).size!==rows.length||rows.some(r=>!Array.isArray(r)||r.length!==4||!fieldBossDefinition(r[0])||!Number.isFinite(r[1])||r[1]<0||r[1]>fieldBossDefinition(r[0]).hp||!Number.isInteger(r[2])||r[2]<0||r[2]>4||typeof r[3]!=='boolean'||(r[1]===0)!==(r[2]===4)))throw Error('This world has invalid boss data.');return rows.map(r=>[...r]);}
function restoreFieldBosses(rows){resetFieldBosses();for(const [id,hp,phase,seen] of rows||[]){const d=fieldBossDefinition(id);if(d)fieldBossState.set(id,{hp,phase:phase===4?4:d.appear?1:0,seen});}}
function fieldBossMapMarks(mark,local){if(local?player.y<600:atlasLayer==='ground'){for(const d of fieldBossDefs)if(!d.site&&fieldBossState.get(d.id)?.seen)mark(d.x,d.z,d.place,fieldBossState.get(d.id).phase===4?'#9acdaf':'#f4ad8e',local?4:5);}else for(const d of fieldBossDefs)if(d.site&&fieldBossState.get(d.id)?.seen)mark(d.x,d.z,d.place,fieldBossState.get(d.id).phase===4?'#9acdaf':'#f4ad8e',local?4:5);}

function receiveFieldBossReward(session,args){if(session.seat!=='guest')return;const [id,webs]=args,d=fieldBossDefinition(id),key='field-boss-reward:'+id;if(!d||!Number.isInteger(webs)||webs<0||webs>3||survivalReceipts.has(key))return;survivalReceipts.add(key);rewardDefeat(d.coins,webs);}

// Host-owned roaming patrols for Single Potato and Multi-Potatoes. Stable cell IDs reuse the world's defeat / HP journal.
const PLAINS_CELL=80,PLAINS_GRID=40,PLAINS_ID=1000000,plainsSpecCache=new Map();
var plainsSpawnClock=0;
function plainsEnemySpec(id){
 if(!Number.isInteger(id)||id<PLAINS_ID||id>=PLAINS_ID+PLAINS_GRID*PLAINS_GRID)return null;
 if(plainsSpecCache.has(id))return plainsSpecCache.get(id);
 const cell=id-PLAINS_ID,cx=cell%PLAINS_GRID-20,cz=Math.floor(cell/PLAINS_GRID)-20,rng=frontierRandom(cell^0x731ed5);
 let result=null;
 for(let attempt=0;attempt<12;attempt++){
  const x=(cx+.15+rng()*.7)*PLAINS_CELL,z=(cz+.15+rng()*.7)*PLAINS_CELL,biome=biomeAt(x,z);
  if(![meadow,pasture,bloomfield].includes(biome)||Math.hypot(x,z)<35||inVillage(x,z)||walkCaveAt(x,z)||houseAt(x,z)||inOcean(x,z)||typeof lakeBlocksScenery==='function'&&lakeBlocksScenery(x,z,2)||expeditionSitesNear(x,z,24).length||collides(x,z,{x,z,y:rockHeight(x,z),area:null,caveLayer:null}))continue;
  const shape=biome===bloomfield||rng()<.3?'mushroom':'sprout',variant=[...enemyVariants.values()].find(v=>v.shape===shape);
  if(!variant)continue;
  result={id,x,z,homeX:x,homeZ:z,hp:variant.hp,hit:0,cd:.8,region:biome.name,variant,angle:rng()*Math.PI*2,windup:0,charge:0,plains:true};break;
 }
 plainsSpecCache.set(id,result);return result;
}
function ensurePlainsEnemy(id){
 const existing=enemies.find(e=>e.id===id);if(existing)return existing;
 const spec=plainsEnemySpec(id);if(!spec)return null;
 const e={...spec};enemyCombatSpec(e);e.hp=expeditionState.defeated.has(id)?0:expeditionEnemyMemory.get(id)??e.hp;enemies.push(e);return e;
}
function updatePlainsSpawns(dt){
 if(arenaMode()||room&&room.seat!=='host')return;plainsSpawnClock-=dt;if(plainsSpawnClock>0)return;plainsSpawnClock=.8;
 const points=worldPlayers().filter(p=>(!p.area||p.area==='world')&&!p.caveLayer&&Math.abs(p.y-rockHeight(p.x,p.z))<12);
 for(const p of points){const cx=Math.floor(p.x/PLAINS_CELL),cz=Math.floor(p.z/PLAINS_CELL);
  for(let x=cx-2;x<=cx+2;x++)for(let z=cz-2;z<=cz+2;z++){
   if(x< -20||x>=20||z< -20||z>=20)continue;const id=PLAINS_ID+(z+20)*PLAINS_GRID+x+20,spec=plainsEnemySpec(id);
   if(spec&&!expeditionState.defeated.has(id)&&Math.hypot(spec.x-p.x,spec.z-p.z)<130)ensurePlainsEnemy(id);
  }
 }
 for(let i=enemies.length-1;i>=0;i--){const e=enemies[i];if(!e.plains)continue;
  if(e.hp<=0){expeditionState.defeated.add(e.id);expeditionEnemyMemory.delete(e.id);enemies.splice(i,1);}
  else if(points.every(p=>Math.hypot(p.x-e.homeX,p.z-e.homeZ)>165)){expeditionEnemyMemory.set(e.id,e.hp);enemies.splice(i,1);}
 }
}
// A fixed 400-character bitset keeps all 1,600 patrol deaths within the room packet budget.
function plainsDefeatSnapshot(){let bits='';for(let cell=0;cell<PLAINS_GRID*PLAINS_GRID;cell+=4){let n=0;for(let k=0;k<4;k++)if(expeditionState.defeated.has(PLAINS_ID+cell+k))n|=1<<k;bits+=n.toString(16);}return bits;}
function receivePlainsDefeats(bits){if(typeof bits!=='string'||bits.length!==400||!/^[0-9a-f]+$/.test(bits))return;for(let i=0;i<bits.length;i++){const n=parseInt(bits[i],16);for(let k=0;k<4;k++)if(n&(1<<k))expeditionState.defeated.add(PLAINS_ID+i*4+k);}for(const e of enemies)if(e.plains&&expeditionState.defeated.has(e.id))e.hp=0;}
function patrolPlainsEnemy(e,dt){
 if(!e.plains||e.hit>0||e.windup>0||e.charge>0||e.recovery>0)return;
 const phase=worldTime*.12+e.id*2.399,tx=e.homeX+Math.sin(phase)*5,tz=e.homeZ+Math.cos(phase*.83)*5,dx=tx-e.x,dz=tz-e.z,d=Math.hypot(dx,dz);
 if(d>.3){e.angle=smoothTurn(e.angle,Math.atan2(dx,dz),dt);moveVariant(e,dx/d*dt*.75,dz/d*dt*.75);}
}

// Explicit opt-in test flight in adventure modes; never an inventory item, arena ability or saved flag.
var potatoPlaytest={enabled:false,flying:false,snapshot:null,multiplayer:null};
function playtestModeAllowed(){return !arenaMode()&&(room?room.mode==='adventure'&&!room.bot:singleWorldActive());}
function playtestFlying(){return Boolean(potatoPlaytest?.flying&&playtestModeAllowed());}
function playtestGhost(actor){return !arenaMode()&&(actor===player?playtestFlying():actor?.debugFlying===true);}
function syncPlaytestUI(){
 const allowed=potatoPlaytest.enabled&&started&&playtestModeAllowed();
 const button=document.querySelector('#playtestFlight');if(button){button.hidden=!allowed;button.textContent=potatoPlaytest.flying?'Return from flight':'Test flight';button.setAttribute('aria-pressed',String(potatoPlaytest.flying));}
 const hud=document.querySelector('#playtestHud');if(hud){hud.hidden=!allowed;hud.textContent=potatoPlaytest.flying?(room?'Flight test · WASD + mouse · Space up · Shift down · F8 return · Shared world stays live':'Flight test · WASD + mouse · Space up · Shift down · F8 return · Progress paused'):'Playtest mode · E: last backpack slot · F8: test flight';}
}
function stopPlaytestFlight(){
 if(!potatoPlaytest?.flying)return;
 const snapshot=potatoPlaytest.snapshot,multi=potatoPlaytest.multiplayer,enabled=potatoPlaytest.enabled,wasPaused=paused,hadInventory=inventoryOpen;
 potatoPlaytest.flying=false;potatoPlaytest.snapshot=null;potatoPlaytest.multiplayer=null;
 if(multi){
  if(room===multi.room&&!arenaMode()){clearInput();Object.assign(player,multi.motion,{netVX:0,netVY:0,netVZ:0,inv:Math.max(.6,player.inv||0)});skyFlight=multi.skyFlight;yaw=multi.yaw;pitch=multi.pitch;room.epoch++;}
 }else{applySingleWorld(snapshot);started=true;paused=wasPaused;potatoPlaytest.enabled=enabled;if(hadInventory)showInventory();else if(wasPaused)document.querySelector('#lockPause')?.classList.remove('hidden');}
 syncPlaytestUI();
}
function togglePlaytestFlight(){
 if(!potatoPlaytest.enabled||!started||!playtestModeAllowed()||won||sleep||player.hp<=0)return;
 if(potatoPlaytest.flying){stopPlaytestFlight();return;}
 if(inventoryOpen&&!stowCarried())return;
 if(room){
  const fields=['area','caveLayer','x','y','z','angle','vx','vy','vz','netVX','netVY','netVZ','fallPeak','cameraLift','grounded','swimming','gliding','climbing','mantle','mantleLanding','climbDetach','dash','dashCD','shield','sprint','swimSprint','knockX','knockZ','knockTime'];
  potatoPlaytest.multiplayer={room,motion:Object.fromEntries(fields.map(k=>[k,player[k]])),skyFlight,yaw,pitch};potatoPlaytest.snapshot=null;room.epoch++;
  if(typeof arrows!=='undefined')arrows.length=0;if(typeof pearls!=='undefined')pearls.length=0;if(typeof windCharges!=='undefined')windCharges.length=0;
 }else{potatoPlaytest.snapshot=captureSingleWorld();potatoPlaytest.multiplayer=null;}
 potatoPlaytest.flying=true;skyFlight=null;player.area=null;player.caveLayer=null;player.climbing=null;player.mantle=null;player.gliding=false;player.swimming=false;player.grounded=false;player.shield=false;player.swing=0;player.bowDraw=null;clearInput();syncPlaytestUI();
}
// Keep the host's shared simulation running without collecting exploration rewards at the test position.
function updatePlaytestRoomWorld(dt,elapsed=dt){
 if(!room||arenaMode())return;worldTime+=elapsed;time+=dt;
 if(!guestWorld()){updateWeather();platformX=Math.sin(time*1.45)*1.2;updatePlainsSpawns(dt);updateExpeditionSpawns(dt);if(typeof updateFieldBosses==='function')updateFieldBosses(dt);}
}
function updatePlaytestFlight(dt){
 const forward=(keys.w?1:0)-(keys.s?1:0),right=(keys.d?1:0)-(keys.a?1:0),vertical=(keys[' ']?1:0)-(keys.shift?1:0),cp=Math.cos(pitch);
 let dx=-Math.sin(yaw)*cp*forward+Math.cos(yaw)*right,dy=-Math.sin(pitch)*forward+vertical,dz=-Math.cos(yaw)*cp*forward-Math.sin(yaw)*right;
 const length=Math.max(1,Math.hypot(dx,dy,dz)),speed=keys.control?180:65;
 player.x=clamp(player.x+dx/length*speed*dt,-WORLD_EDGE+1,WORLD_EDGE-1);player.y=clamp(player.y+dy/length*speed*dt,-100,room?1599:1750);player.z=clamp(player.z+dz/length*speed*dt,-WORLD_EDGE+1,WORLD_EDGE-1);
 player.cameraLift=player.y;player.angle=Math.atan2(-Math.sin(yaw),-Math.cos(yaw));player.vx=player.vy=player.vz=0;player.fallPeak=player.y;player.walkBlend=0;player.gliding=true;
}
function setupPlaytesting(){
 const style=document.createElement('style');style.textContent='#inventoryGrid{position:relative}#playtestFlight{position:absolute;right:0;bottom:0;width:calc(100% / 9);height:100%;max-height:var(--slot);z-index:8;font-size:14px;padding:3px;background:#183d5e;color:white;border:2px solid #80d4f5;border-radius:6px}#playtestFlight[hidden],#playtestHud[hidden]{display:none}#playtestHud{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:52;max-width:90vw;padding:10px 16px;background:#102c48ed;color:#fff;border:1px solid #80d4f5;border-radius:8px;font-size:14px;pointer-events:none}';document.head.append(style);
 const button=document.createElement('button');button.id='playtestFlight';button.type='button';button.hidden=true;button.textContent='Test flight';button.setAttribute('aria-label','Toggle playtest flight');button.addEventListener('pointerdown',e=>e.stopPropagation());button.onclick=e=>{e.stopPropagation();togglePlaytestFlight();};document.querySelector('#inventoryGrid').append(button);
 const hud=document.createElement('div');hud.id='playtestHud';hud.hidden=true;hud.setAttribute('role','status');document.body.append(hud);
 window.addEventListener('keydown',e=>{
  if(e.code!=='F8'||!started||!playtestModeAllowed()||worldMenuOpen||languageOpen||activeShop||journalOpen||won)return;
  if(e.ctrlKey&&e.altKey){e.preventDefault();e.stopImmediatePropagation();if(e.repeat)return;stopPlaytestFlight();potatoPlaytest.enabled=!potatoPlaytest.enabled;syncPlaytestUI();}
  else if(potatoPlaytest.enabled){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)togglePlaytestFlight();}
 },true);
 for(const event of ['mousedown','mouseup'])canvas.addEventListener(event,e=>{if(playtestFlying()){e.preventDefault();e.stopImmediatePropagation();}},true);
}
